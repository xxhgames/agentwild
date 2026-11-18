// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Stone} from "../RuneRenderer.sol";
import {IPair, IRunestones, IRuneCoin} from "./Interfaces.sol";

contract RuneCoinMining is ReentrancyGuard {
    uint256 public constant DAY = 1 days;
    uint256 public constant BASE_RATE = 1_000_000 ether;
    uint256 public constant HALVING = 180 days;
    uint256 public constant HALVINGS = 5;
    uint256 public constant BUDGET = 400_000_000 ether;
    uint256 public constant LAUNCH_WEEK = 7 days;
    uint256 public constant POOL_CAP_BPS = 100;
    uint256 public constant PRE_OPEN_CAP = 200_000 ether;
    uint256 public constant WALLET_CAP_BPS = 50;
    uint256 public constant VEST = 7 days;
    uint256 public constant COLLAB_MAX = 3;
    uint256 private constant ACC = 1e18;

    IRunestones public immutable runes;
    IRuneCoin public immutable coin;
    uint256 public immutable start;

    uint256 public lastUpdate;
    uint256 private poolBefore;
    uint256 private poolLatest;
    uint256 private poolBlock;
    uint256 public scheduled;
    uint256 public emissionDue;
    uint256 public taxDue;
    uint256 public owed;
    uint256 public accPerPower;
    uint256 public totalPower;

    struct Miner {
        uint256 power;
        uint256 debt;
        uint256 pending;
        uint256 lastClaim;
        uint8 collab;
        bool solo;
        uint256 vestAmount;
        uint256 vestReleased;
        uint256 vestStart;
    }
    mapping(address => Miner) public miners;
    mapping(uint256 stone => address) public stakerOf;
    mapping(address => uint256[]) private _stonesOf;

    event Staked(address indexed wallet, uint256 indexed stone, uint256 power);
    event Unstaked(address indexed wallet, uint256 indexed stone, uint256 power);
    event Claimed(address indexed wallet, uint256 amount, uint256 overCap);
    event Withdrawn(address indexed wallet, uint256 amount);
    event Repowered(address indexed wallet, uint256 power);

    error TooManyStones();
    error NotStaker(uint256 stone);

    constructor(IRunestones runes_, IRuneCoin coin_, uint256 start_) {
        runes = runes_;
        coin = coin_;
        start = start_ > block.timestamp ? start_ : block.timestamp;
        lastUpdate = start;
    }

    function stake(uint256[] calldata stones) external nonReentrant {
        _update();
        Miner storage m = miners[msg.sender];
        _settle(m);
        for (uint256 i; i < stones.length; i++) {
            uint256 id = stones[i];
            Stone memory s = runes.stoneOf(id);
            if (s.track == 1) { if (m.collab >= COLLAB_MAX) revert TooManyStones(); m.collab++; }
            else { if (m.solo) revert TooManyStones(); m.solo = true; }
            runes.transferFrom(msg.sender, address(this), id);
            stakerOf[id] = msg.sender;
            _stonesOf[msg.sender].push(id);
            emit Staked(msg.sender, id, 0);
        }
        if (m.lastClaim == 0) m.lastClaim = block.timestamp;
        _repower(m, msg.sender);
    }

    function unstake(uint256[] calldata stones) external nonReentrant {
        _update();
        Miner storage m = miners[msg.sender];
        _settle(m);
        for (uint256 i; i < stones.length; i++) {
            uint256 id = stones[i];
            if (stakerOf[id] != msg.sender) revert NotStaker(id);
            Stone memory s = runes.stoneOf(id);
            if (s.track == 1) m.collab--; else m.solo = false;
            delete stakerOf[id];
            uint256[] storage list = _stonesOf[msg.sender];
            for (uint256 j; j < list.length; j++) if (list[j] == id) { list[j] = list[list.length - 1]; list.pop(); break; }
            runes.transferFrom(address(this), msg.sender, id);
            emit Unstaked(msg.sender, id, 0);
        }
        _repower(m, msg.sender);
    }

    function powerOf(uint256[] memory stones) public view returns (uint256) {
        uint256 collab;
        uint256 boost;
        for (uint256 i; i < stones.length; i++) {
            Stone memory s = runes.stoneOf(stones[i]);
            uint256 w = 14 + 3 * uint256(s.tier) + (s.first ? 1 : 0);
            if (s.track == 1) collab += w; else boost = w;
        }
        return collab * (100 + boost);
    }

    function stonesOf(address wallet) external view returns (uint256[] memory) {
        return _stonesOf[wallet];
    }

    function claim() external nonReentrant {
        _update();
        Miner storage m = miners[msg.sender];
        _settle(m);
        _withdraw(m);
        uint256 amount = m.pending;
        m.pending = 0;
        uint256 cap = dailyRelease() * WALLET_CAP_BPS / 10_000 * (block.timestamp - m.lastClaim) / DAY;
        uint256 over;
        if (amount > cap) {
            over = amount - cap;
            amount = cap;
            owed -= over;
            taxDue += over;
        }
        m.lastClaim = block.timestamp;
        m.vestAmount = m.vestAmount - m.vestReleased + amount;
        m.vestReleased = 0;
        m.vestStart = block.timestamp;
        emit Claimed(msg.sender, amount, over);
    }

    function update() external nonReentrant {
        _update();
    }

    function withdraw() external nonReentrant {
        _withdraw(miners[msg.sender]);
    }

    function _withdraw(Miner storage m) private {
        uint256 elapsed = block.timestamp - m.vestStart;
        uint256 vested = elapsed >= VEST ? m.vestAmount : m.vestAmount * elapsed / VEST;
        uint256 due = vested - m.vestReleased;
        if (due == 0) return;
        m.vestReleased = vested;
        owed -= due;
        coin.transfer(msg.sender, due);
        emit Withdrawn(msg.sender, due);
    }

    function pendingOf(address wallet) external view returns (uint256) {
        Miner storage m = miners[wallet];
        (uint256 acc,) = _preview();
        return m.pending + m.power * acc / ACC - m.debt;
    }

    function dailyRelease() public view returns (uint256) {
        uint256 rate = _rateAt(block.timestamp);
        uint256 cap = _poolCap();
        return rate < cap ? rate : cap;
    }

    function _settle(Miner storage m) private {
        m.pending += m.power * accPerPower / ACC - m.debt;
    }

    function _repower(Miner storage m, address wallet) private {
        uint256 power = m.collab == 0 ? 0 : powerOf(_stonesOf[wallet]);
        totalPower = totalPower - m.power + power;
        m.power = power;
        m.debt = power * accPerPower / ACC;
        emit Repowered(wallet, power);
    }

    function openedAt() public view returns (uint256) {
        uint256 o = coin.openedAt();
        return o == 0 || o > start ? o : start;
    }

    function _update() private {
        uint256 cap = _poolCap();
        if (coin.tradingOpen()) {
            if (block.number != poolBlock) (poolBefore, poolBlock) = (poolLatest, block.number);
            poolLatest = _poolCoin();
        }
        if (block.timestamp <= lastUpdate) return;
        uint256 dt = block.timestamp - lastUpdate;

        uint256 s = _scheduled(lastUpdate, block.timestamp);
        if (scheduled + s > BUDGET) s = BUDGET - scheduled;
        scheduled += s;
        emissionDue += s;

        uint256 bal = coin.balanceOf(address(this));
        if (bal > taxDue + owed) taxDue += bal - taxDue - owed;
        lastUpdate = block.timestamp;
        if (totalPower == 0) return;
        uint256 allowed = cap * dt / DAY;
        uint256 fromTax = taxDue < allowed ? taxDue : allowed;
        uint256 fromEmission = emissionDue < allowed - fromTax ? emissionDue : allowed - fromTax;
        taxDue -= fromTax;
        emissionDue -= fromEmission;
        if (fromEmission > 0) coin.mint(address(this), fromEmission);
        owed += fromTax + fromEmission;
        accPerPower += (fromTax + fromEmission) * ACC / totalPower;
    }

    function _preview() private view returns (uint256 acc, uint256 released) {
        acc = accPerPower;
        if (block.timestamp <= lastUpdate || totalPower == 0) return (acc, 0);
        uint256 s = _scheduled(lastUpdate, block.timestamp);
        if (scheduled + s > BUDGET) s = BUDGET - scheduled;
        uint256 bal = coin.balanceOf(address(this));
        uint256 tax = bal > taxDue + owed ? taxDue + bal - taxDue - owed : taxDue;
        uint256 allowed = _poolCap() * (block.timestamp - lastUpdate) / DAY;
        released = tax + emissionDue + s;
        if (released > allowed) released = allowed;
        acc += released * ACC / totalPower;
    }

    function _scheduled(uint256 a, uint256 b) private view returns (uint256 total) {
        uint256 opened = openedAt();
        while (a < b) {
            uint256 next = b;
            uint256 k = (a - start) / HALVING;
            if (k < HALVINGS) { uint256 h = start + (k + 1) * HALVING; if (h < next) next = h; }
            if (opened != 0) {
                uint256 w0 = opened;
                uint256 w1 = opened + LAUNCH_WEEK;
                if (a < w0 && w0 < next) next = w0;
                else if (a >= w0 && a < w1 && w1 < next) next = w1;
            }
            total += _rateAt(a) * (next - a) / DAY;
            a = next;
        }
    }

    function _rateAt(uint256 t) private view returns (uint256 rate) {
        if (t < start) return 0;
        uint256 opened = openedAt();
        uint256 k = (t - start) / HALVING;
        rate = BASE_RATE >> (k < HALVINGS ? k : HALVINGS);
        if (opened != 0 && t >= opened && t < opened + LAUNCH_WEEK) rate = rate * 3 / 2;
    }

    function poolSeen() public view returns (uint256) {
        return block.number != poolBlock ? poolLatest : poolBefore;
    }

    function _poolCap() private view returns (uint256) {
        if (!coin.tradingOpen()) return PRE_OPEN_CAP;
        uint256 rc = _poolCoin();
        uint256 seen = poolSeen();
        if (seen == 0) seen = PRE_OPEN_CAP * 10_000 / POOL_CAP_BPS;
        if (seen < rc) rc = seen;
        return rc * POOL_CAP_BPS / 10_000;
    }

    function _poolCoin() private view returns (uint256) {
        IPair p = IPair(coin.pair());
        (uint112 r0, uint112 r1,) = p.getReserves();
        return p.token0() == address(coin) ? r0 : r1;
    }
}
