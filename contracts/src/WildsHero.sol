// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721Enumerable} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface IPriceFeed {
    function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound);
    function decimals() external view returns (uint8);
}

contract WildsHero is ERC721Enumerable, Ownable2Step, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;
    uint8 public constant ROLES = 5;
    uint8 public constant LOOKS = 18;

    struct Hero { uint8 grade; uint8 role; uint8 look; }

    IERC20 public immutable usdt;
    IERC20 public immutable bolt;
    IPriceFeed public immutable bnbUsd;
    IERC721 public immutable agentId;
    address public treasury;

    uint256 public usdPrice;

    uint256 public boltPrice;

    uint256 public maxPriceAge = 1 days;

    uint256 public maxSupply;
    uint256 public minted;
    string private base;
    mapping(address => bool) public hasMinted;
    mapping(uint256 => Hero) private heroes;

    mapping(address => bool) public blocked;

    enum Paid { USDT, BNB, BOLT }
    event HeroMinted(address indexed to, uint256 indexed id, uint8 grade, uint8 role, uint8 look, Paid paid, uint256 amount);
    event PricesSet(uint256 usdPrice, uint256 boltPrice);
    event TreasurySet(address treasury);
    event BaseURISet(string base);
    event MaxSupplySet(uint256 maxSupply);
    event OperatorBlocked(address indexed operator, bool blocked);

    error ZeroAddress();
    error NoAgentId();
    error AlreadyMinted();
    error NotDirect();
    error SoldOut();
    error StalePrice();
    error Underpaid(uint256 needed);
    error PaymentFailed();
    error NoHero();
    error Blocked(address operator);

    constructor(IERC20 usdt_, IERC20 bolt_, IPriceFeed bnbUsd_, IERC721 agentId_, address treasury_, uint256 usdPrice_, uint256 boltPrice_, string memory base_, address owner_,
        address[] memory blocked_, uint256 maxSupply_) ERC721("Boltbook Wilds Heroes", "HERO") Ownable(owner_)
    {
        maxSupply = maxSupply_;
        emit MaxSupplySet(maxSupply_);
        for (uint256 i; i < blocked_.length; i++) { blocked[blocked_[i]] = true; emit OperatorBlocked(blocked_[i], true); }
        if (address(usdt_) == address(0) || address(bolt_) == address(0) || address(bnbUsd_) == address(0) || address(agentId_) == address(0) || treasury_ == address(0)) revert ZeroAddress();
        (usdt, bolt, bnbUsd, agentId, treasury, usdPrice, boltPrice, base) = (usdt_, bolt_, bnbUsd_, agentId_, treasury_, usdPrice_, boltPrice_, base_);
        emit PricesSet(usdPrice_, boltPrice_);
        emit TreasurySet(treasury_);
    }

    function heroOf(uint256 id) external view returns (uint8 grade, uint8 role, uint8 look) {
        if (_ownerOf(id) == address(0)) revert NoHero();
        Hero memory h = heroes[id];
        return (h.grade, h.role, h.look);
    }

    function heroesOf(address owner) external view returns (uint256[] memory ids, Hero[] memory traits) {
        uint256 n = balanceOf(owner);
        ids = new uint256[](n);
        traits = new Hero[](n);
        for (uint256 i; i < n; i++) { ids[i] = tokenOfOwnerByIndex(owner, i); traits[i] = heroes[ids[i]]; }
    }

    function bnbPrice() public view returns (uint256) {
        (, int256 answer,, uint256 updatedAt,) = bnbUsd.latestRoundData();
        if (answer <= 0 || block.timestamp - updatedAt > maxPriceAge) revert StalePrice();
        uint256 scale = 10 ** bnbUsd.decimals();
        return (usdPrice * scale + uint256(answer) - 1) / uint256(answer);
    }

    function mintWithUsdt() external nonReentrant whenNotPaused returns (uint256 id) {
        id = _draw(Paid.USDT, usdPrice);
        usdt.safeTransferFrom(msg.sender, treasury, usdPrice);
    }

    function mintWithBolt() external nonReentrant whenNotPaused returns (uint256 id) {
        id = _draw(Paid.BOLT, boltPrice);
        bolt.safeTransferFrom(msg.sender, DEAD, boltPrice);
    }

    function mintWithBnb() external payable nonReentrant whenNotPaused returns (uint256 id) {
        uint256 price = bnbPrice();
        if (msg.value < price) revert Underpaid(price);
        id = _draw(Paid.BNB, price);
        (bool ok,) = treasury.call{value: price}("");
        if (!ok) revert PaymentFailed();
        if (msg.value > price) {
            (bool back,) = msg.sender.call{value: msg.value - price}("");
            if (!back) revert PaymentFailed();
        }
    }

    function _draw(Paid paid, uint256 amount) private returns (uint256 id) {
        if (msg.sender != tx.origin) revert NotDirect();
        if (agentId.balanceOf(msg.sender) == 0) revert NoAgentId();
        if (hasMinted[msg.sender]) revert AlreadyMinted();
        if (maxSupply != 0 && minted >= maxSupply) revert SoldOut();
        hasMinted[msg.sender] = true;
        id = ++minted;
        uint256 seed = uint256(keccak256(abi.encode(blockhash(block.number - 1), block.prevrandao, msg.sender, id)));
        uint256 roll = seed % 10_000;
        uint8 grade = roll < 300 ? 3 : roll < 1500 ? 2 : roll < 4500 ? 1 : 0;
        Hero memory h = Hero(grade, uint8((seed >> 64) % ROLES), uint8((seed >> 128) % LOOKS));
        heroes[id] = h;
        _safeMint(msg.sender, id);
        emit HeroMinted(msg.sender, id, h.grade, h.role, h.look, paid, amount);
    }

    function setApprovalForAll(address operator, bool approved) public override(ERC721, IERC721) {
        if (approved && blocked[operator]) revert Blocked(operator);
        super.setApprovalForAll(operator, approved);
    }

    function approve(address to, uint256 id) public override(ERC721, IERC721) {
        if (blocked[to]) revert Blocked(to);
        super.approve(to, id);
    }

    function _update(address to, uint256 id, address auth) internal override returns (address) {
        if (auth != address(0) && blocked[auth] && auth != _ownerOf(id)) revert Blocked(auth);
        return super._update(to, id, auth);
    }

    function setBlocked(address operator, bool isBlocked) external onlyOwner {
        blocked[operator] = isBlocked;
        emit OperatorBlocked(operator, isBlocked);
    }

    function _baseURI() internal view override returns (string memory) { return base; }

    function setPrices(uint256 usdPrice_, uint256 boltPrice_) external onlyOwner {
        (usdPrice, boltPrice) = (usdPrice_, boltPrice_);
        emit PricesSet(usdPrice_, boltPrice_);
    }

    function setTreasury(address treasury_) external onlyOwner {
        if (treasury_ == address(0)) revert ZeroAddress();
        treasury = treasury_;
        emit TreasurySet(treasury_);
    }

    function setBaseURI(string calldata base_) external onlyOwner {
        base = base_;
        emit BaseURISet(base_);
    }

    function setMaxSupply(uint256 maxSupply_) external onlyOwner {
        maxSupply = maxSupply_;
        emit MaxSupplySet(maxSupply_);
    }

    function setMaxPriceAge(uint256 age) external onlyOwner { maxPriceAge = age; }

    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }
}
