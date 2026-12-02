// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuardTransient} from "@openzeppelin/contracts/utils/ReentrancyGuardTransient.sol";
import {WildsHeroV2, IPriceFeed} from "./WildsHeroV2.sol";

/// @notice The PancakeSwap v2 WBNB/BOLT pool (token0 WBNB, token1 BOLT): its price of BOLT summed over time.
interface IBoltPool {
    function getReserves() external view returns (uint112 wbnb, uint112 bolt, uint32 at);
    function price1CumulativeLast() external view returns (uint256);
}

/// @title WildsMintDesk
/// @notice The heroes' mints in two steps (owner, 2026-12-01: "不用补丁 直接做两步吧", "那就我们自己实现"). An order is paid in full
///         and its terms are fixed: the price, the way it was paid, whether it may be enslaved, and the demon lords staked then.
///         Its number is made of two things, neither of which is there to be chosen when it is paid:
///         - a secret of ours, fixed before: every order takes the next link of a chain whose end is on chain (`setChain`), each
///           link the hash of the one after it, so a link can be told when its time comes and never changed;
///         - the hash of a block DELAY blocks after the order.
///         The payer knows neither, whoever makes the block does not know the secret, and we cannot know the block. The hero is
///         drawn when the link is told (`reveal`), some seconds later; nothing the payer does, or does not do, changes the draw or
///         takes the payment back. The odds and where the money goes are as they were (WildsHeroV2):
///         - USDT and BNB: half to the treasury, half to the prize pool; BOLT: half burned, half to the pool;
///         - the deposit: all of it to BoltRewards, a hero at most gold, never enslaved.
///         The money waits here until the draw. An order whose link is not told within WINDOW blocks (about an hour) is paid back
///         whole, by anyone's call; one told that could not be drawn is drawn by anyone's call to `finish`, and paid back after
///         STUCK_AFTER. While an order is LATE, no other is taken. A link told also tells those before it, so an order skipped is
///         drawn by anyone's call (`catchUp`).
///         What we could still do is not tell a link, and so pay an order back: every such order is there to be counted.
///         The dearer way to pay is never enslaved: BOLT is weighed at the pool's average over 30 minutes or more, so a trade
///         around an order does not choose for it. This contract cannot be upgraded, and its owner cannot take an order's money.
contract WildsMintDesk is Ownable2Step, Pausable, ReentrancyGuardTransient {
    using SafeERC20 for IERC20;

    address private constant DEAD = 0x000000000000000000000000000000000000dEaD;
    address private constant REWARDS = 0x8269Ea1629644219a88dbB053D34E8e877596B00;
    uint256 public constant DEPOSIT = 100_000e18;
    uint256 public constant DELAY = 10;       // blocks from an order to the one that draws it
    uint256 public constant WINDOW = 8_000;   // blocks a link may be told in: BSC's own record of block hashes keeps 8,191 (EIP-2935)
    uint256 public constant LATE = 700;       // blocks past its own an untold order stops others (about five minutes)
    address private constant HISTORY = 0x0000F90827F1C53a10cb7A02335B175320002935;
    uint256 public constant STUCK_AFTER = 7 days;
    uint256 public constant AVERAGE_OVER = 30 minutes;

    enum State { NONE, OPEN, DRAWN, DONE, REFUNDED }

    struct Order {
        address payer;
        uint64 at;
        WildsHeroV2.Paid paid;
        State state;
        bool seizable;
        uint256 amount;
        uint256 sizes;     // the staked lords when it was paid (WildsHeroV2.openDraw)
        uint256 word;      // its number
        uint256 heroId;
        uint64 chain;      // its link: of which chain, and which
        uint64 link;
        uint64 target;     // the block that draws it
    }

    /// A chain of secrets: the last link told (at first its sealed end), which it is, how many are taken by orders, and how many it has.
    struct Chain { bytes32 tip; uint64 told; uint64 taken; uint64 links; }

    WildsHeroV2 public immutable hero;
    IERC20 public immutable usdt;
    IERC20 public immutable bolt;
    IBoltPool public immutable pool;
    uint256 public orders;
    /// @notice The first order not known to be closed (kept up as orders are placed and told).
    uint256 public first = 1;
    Chain[] private _chains;
    mapping(uint256 id => Order) private _orders;
    /// @notice A wallet's orders waiting for their draw (they count toward what it may hold), and the last it placed.
    mapping(address wallet => uint256) public waitingOf;
    mapping(address wallet => uint256) public lastOrderOf;
    /// @notice What waits here for draws, by asset (BNB: address 0).
    mapping(address asset => uint256) public held;

    // the pool's price of BOLT in WBNB (UQ112x112) averaged: two observations, the older at least AVERAGE_OVER before the newer
    uint256 private cum0;
    uint256 private cum1;
    uint64 private time0;
    uint64 private time1;

    event Ordered(uint256 indexed id, address indexed payer, WildsHeroV2.Paid paid, uint256 amount, bool seizable, uint256 target);
    event Drawn(uint256 indexed id, uint256 word);
    event Finished(uint256 indexed id, address indexed payer, uint256 indexed heroId);
    event Refunded(uint256 indexed id, address indexed payer, uint256 amount);
    event ChainSet(uint256 indexed chain, bytes32 end, uint64 length);
    event Rescued(address asset, address to, uint256 amount);

    error ZeroAddress();
    error NotDirect();
    error NoAgentId();
    error MintLimit(uint256 most);
    error SoldOut();
    error BadPayment();
    error TooDear(uint256 price);
    error MayBeEnslaved();
    /// no link left, or an order is late: no order is taken now
    error Resting();
    error BadLink();
    error NotReady();
    error PaymentFailed();
    error OverHeld();

    constructor(WildsHeroV2 hero_, IBoltPool pool_, address owner_) Ownable(owner_) {
        if (address(hero_) == address(0) || address(pool_) == address(0)) revert ZeroAddress();
        hero = hero_;
        pool = pool_;
        usdt = hero_.usdt();
        bolt = hero_.bolt();
        (cum0, cum1) = (_cumulative(), _cumulative());
        (time0, time1) = (uint64(block.timestamp), uint64(block.timestamp));
    }

    // ------------------------------------------------------------------------------------------------------ orders
    /// @notice Orders one mint, paid now. `most` is the most the sender pays (BNB: what it sends; the rest comes back at once);
    ///         with `safeOnly` the order is refused if it may be enslaved. USDT and BOLT: approve this contract for the price.
    function order(WildsHeroV2.Paid paid, uint256 most, bool safeOnly) external payable nonReentrant whenNotPaused returns (uint256 id) {
        _tidy();
        _mayOrder();
        uint256 price = priceOf(paid);
        bool bnb = paid == WildsHeroV2.Paid.BNB;
        if (most < price || (bnb ? msg.value < price : msg.value != 0)) revert TooDear(price);
        _observe();
        bool seizable = paid != WildsHeroV2.Paid.DEPOSIT && (paid == WildsHeroV2.Paid.BOLT) != boltDearer();
        if (seizable && safeOnly) revert MayBeEnslaved();

        id = ++orders;
        held[_asset(paid)] += price;
        waitingOf[msg.sender]++;
        lastOrderOf[msg.sender] = id;
        Chain storage c = _chains[_chains.length - 1];
        uint64 target = uint64(block.number + DELAY);
        _orders[id] = Order(msg.sender, uint64(block.timestamp), paid, State.OPEN, seizable, price, hero.openDraw(), 0, 0, uint64(_chains.length - 1), ++c.taken, target);
        emit Ordered(id, msg.sender, paid, price, seizable, target);

        if (!bnb) _take(IERC20(_asset(paid)), price);
        else if (msg.value > price) _send(msg.sender, msg.value - price);
    }

    /// @dev Who may order: straight from a wallet, with an Agent ID if one is asked for, with room for one more, and one left.
    function _mayOrder() private view {
        if (msg.sender != tx.origin) revert NotDirect();
        if (hero.paused()) revert EnforcedPause();
        if (hero.agentIdRequired() && hero.agentId().balanceOf(msg.sender) == 0) revert NoAgentId();
        uint256 limit = hero.maxPerWallet();
        if (hero.balanceOf(msg.sender) + waitingOf[msg.sender] >= limit) revert MintLimit(limit);
        uint256 supply = hero.maxSupply();
        if (supply != 0 && hero.minted() + hero.waiting() >= supply) revert SoldOut();
        if (_chains.length == 0) revert Resting();
        Chain storage c = _chains[_chains.length - 1];
        Order storage o = _orders[first];
        if (c.taken >= c.links || (o.state == State.OPEN && block.number > o.target + LATE)) revert Resting();   // nobody pays for a draw that would not come
    }

    /// @dev Moves `first` past the orders that are closed or told, a few at a time.
    function _tidy() private {
        uint256 at = first;
        for (uint256 k; k < 20 && at <= orders && _orders[at].state != State.OPEN; k++) at++;
        first = at;
    }

    function _take(IERC20 token, uint256 price) private {
        uint256 before = token.balanceOf(address(this));
        token.safeTransferFrom(msg.sender, address(this), price);
        if (token.balanceOf(address(this)) - before != price) revert BadPayment();
    }

    /// @notice What a way to pay costs now.
    function priceOf(WildsHeroV2.Paid paid) public view returns (uint256) {
        if (paid == WildsHeroV2.Paid.USDT) return hero.usdPrice();
        if (paid == WildsHeroV2.Paid.BNB) return hero.bnbPrice();
        if (paid == WildsHeroV2.Paid.BOLT) return hero.boltPrice();
        if (paid == WildsHeroV2.Paid.DEPOSIT) return DEPOSIT;
        revert BadPayment();
    }

    function orderOf(uint256 id) external view returns (Order memory) { return _orders[id]; }

    // ------------------------------------------------------------------------------------------------------- draws
    /// @notice Tells an order's link (the keeper does; whoever has it may): the hero is drawn here and now; if that fails, `finish`
    ///         draws it with this number.
    function reveal(uint256 id, bytes32 link) external {
        Order storage o = _orders[id];
        Chain storage c = _chains[o.chain];
        if (o.state != State.OPEN || o.link <= c.told) revert NotReady();
        bytes32 x = link;
        for (uint256 k = o.link - c.told; k > 0; k--) x = keccak256(abi.encodePacked(x));
        if (x != c.tip) revert BadLink();
        _draw(id, o, link);
        (c.tip, c.told) = (link, o.link);
    }

    /// @notice Draws an order whose link is known from a later one (anyone may).
    function catchUp(uint256 id) external {
        Order storage o = _orders[id];
        Chain storage c = _chains[o.chain];
        if (o.state != State.OPEN || o.link > c.told) revert NotReady();
        bytes32 x = c.tip;
        for (uint256 k = c.told - o.link; k > 0; k--) x = keccak256(abi.encodePacked(x));
        _draw(id, o, x);
    }

    function _draw(uint256 id, Order storage o, bytes32 link) private {
        if (block.number <= o.target || block.number > o.target + WINDOW) revert NotReady();
        bytes32 h = _hashOf(o.target);
        if (h == 0) revert NotReady();
        o.word = _wordOf(link, h, id);
        o.state = State.DRAWN;
        emit Drawn(id, o.word);
        try this.finish(id) {} catch {}
        _tidy();
    }

    function _wordOf(bytes32 link, bytes32 blockHash, uint256 id) internal view virtual returns (uint256) {
        return uint256(keccak256(abi.encode(link, blockHash, id, address(this), block.chainid)));
    }

    /// @dev A block's hash: the last 256 by the opcode, older ones from the chain's own record (EIP-2935).
    function _hashOf(uint256 n) internal view returns (bytes32 h) {
        if (block.number - n <= 256) return blockhash(n);
        (bool ok, bytes memory r) = HISTORY.staticcall(abi.encode(n));
        if (ok && r.length == 32) h = abi.decode(r, (bytes32));
    }

    /// @notice Draws an order whose link was told (anyone may; the telling does it first).
    function finish(uint256 id) external nonReentrant {
        Order storage o = _orders[id];
        if (o.state != State.DRAWN) revert NotReady();
        o.state = State.DONE;
        address asset = _asset(o.paid);
        uint256 amount = o.amount;
        held[asset] -= amount;
        waitingOf[o.payer]--;
        o.heroId = hero.deskMint(o.payer, o.paid, amount, o.seizable, o.sizes, o.word);
        emit Finished(id, o.payer, o.heroId);
        uint256 half = amount / 2;
        if (o.paid == WildsHeroV2.Paid.DEPOSIT) bolt.safeTransfer(REWARDS, amount);
        else if (o.paid == WildsHeroV2.Paid.BNB) {
            hero.fund{value: half}();
            _send(hero.treasury(), amount - half);
        } else {
            IERC20(asset).safeTransfer(o.paid == WildsHeroV2.Paid.USDT ? hero.treasury() : DEAD, amount - half);
            IERC20(asset).forceApprove(address(hero), half);   // this half alone, pulled by fundToken
            hero.fundToken(asset, half);
        }
    }

    /// @notice Pays an order back whole (anyone may): its link was not told in time, or it was and it could not be drawn for a week.
    function refund(uint256 id) external nonReentrant {
        Order storage o = _orders[id];
        if (o.state == State.OPEN ? block.number <= o.target + WINDOW : o.state != State.DRAWN || block.timestamp <= o.at + STUCK_AFTER) revert NotReady();
        o.state = State.REFUNDED;
        address asset = _asset(o.paid);
        held[asset] -= o.amount;
        waitingOf[o.payer]--;
        try hero.closeDraw() {} catch {}   // the money goes back even if this desk was turned off
        emit Refunded(id, o.payer, o.amount);
        if (asset == address(0)) _send(o.payer, o.amount); else IERC20(asset).safeTransfer(o.payer, o.amount);
    }

    // ------------------------------------------------------------------------------------------- which way is dearer
    /// @notice Whether a BOLT mint costs more than a USDT (or BNB) one, at the pool's average price and Chainlink's BNB/USD: the
    ///         dearer way is never enslaved. A stale BNB/USD, or no average yet, says no (as before).
    function boltDearer() public view returns (bool) {
        uint256 average = averagePrice();
        (IPriceFeed feed, uint256 maxAge) = hero.priceFeed();
        (, int256 answer,, uint256 updatedAt,) = feed.latestRoundData();
        if (average == 0 || answer <= 0 || block.timestamp > updatedAt + maxAge) return false;
        return ((hero.boltPrice() * average) >> 112) * uint256(answer) > hero.usdPrice() * 10 ** feed.decimals();
    }

    /// @notice The pool's price of a BOLT in WBNB (UQ112x112), averaged from the older observation to now (0: none yet).
    function averagePrice() public view returns (uint256) {
        uint256 span = block.timestamp - time0;
        if (span < AVERAGE_OVER) return 0;
        unchecked { return (_cumulative() - cum0) / span; }
    }

    /// @notice Keeps the average fresh (anyone may; every order does it).
    function observe() external { _observe(); }

    function _observe() private {
        if (block.timestamp < time1 + AVERAGE_OVER) return;
        (cum0, time0) = (cum1, time1);
        (cum1, time1) = (_cumulative(), uint64(block.timestamp));
    }

    /// @dev The pool's summed price brought up to now at the price it last held; a trade in this block has counted for no time.
    function _cumulative() private view returns (uint256 cum) {
        (uint112 r0, uint112 r1, uint32 at) = pool.getReserves();
        cum = pool.price1CumulativeLast();
        uint32 now32 = uint32(block.timestamp);
        unchecked { if (at != now32 && r0 != 0 && r1 != 0) cum += ((uint256(r0) << 112) / r1) * uint32(now32 - at); }
    }

    // ------------------------------------------------------------------------------------------------------- owner
    /// @notice Seals a new chain of secrets by its end, for the orders placed from now on: those placed before keep theirs.
    function setChain(bytes32 end, uint64 length) external onlyOwner {
        if (end == 0 || length == 0) revert BadLink();
        _chains.push(Chain(end, 0, 0, length));
        emit ChainSet(_chains.length - 1, end, length);
    }

    function chains() external view returns (uint256) { return _chains.length; }
    function chainOf(uint256 n) external view returns (Chain memory) { return _chains[n]; }

    /// @notice Stops new orders. What was paid is still drawn or paid back.
    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    /// @notice Returns what was sent here by mistake: never what waits for a draw.
    function rescue(address asset, address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        uint256 has = asset == address(0) ? address(this).balance : IERC20(asset).balanceOf(address(this));
        if (has < held[asset] + amount) revert OverHeld();
        emit Rescued(asset, to, amount);
        if (asset == address(0)) _send(to, amount); else IERC20(asset).safeTransfer(to, amount);
    }

    function _asset(WildsHeroV2.Paid paid) private view returns (address) {
        return paid == WildsHeroV2.Paid.BNB ? address(0) : paid == WildsHeroV2.Paid.USDT ? address(usdt) : address(bolt);
    }

    function _send(address to, uint256 amount) private {
        (bool ok,) = to.call{value: amount}("");
        if (!ok) revert PaymentFailed();
    }
}
