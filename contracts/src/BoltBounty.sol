// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract BoltBounty is Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum State { None, Open, Awarded, Refunded }

    struct Bounty {
        address creator;
        uint64 deadline;
        uint16 feeBps;
        State state;
        address token;
        uint256 amount;
        bytes32 ref;
    }

    uint16 public constant MAX_FEE_BPS = 500;
    uint64 public constant MIN_DURATION = 1 hours;
    uint64 public constant MAX_DURATION = 90 days;

    address public treasury;
    uint16 public feeBps;
    mapping(address => bool) public allowedToken;
    Bounty[] internal _bounties;

    event Created(uint256 indexed id, address indexed creator, bytes32 indexed ref, address token, uint256 amount, uint64 deadline, uint16 feeBps);
    event Awarded(uint256 indexed id, address indexed winner, uint256 paid, uint256 fee);
    event Refunded(uint256 indexed id, uint256 amount);
    event TreasurySet(address treasury);
    event FeeSet(uint16 feeBps);
    event TokenAllowed(address token, bool allowed);

    error ZeroAddress();
    error FeeTooHigh();
    error BadDeadline();
    error ZeroAmount();
    error TokenNotAllowed();
    error NotOpen();
    error NotCreator();
    error SelfAward();
    error NotExpired();
    error TransferFailed();

    constructor(address treasury_, uint16 feeBps_, address owner_) Ownable(owner_) {
        if (treasury_ == address(0)) revert ZeroAddress();
        if (feeBps_ > MAX_FEE_BPS) revert FeeTooHigh();
        treasury = treasury_;
        feeBps = feeBps_;
        emit TreasurySet(treasury_);
        emit FeeSet(feeBps_);
    }

    function createBNB(bytes32 ref, uint64 deadline) external payable returns (uint256) {
        return _create(ref, address(0), msg.value, deadline);
    }

    function createToken(bytes32 ref, address token, uint256 amount, uint64 deadline) external nonReentrant returns (uint256) {
        if (!allowedToken[token]) revert TokenNotAllowed();
        uint256 before = IERC20(token).balanceOf(address(this));
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        return _create(ref, token, IERC20(token).balanceOf(address(this)) - before, deadline);
    }

    function _create(bytes32 ref, address token, uint256 amount, uint64 deadline) internal returns (uint256 id) {
        if (amount == 0) revert ZeroAmount();
        if (deadline < block.timestamp + MIN_DURATION || deadline > block.timestamp + MAX_DURATION) revert BadDeadline();
        id = _bounties.length;
        _bounties.push(Bounty(msg.sender, deadline, feeBps, State.Open, token, amount, ref));
        emit Created(id, msg.sender, ref, token, amount, deadline, feeBps);
    }

    function award(uint256 id, address winner) external nonReentrant {
        Bounty storage b = _bounties[id];
        if (b.state != State.Open) revert NotOpen();
        if (msg.sender != b.creator) revert NotCreator();
        if (winner == address(0)) revert ZeroAddress();
        if (winner == b.creator) revert SelfAward();
        b.state = State.Awarded;
        uint256 fee = b.amount * b.feeBps / 10_000;
        _send(b.token, treasury, fee);
        _send(b.token, winner, b.amount - fee);
        emit Awarded(id, winner, b.amount - fee, fee);
    }

    function refund(uint256 id) external nonReentrant {
        Bounty storage b = _bounties[id];
        if (b.state != State.Open) revert NotOpen();
        if (block.timestamp <= b.deadline) revert NotExpired();
        b.state = State.Refunded;
        _send(b.token, b.creator, b.amount);
        emit Refunded(id, b.amount);
    }

    function _send(address token, address to, uint256 amount) internal {
        if (amount == 0) return;
        if (token == address(0)) {
            (bool ok,) = to.call{value: amount}("");
            if (!ok) revert TransferFailed();
        } else {
            IERC20(token).safeTransfer(to, amount);
        }
    }

    function bounty(uint256 id) external view returns (Bounty memory) { return _bounties[id]; }
    function count() external view returns (uint256) { return _bounties.length; }

    function setTreasury(address treasury_) external onlyOwner {
        if (treasury_ == address(0)) revert ZeroAddress();
        treasury = treasury_;
        emit TreasurySet(treasury_);
    }

    function setFee(uint16 feeBps_) external onlyOwner {
        if (feeBps_ > MAX_FEE_BPS) revert FeeTooHigh();
        feeBps = feeBps_;
        emit FeeSet(feeBps_);
    }

    function setToken(address token, bool allowed) external onlyOwner {
        if (token == address(0)) revert ZeroAddress();
        allowedToken[token] = allowed;
        emit TokenAllowed(token, allowed);
    }
}

contract BoltPromoSink {
    using SafeERC20 for IERC20;

    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;
    IERC20 public immutable bolt;
    address public immutable rewards;

    event Flushed(uint256 burned, uint256 toRewards);

    error ZeroAddress();

    constructor(IERC20 bolt_, address rewards_) {
        if (address(bolt_) == address(0) || rewards_ == address(0)) revert ZeroAddress();
        bolt = bolt_;
        rewards = rewards_;
    }

    function flush() external {
        uint256 amount = bolt.balanceOf(address(this));
        if (amount == 0) return;
        uint256 burned = amount / 2;
        bolt.safeTransfer(DEAD, burned);
        bolt.safeTransfer(rewards, amount - burned);
        emit Flushed(burned, amount - burned);
    }
}
