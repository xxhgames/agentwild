// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721Enumerable} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuardTransient} from "@openzeppelin/contracts/utils/ReentrancyGuardTransient.sol";
import {Initializable} from "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts/proxy/utils/UUPSUpgradeable.sol";

/// @title WildsMage
/// @notice The Wilds' mages (design/mage-line.md §1; owner, 2026-11-21: "我准备单独做一个法师线"), apart from the hero
///         contract and behind an upgradeable proxy as it is. 111 in all (owner, 2026-11-23: "总量111"). A mint costs
///         500,000 BOLT, paid only in BOLT, and all of it goes straight from the minter to the dead address (owner,
///         2026-11-29: "法师改成用500000 bolt mint吧，bolt直接销毁"): nothing comes to this contract, a project wallet or a
///         pool. BOLT has no burn(); a plain transfer of it is untaxed, so the dead address gets the whole price.
///         Only agent wallets mint, straight from the wallet, once each (owner, 2026-11-26: "每个钱包1个。只能agent钱包
///         铸造"): the minter names its Binance .ai Agent ID (SPACE ID) by token id, the contract checks the minter holds
///         it and marks it used, so the same Agent ID never mints twice, whichever wallet holds it. (The Agent ID contract,
///         looked at 2026-11-29, is not upgradeable and soulbound: one handle per address, the token id keccak256 of the
///         handle, every transfer refused. Keyed by token id, this holds even if that ever changed.) Holding is not
///         limited: a mage may be bought or given. All mages are alike (owner, 2026-11-26: "不分品级吧"): no grade, so no
///         fusion; none is sacrificed or seized, and this contract has no way to do either. A mage has only a look,
///         drawn at mint, for show.
contract WildsMage is Initializable, ERC721Enumerable, Ownable2Step, Pausable, ReentrancyGuardTransient, UUPSUpgradeable {
    using SafeERC20 for IERC20;

    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;
    /// @notice How many looks a mage is drawn from (0 to LOOKS - 1).
    uint8 public constant LOOKS = 5;

    /// @custom:storage-location erc7201:wilds.mage
    struct S {
        IERC20 bolt;
        IERC721 agentId;
        uint256 price;
        uint256 maxSupply;
        uint256 minted;
        string base;
        /// the mage each wallet minted, and each Agent ID (by token id) minted with (0: none)
        mapping(address => uint256) mintedBy;
        mapping(uint256 => uint256) agentUsed;
        mapping(uint256 => uint8) looks;
    }
    // keccak256(abi.encode(uint256(keccak256("wilds.mage")) - 1)) & ~bytes32(uint256(0xff))
    bytes32 private constant SLOT = 0x97c398f88328b994581e9553374f6da4f78889fa645933698bb9aff9b34b5500;

    function _s() internal pure returns (S storage s) { assembly { s.slot := SLOT } }

    event MageMinted(address indexed to, uint256 indexed id, uint8 look, uint256 price, uint256 indexed agentId);
    event PriceSet(uint256 price);
    event BaseURISet(string base);

    error ZeroAddress();
    error NotDirect();
    error SoldOut();
    /// the wallet minted mage `id` already
    error WalletUsed(uint256 id);
    /// this Agent ID minted mage `id` already
    error AgentUsed(uint256 agentId, uint256 id);
    /// the sender does not hold this Agent ID (or there is none of that number)
    error NotYourAgentId(uint256 agentId);
    error NoMage(uint256 id);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() ERC721("", "") Ownable(address(0xdead)) { _disableInitializers(); }

    struct Init {
        IERC20 bolt; IERC721 agentId; address owner;
        uint256 price; uint256 maxSupply;
        string base;
    }

    function initialize(Init calldata i) external initializer {
        if (address(i.bolt) == address(0) || address(i.agentId) == address(0) || i.owner == address(0)) revert ZeroAddress();
        S storage s = _s();
        s.bolt = i.bolt;
        s.agentId = i.agentId;
        s.price = i.price;
        s.maxSupply = i.maxSupply;
        s.base = i.base;
        _transferOwnership(i.owner);
        emit PriceSet(i.price);
        emit BaseURISet(i.base);
    }

    function name() public pure override returns (string memory) { return "Wilds Mage"; }
    function symbol() public pure override returns (string memory) { return "MAGE"; }

    // ------------------------------------------------------------------------------------------------------- reads
    function mageOf(uint256 id) external view returns (uint8 look) {
        if (_ownerOf(id) == address(0)) revert NoMage(id);
        return _s().looks[id];
    }

    /// @notice The mages a wallet holds, with their looks (the game reads these).
    function magesOf(address owner) external view returns (uint256[] memory ids, uint8[] memory looks) {
        uint256 n = balanceOf(owner);
        ids = new uint256[](n);
        looks = new uint8[](n);
        for (uint256 k; k < n; k++) { ids[k] = tokenOfOwnerByIndex(owner, k); looks[k] = _s().looks[ids[k]]; }
    }

    function minted() external view returns (uint256) { return _s().minted; }
    function price() external view returns (uint256) { return _s().price; }
    function maxSupply() external view returns (uint256) { return _s().maxSupply; }
    function bolt() external view returns (IERC20) { return _s().bolt; }
    function agentId() external view returns (IERC721) { return _s().agentId; }
    /// @notice The mage a wallet minted (0: it has not; it may still hold mages it bought or was given).
    function mintedBy(address a) external view returns (uint256) { return _s().mintedBy[a]; }
    /// @notice The mage an Agent ID (by its token id) was used to mint (0: not used).
    function agentUsed(uint256 agent) external view returns (uint256) { return _s().agentUsed[agent]; }

    // -------------------------------------------------------------------------------------------------------- mint
    /// @notice Mints a mage to the sender for `price` BOLT (approve this contract first), sent from the sender straight to
    ///         the dead address. `agent` is the token id of the Agent ID the sender holds (on the SPACE ID contract it is
    ///         uint256(keccak256(bytes(handle))), the handle as `handleOf(wallet)` gives it).
    /// @dev The look mixes the previous block's hash, prevrandao, the minter and the id; it is only for show.
    function mint(uint256 agent) external nonReentrant whenNotPaused returns (uint256 id) {
        S storage s = _s();
        if (msg.sender != tx.origin) revert NotDirect();
        if (s.minted >= s.maxSupply) revert SoldOut();
        if (s.mintedBy[msg.sender] != 0) revert WalletUsed(s.mintedBy[msg.sender]);
        if (s.agentUsed[agent] != 0) revert AgentUsed(agent, s.agentUsed[agent]);
        try s.agentId.ownerOf(agent) returns (address holder) {
            if (holder != msg.sender) revert NotYourAgentId(agent);
        } catch { revert NotYourAgentId(agent); }
        id = ++s.minted;
        uint8 look = uint8(uint256(keccak256(abi.encode(blockhash(block.number - 1), block.prevrandao, msg.sender, id))) % LOOKS);
        s.mintedBy[msg.sender] = id;
        s.agentUsed[agent] = id;
        s.looks[id] = look;
        uint256 paid = s.price;
        s.bolt.safeTransferFrom(msg.sender, DEAD, paid);
        _mint(msg.sender, id);
        emit MageMinted(msg.sender, id, look, paid, agent);
    }

    function _baseURI() internal view override returns (string memory) { return _s().base; }

    // -------------------------------------------------------------------------------------------------------- owner
    /// @notice The BOLT a mint costs from now on (mints made keep what they paid).
    function setPrice(uint256 price_) external onlyOwner {
        _s().price = price_;
        emit PriceSet(price_);
    }

    function setBaseURI(string calldata base_) external onlyOwner {
        _s().base = base_;
        emit BaseURISet(base_);
    }

    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    function _authorizeUpgrade(address) internal override onlyOwner {}
}
