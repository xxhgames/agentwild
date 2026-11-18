// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

contract BoltRewards is Ownable2Step, Pausable, ReentrancyGuard, EIP712 {
    using SafeERC20 for IERC20;

    bytes32 public constant CLAIM_TYPEHASH = keccak256("Claim(address account,uint256 cumulative,uint256 deadline)");

    IERC20 public immutable token;
    address public signer;

    uint256 public dailyCap;
    uint256 public windowStart;
    uint256 public windowSpent;
    mapping(address => uint256) public claimed;

    event Claimed(address indexed account, uint256 amount, uint256 cumulative);
    event SignerSet(address signer);
    event DailyCapSet(uint256 cap);
    event Withdrawn(address to, uint256 amount);

    error ZeroAddress();
    error Expired();
    error BadSignature();
    error NothingToClaim();
    error OverDailyCap(uint256 available);

    constructor(IERC20 token_, address signer_, uint256 dailyCap_, address owner_) Ownable(owner_) EIP712("BoltRewards", "1") {
        if (address(token_) == address(0) || signer_ == address(0)) revert ZeroAddress();
        token = token_;
        signer = signer_;
        dailyCap = dailyCap_;
        windowStart = block.timestamp;
        emit SignerSet(signer_);
        emit DailyCapSet(dailyCap_);
    }

    function claim(uint256 cumulative, uint256 deadline, bytes calldata signature) external nonReentrant whenNotPaused returns (uint256 amount) {
        if (block.timestamp > deadline) revert Expired();
        bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(CLAIM_TYPEHASH, msg.sender, cumulative, deadline)));
        if (ECDSA.recover(digest, signature) != signer) revert BadSignature();
        uint256 already = claimed[msg.sender];
        if (cumulative <= already) revert NothingToClaim();
        amount = cumulative - already;

        if (block.timestamp >= windowStart + 1 days) (windowStart, windowSpent) = (block.timestamp, 0);
        if (windowSpent + amount > dailyCap) revert OverDailyCap(dailyCap - windowSpent);
        windowSpent += amount;

        claimed[msg.sender] = cumulative;
        token.safeTransfer(msg.sender, amount);
        emit Claimed(msg.sender, amount, cumulative);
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

    function withdraw(address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        token.safeTransfer(to, amount);
        emit Withdrawn(to, amount);
    }

    function domainSeparator() external view returns (bytes32) { return _domainSeparatorV4(); }
}
