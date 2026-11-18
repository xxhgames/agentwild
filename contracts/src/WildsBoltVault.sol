// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

contract WildsBoltVault is Ownable2Step, Pausable, ReentrancyGuard, EIP712 {
    using SafeERC20 for IERC20;

    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;
    bytes32 public constant WITHDRAW_TYPEHASH = keccak256("Withdraw(address account,uint256 cumulative,uint256 deadline)");

    IERC20 public immutable token;
    address public signer;

    uint256 public dailyCap;
    uint256 public windowStart;
    uint256 public windowSpent;

    mapping(address => uint256) public deposited;
    mapping(address => uint256) public withdrawn;

    uint256 public burned;

    event Deposited(address indexed account, uint256 amount, uint256 total);
    event Withdrawn(address indexed account, uint256 amount, uint256 cumulative);
    event Burned(uint256 amount, uint256 total);
    event SignerSet(address signer);
    event DailyCapSet(uint256 cap);
    event Rescued(address token, address to, uint256 amount);

    error ZeroAddress();
    error ZeroAmount();
    error Expired();
    error BadSignature();
    error NothingToWithdraw();
    error OverDailyCap(uint256 available);
    error NotThisToken();

    constructor(IERC20 token_, address signer_, uint256 dailyCap_, address owner_) Ownable(owner_) EIP712("WildsBoltVault", "1") {
        if (address(token_) == address(0) || signer_ == address(0)) revert ZeroAddress();
        token = token_;
        signer = signer_;
        dailyCap = dailyCap_;
        windowStart = block.timestamp;
        emit SignerSet(signer_);
        emit DailyCapSet(dailyCap_);
    }

    function deposit(uint256 amount) external nonReentrant whenNotPaused returns (uint256 received) {
        if (amount == 0) revert ZeroAmount();
        uint256 before = token.balanceOf(address(this));
        token.safeTransferFrom(msg.sender, address(this), amount);
        received = token.balanceOf(address(this)) - before;
        if (received == 0) revert ZeroAmount();
        deposited[msg.sender] += received;
        emit Deposited(msg.sender, received, deposited[msg.sender]);
    }

    function withdraw(uint256 cumulative, uint256 deadline, bytes calldata signature) external nonReentrant whenNotPaused returns (uint256 amount) {
        if (block.timestamp > deadline) revert Expired();
        bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(WITHDRAW_TYPEHASH, msg.sender, cumulative, deadline)));
        if (ECDSA.recover(digest, signature) != signer) revert BadSignature();
        uint256 already = withdrawn[msg.sender];
        if (cumulative <= already) revert NothingToWithdraw();
        amount = cumulative - already;
        if (block.timestamp >= windowStart + 1 days) (windowStart, windowSpent) = (block.timestamp, 0);
        if (windowSpent + amount > dailyCap) revert OverDailyCap(dailyCap - windowSpent);
        windowSpent += amount;
        withdrawn[msg.sender] = cumulative;
        token.safeTransfer(msg.sender, amount);
        emit Withdrawn(msg.sender, amount, cumulative);
    }

    function burn(uint256 amount) external onlyOwner {
        if (amount == 0) revert ZeroAmount();
        burned += amount;
        token.safeTransfer(DEAD, amount);
        emit Burned(amount, burned);
    }

    function setSigner(address signer_) external onlyOwner {
        if (signer_ == address(0)) revert ZeroAddress();
        signer = signer_;
        emit SignerSet(signer_);
    }

    function setDailyCap(uint256 cap) external onlyOwner {
        dailyCap = cap;
        emit DailyCapSet(cap);
    }

    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    function rescue(IERC20 other, address to, uint256 amount) external onlyOwner {
        if (address(other) == address(token)) revert NotThisToken();
        if (to == address(0)) revert ZeroAddress();
        other.safeTransfer(to, amount);
        emit Rescued(address(other), to, amount);
    }

    function domainSeparator() external view returns (bytes32) { return _domainSeparatorV4(); }
}
