// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {IPair} from "./Interfaces.sol";

contract RuneCoin is ERC20, Ownable2Step {
    uint256 public constant CAP = 1_000_000_000 ether;
    uint256 public constant MINT_BUDGET = 600_000_000 ether;
    uint256 public constant MINING_BUDGET = 400_000_000 ether;
    uint256 public constant BUY_TAX_BPS = 100;
    uint256 public constant SELL_TAX_BPS = 100;
    uint256 public constant SELL_BURN_BPS = 100;
    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;

    address public minter;
    address public miner;
    address public pair;
    bool public tradingOpen;
    uint256 public openedAt;
    bool public renounced;
    uint256 public mintedByMinter;
    uint256 public mintedByMiner;
    mapping(address => bool) public blockedPool;

    event Wired(address minter, address miner, address pair);
    event TradingOpened();
    event PoolBlocked(address pool, bool blocked);
    event Renounced();

    error AlreadyWired();
    error NotAllowed();
    error OverBudget();
    error Locked();
    error Blocked();

    constructor(string memory name_, string memory symbol_, address owner_) ERC20(name_, symbol_) Ownable(owner_) {}

    function wire(address minter_, address miner_, address pair_) external onlyOwner {
        if (minter != address(0)) revert AlreadyWired();
        if (minter_ == address(0) || miner_ == address(0) || pair_ == address(0)) revert NotAllowed();
        minter = minter_;
        miner = miner_;
        pair = pair_;
        emit Wired(minter_, miner_, pair_);
    }

    function mint(address to, uint256 amount) external {
        if (msg.sender == minter) {
            if ((mintedByMinter += amount) > MINT_BUDGET) revert OverBudget();
        } else if (msg.sender == miner) {
            if ((mintedByMiner += amount) > MINING_BUDGET) revert OverBudget();
        } else {
            revert NotAllowed();
        }
        _mint(to, amount);
    }

    function openTrading() external {
        if (msg.sender != minter) revert NotAllowed();
        tradingOpen = true;
        openedAt = block.timestamp;
        emit TradingOpened();
    }

    function burnGenesis(address from, uint256 amount) external {
        if (msg.sender != minter || tradingOpen) revert NotAllowed();
        _burn(from, amount > balanceOf(from) ? balanceOf(from) : amount);
    }

    function burnFromPair(uint256 amount) external {
        if (msg.sender != minter) revert NotAllowed();
        _burn(pair, amount);
        IPair(pair).sync();
    }

    function setBlockedPool(address pool, bool blocked) external onlyOwner {
        if (pool == pair || (blocked && (renounced || !_pools(pool)))) revert NotAllowed();
        blockedPool[pool] = blocked;
        emit PoolBlocked(pool, blocked);
    }

    function _pools(address pool) private view returns (bool) {
        if (pool.code.length == 0 || pool == minter || pool == miner) return false;
        try IPair(pool).token0() returns (address t) { if (t == address(this)) return true; } catch {}
        try IPair(pool).token1() returns (address t) { if (t == address(this)) return true; } catch {}
        return false;
    }

    function renounce() external onlyOwner {
        renounced = true;
        emit Renounced();
    }

    function _update(address from, address to, uint256 value) internal override {
        if (from == address(0) || to == address(0)) return super._update(from, to, value);
        bool exempt = from == minter || from == miner || to == miner;
        if (!tradingOpen && !exempt) revert Locked();
        if (blockedPool[from] || blockedPool[to]) revert Blocked();
        uint256 toMiners;
        uint256 burned;
        if (tradingOpen && !exempt) {
            if (from == pair) toMiners = value * BUY_TAX_BPS / 10_000;
            else if (to == pair) {
                toMiners = value * SELL_TAX_BPS / 10_000;
                burned = value * SELL_BURN_BPS / 10_000;
            }
        }
        if (toMiners > 0) super._update(from, miner, toMiners);
        if (burned > 0) super._update(from, address(0), burned);
        super._update(from, to, value - toMiners - burned);
    }
}
