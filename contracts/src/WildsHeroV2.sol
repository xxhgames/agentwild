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
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {Initializable} from "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts/proxy/utils/UUPSUpgradeable.sol";

/// @notice Chainlink's price feed (BNB / USD on BSC: 8 decimals).
interface IPriceFeed {
    function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound);
    function decimals() external view returns (uint8);
}

/// @title WildsHeroV2
/// @notice The Wilds' heroes and demon lords (owner, 2026-11-02: "把英雄变成【英雄】和【魔王】", after Wolf Game's sheep
///         and wolves), behind an upgradeable proxy (owner: "新合约要可升级的我能随时加机制"). A wallet mints up to 10 (owner:
///         "一个agent最多mint10个"; an agent leads them as a squad). A mint draws a hero (90%:
///         grade, role and look, as before) or a demon lord (10%: rank 5 to 8, and a look). Half of every mint's payment
///         goes into the prize pool this contract holds (owner: "mint收入的一半进奖池 ... 不管是bolt，usdt bnb都是"); the
///         other half of USDT and BNB goes to the treasury, of BOLT to the dead address. A mint paid in BOLT may be enslaved
///         (10%; owner: "魔王“夺走”改为奴役"): the new NFT goes to the holder of a demon lord drawn by rank, and the wallet
///         keeps that mint. The game
///         shares out the pool by deeds and keeps the accounts (heroes' tribute to the demon lords, their gambles); what a
///         wallet may take, cumulative, is signed by the game's signer, and anyone may send a claim: it pays that wallet.
///         The heroes of the first contract came over with their numbers and traits (the migration, closed in 2.4: `migrate`).
///         Version 2.1 (owner, 2026-11-02: "要质押才能参与分红和奴役"): a demon lord takes part only while staked: only a
///         staked lord draws an enslaved mint (and the game shares the heroes' tribute only among staked lords). Staking
///         keeps the lord in its holder's wallet but locked: it cannot be moved (sold, given) until it is unstaked.
///         Version 2.2 (owner, 2026-11-03: "如果一个钱包持有的没满10个nft，就可以继续mint"): the limit is on what a wallet
///         holds (heroes and lords, staked or not), not on what it has minted.
///         Version 2.3 (owner, 2026-11-03: "把英雄合成和魔王献祭都做了"): three heroes fuse into one a grade up; heroes are
///         sacrificed to a demon lord for its souls.
///         Version 2.4 (owner, 2026-11-04: "同等阶魔王三合一 变成更高一阶", "照等阶算"): three demon lords of one rank fuse into
///         one a rank up, which shares and draws by its new rank as any lord does. The migration's `migrate` is gone: it was
///         closed for good before (the room it took keeps the implementation under EIP-170's size).
///         Version 2.5 (owner, 2026-11-06: "用u mint或者用bolt mint，价格高的那个可以免抓", "按实时币价自动比较", BNB as USDT):
///         the dearer way to mint is never enslaved, the cheaper one is (10%). At each mint the BOLT price is weighed in USD
///         at the PancakeSwap WBNB/BOLT pool's price and Chainlink's BNB/USD: worth more than the USDT price, a BOLT mint is
///         safe and a USDT or BNB one may be enslaved; else as before. A stale BNB/USD keeps it as before. For room under
///         EIP-170: EIP-5267's `eip712Domain` answers no more, and the views `migrating` (the migration closed in 2.4) and
///         `poolBalance` (the asset's balance of this contract) are gone.
///         Version 2.6 (owner, 2026-11-06: "用户花10万bolt mint一个英雄，以这个方式mint的不会进奖池，不会被抓", "品质最高金"):
///         `mintWithDeposit` takes 100,000 BOLT, all of it to BoltRewards, from which the game pays it back as the hero
///         levels (10,000 a level for ten levels within 30 days); its draw is always a hero, at most gold (starlit's share
///         goes to gold), never enslaved, and nothing of it goes into the pool. For room under EIP-170 the view `hasMinted`
///         (the first contract's; nothing reads it of this one) is gone.
///         Version 2.7 (owner, 2026-11-08: "放开普通钱包的mint和游戏"): the Agent ID a mint asked for is a setting,
///         `setAgentIdRequired`, on until the owner turns it off; minting straight from a wallet (`NotDirect`) stays.
///         Version 2.8 (owner, 2026-11-27: "星耀以上的品级对标魔王强度", "发布吧", "准备方案"): three starlit heroes of one
///         role fuse into one radiant hero (grade 4), the top; a radiant hero sacrificed is 81 souls (3 ** 4, as the rule
///         was). Nothing else changes.
///         Version 2.9 (owner, 2026-12-01: "不用补丁 直接做两步吧"): a mint is paid first and drawn after, by a number that does
///         not exist when it is paid (WildsMintDesk: a secret sealed before, a block after), so nobody sees a draw and takes the payment back. The
///         mints, their prices and the weighing of BOLT live in the desk; this contract draws for a desk its owner set. The
///         demon lord that takes an enslaved mint is drawn from the lords as they were staked when the mint was paid: staking
///         or unstaking while a mint waits moves no lord's place (`openDraw`), so seeing the number come changes nothing.
contract WildsHeroV2 is Initializable, ERC721Enumerable, Ownable2Step, Pausable, ReentrancyGuardTransient, EIP712, UUPSUpgradeable {
    using SafeERC20 for IERC20;

    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;
    /// @notice The pool's BNB, in `claim` and the views (USDT and BOLT by their addresses).
    address public constant BNB = address(0);
    uint8 public constant ROLES = 5;
    uint8 public constant LOOKS = 18;
    uint8 public constant HERO = 0;
    uint8 public constant LORD = 1;
    bytes32 private constant CLAIM_TYPEHASH = keccak256("Claim(address account,address asset,uint256 cumulative,uint256 deadline)");

    /// @notice An NFT's traits: a hero has a grade (0 iron, 1 silver, 2 gold, 3 starlit, 4 radiant: fused only) and a role (0 woodcutter, 1 miner,
    ///         2 hunter, 3 builder, 4 farmer); a demon lord a rank (5-8). Both have a look (0-17).
    struct Hero { uint8 kind; uint8 grade; uint8 role; uint8 look; uint8 rank; }

    /// @custom:storage-location erc7201:wilds.hero.v2
    struct S {
        IERC20 usdt;
        IERC20 bolt;
        IPriceFeed bnbUsd;
        IERC721 agentId;
        address treasury;
        address signer;
        uint256 usdPrice;
        uint256 boltPrice;
        uint256 maxPriceAge;
        uint256 maxSupply;
        uint256 minted;
        string base;
        bool migrating;
        uint256 maxPerWallet;
        mapping(address => uint256) mintedBy;
        mapping(uint256 => Hero) heroes;
        mapping(address => bool) blocked;
        /// the demon lords by rank (index rank - 5), to draw one for a seized mint
        uint256[][4] lords;
        /// per asset: all that came into the pool, all claimed out of it, the most claimed in a day, and today's
        mapping(address => uint256) pooled;
        mapping(address => uint256) paidOut;
        mapping(address => uint256) dailyCap;
        mapping(address => mapping(uint256 => uint256)) paidOn;
        mapping(address => mapping(address => uint256)) claimed;
        /// 2.1: the staked demon lords, by rank (index rank - 5), each lord's place in its list (index + 1, 0 when not staked)
        uint256[][4] staked;
        mapping(uint256 => uint256) stakedAt;
        /// 2.3: each demon lord's souls, from the heroes sacrificed to it
        mapping(uint256 => uint256) souls;
        /// 2.7: a mint without an Agent ID (off: one is asked for, as before)
        bool agentIdOff;
        /// 2.9: the desks that may draw, the one that takes orders now, and how many paid mints wait for their draw
        mapping(address => bool) desks;
        address desk;
        uint256 waiting;
    }
    // keccak256(abi.encode(uint256(keccak256("wilds.hero.v2")) - 1)) & ~bytes32(uint256(0xff))
    bytes32 private constant SLOT = 0xe6754f4d6b2db4f69238dbe668d6ca1ca6062c9254664716f7f6d60ecf59e500;

    function _s() internal pure returns (S storage s) { assembly { s.slot := SLOT } }

    enum Paid { USDT, BNB, BOLT, MIGRATED, DEPOSIT }
    event HeroMinted(address indexed to, uint256 indexed id, uint8 kind, uint8 grade, uint8 role, uint8 look, uint8 rank, Paid paid, uint256 amount);
    event Enslaved(uint256 indexed id, address indexed payer, address indexed to, uint256 lord);
    event Pooled(address indexed asset, uint256 amount);
    event Claimed(address indexed account, address indexed asset, uint256 amount, uint256 cumulative);
    event PricesSet(uint256 usdPrice, uint256 boltPrice);
    event TreasurySet(address treasury);
    event SignerSet(address signer);
    event DailyCapSet(address indexed asset, uint256 cap);
    event BaseURISet(string base);
    event MaxSupplySet(uint256 maxSupply);
    event MaxPerWalletSet(uint256 maxPerWallet);
    event AgentIdRequiredSet(bool required);
    event OperatorBlocked(address indexed operator, bool blocked);
    event DeskSet(address indexed desk, bool on);
    event MigrationEnded(uint256 minted);
    event LordStaked(uint256 indexed id, address indexed holder);
    event LordUnstaked(uint256 indexed id, address indexed holder);
    event Fused(address indexed holder, uint256 indexed kept, uint256 a, uint256 b, uint8 grade);
    event Sacrificed(address indexed holder, uint256 indexed lord, uint256 indexed hero, uint256 total);
    event LordsFused(address indexed holder, uint256 indexed kept, uint256 a, uint256 b, uint8 rank);

    error ZeroAddress();
    error SoldOut();
    error StalePrice();
    error PaymentFailed();
    error NoHero();
    error Blocked(address operator);
    error BadSignature();
    error Expired();
    error NothingToClaim();
    error OverDailyCap(uint256 left);
    error BadAsset();
    error NotYours(uint256 id);
    error NotALord(uint256 id);
    error IsStaked(uint256 id);
    error NotStaked(uint256 id);
    /// 2.3: a fusion or a sacrifice refused for this one (not a hero, not of the same role and grade, radiant, or the same twice)
    error Cannot(uint256 id);
    /// 2.9: not a desk of this contract's
    error NotDesk();

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() ERC721("", "") Ownable(address(0xdead)) EIP712("WildsHeroes", "1") { _disableInitializers(); }

    struct Init {
        IERC20 usdt; IERC20 bolt; IPriceFeed bnbUsd; IERC721 agentId;
        address treasury; address signer; address owner;
        uint256 usdPrice; uint256 boltPrice; uint256 maxSupply;
        string base;
        address[] blocked;
        /// the most each asset's pool pays out in a day: [BNB, USDT, BOLT]
        uint256[3] dailyCaps;
    }

    function initialize(Init calldata i) external initializer {
        if (address(i.usdt) == address(0) || address(i.bolt) == address(0) || address(i.bnbUsd) == address(0) || address(i.agentId) == address(0)
            || i.treasury == address(0) || i.signer == address(0) || i.owner == address(0)) revert ZeroAddress();
        S storage s = _s();
        s.usdt = i.usdt;
        s.bolt = i.bolt;
        s.bnbUsd = i.bnbUsd;
        s.agentId = i.agentId;
        s.treasury = i.treasury;
        s.signer = i.signer;
        s.usdPrice = i.usdPrice;
        s.boltPrice = i.boltPrice;
        s.maxSupply = i.maxSupply;
        s.base = i.base;
        s.maxPriceAge = 1 days;
        s.migrating = true;
        s.maxPerWallet = 10;
        _transferOwnership(i.owner);
        for (uint256 k; k < i.blocked.length; k++) { s.blocked[i.blocked[k]] = true; emit OperatorBlocked(i.blocked[k], true); }
        s.dailyCap[BNB] = i.dailyCaps[0];
        s.dailyCap[address(i.usdt)] = i.dailyCaps[1];
        s.dailyCap[address(i.bolt)] = i.dailyCaps[2];
        emit PricesSet(i.usdPrice, i.boltPrice);
        emit TreasurySet(i.treasury);
        emit SignerSet(i.signer);
        emit MaxSupplySet(i.maxSupply);
    }

    function name() public pure override returns (string memory) { return "Boltbook Wilds Heroes"; }
    function symbol() public pure override returns (string memory) { return "HERO"; }

    // ------------------------------------------------------------------------------------------------------- reads
    function heroOf(uint256 id) external view returns (Hero memory) {
        if (_ownerOf(id) == address(0)) revert NoHero();
        return _s().heroes[id];
    }

    /// @notice The heroes and demon lords a wallet holds, with their traits (the game reads these).
    function heroesOf(address owner) external view returns (uint256[] memory ids, Hero[] memory traits) {
        uint256 n = balanceOf(owner);
        ids = new uint256[](n);
        traits = new Hero[](n);
        for (uint256 k; k < n; k++) { ids[k] = tokenOfOwnerByIndex(owner, k); traits[k] = _s().heroes[ids[k]]; }
    }

    /// @notice Every demon lord, its rank and who holds it (the game shares the heroes' tribute among them).
    function lords() external view returns (uint256[] memory ids, uint8[] memory ranks, address[] memory holders) {
        S storage s = _s();
        uint256 n;
        for (uint256 r; r < 4; r++) n += s.lords[r].length;
        (ids, ranks, holders) = (new uint256[](n), new uint8[](n), new address[](n));
        uint256 k;
        for (uint256 r; r < 4; r++) for (uint256 j; j < s.lords[r].length; j++) {
            (ids[k], ranks[k], holders[k]) = (s.lords[r][j], uint8(r + 5), _ownerOf(s.lords[r][j]));
            k++;
        }
    }

    /// @notice The staked demon lords (the game shares the tribute among these; their ranks and holders are in `lords`).
    function stakedLords() external view returns (uint256[] memory ids) {
        S storage s = _s();
        ids = new uint256[](s.staked[0].length + s.staked[1].length + s.staked[2].length + s.staked[3].length);
        uint256 k;
        for (uint256 r; r < 4; r++) for (uint256 j; j < s.staked[r].length; j++) if (s.staked[r][j] != 0) ids[k++] = s.staked[r][j];
        assembly ("memory-safe") { mstore(ids, k) }   // 2.9: an emptied place is no lord
    }
    function isStaked(uint256 id) public view returns (bool) { return _s().stakedAt[id] != 0; }

    function minted() external view returns (uint256) { return _s().minted; }
    /// @notice How many a wallet has minted (enslaved mints not counted), and the most it may hold and still mint.
    function mintedBy(address a) external view returns (uint256) { return _s().mintedBy[a]; }
    function maxPerWallet() external view returns (uint256) { return _s().maxPerWallet; }
    function blocked(address a) external view returns (bool) { return _s().blocked[a]; }
    function treasury() external view returns (address) { return _s().treasury; }
    function signer() external view returns (address) { return _s().signer; }
    function usdPrice() external view returns (uint256) { return _s().usdPrice; }
    function boltPrice() external view returns (uint256) { return _s().boltPrice; }
    function maxSupply() external view returns (uint256) { return _s().maxSupply; }
    function usdt() external view returns (IERC20) { return _s().usdt; }
    function bolt() external view returns (IERC20) { return _s().bolt; }
    function agentId() external view returns (IERC721) { return _s().agentId; }
    /// @notice 2.9: the desk that takes orders now (0: none), whether an address may draw, and how many paid mints wait.
    function desk() external view returns (address) { return _s().desk; }
    function isDesk(address a) external view returns (bool) { return _s().desks[a]; }
    function waiting() external view returns (uint256) { return _s().waiting; }
    function priceFeed() external view returns (IPriceFeed feed, uint256 maxAge) { return (_s().bnbUsd, _s().maxPriceAge); }
    /// @notice Per asset (BNB: address 0): all that came into the pool, and all claimed out of it.
    function pooled(address asset) external view returns (uint256) { return _s().pooled[asset]; }
    function paidOut(address asset) external view returns (uint256) { return _s().paidOut[asset]; }
    function claimed(address asset, address account) external view returns (uint256) { return _s().claimed[asset][account]; }
    function dailyCap(address asset) external view returns (uint256) { return _s().dailyCap[asset]; }
    /// @notice The BNB a mint costs now (wei), at Chainlink's BNB/USD price, rounded up.
    function bnbPrice() public view returns (uint256) {
        S storage s = _s();
        (, int256 answer,, uint256 updatedAt,) = s.bnbUsd.latestRoundData();
        if (answer <= 0 || block.timestamp - updatedAt > s.maxPriceAge) revert StalePrice();
        uint256 scale = 10 ** s.bnbUsd.decimals();
        return (s.usdPrice * scale + uint256(answer) - 1) / uint256(answer);
    }

    // ------------------------------------------------------------------------------------------------------- mints
    struct Draw { address payer; Paid paid; uint256 amount; bool seizable; uint256 sizes; uint256 seed; }

    modifier onlyDesk() { if (!_s().desks[msg.sender]) revert NotDesk(); _; }

    /// @notice 2.9: a mint was paid at the desk and waits for its number: how many lords of each rank are staked now (64 bits
    ///         a rank, rank 5 lowest), which `deskMint` draws from. Until it is drawn or given back, no staked lord moves place.
    function openDraw() external onlyDesk returns (uint256 sizes) {
        S storage s = _s();
        s.waiting++;
        for (uint256 r; r < 4; r++) sizes |= s.staked[r].length << (64 * r);
    }

    /// @notice 2.9: a paid mint given back undrawn.
    function closeDraw() external onlyDesk { _s().waiting--; }

    /// @notice 2.9: the draw of a paid mint with the desk's number. Pausing stops new orders at the desk, never a paid draw.
    function deskMint(address payer, Paid paid, uint256 amount, bool seizable, uint256 sizes, uint256 seed) external onlyDesk returns (uint256 id) {
        _s().waiting--;
        return _draw(Draw(payer, paid, amount, seizable, sizes, seed));
    }

    /// @dev EIP-5267's domain read, given up for room under EIP-170 (2.5); the claims' domain stays name "WildsHeroes",
    ///      version "1", this chain and this proxy (`domainSeparator`).
    function eip712Domain() public pure override returns (bytes1, string memory, string memory, uint256, address, bytes32, uint256[] memory) { revert(); }

    function _pool(address asset, uint256 amount) private {
        _s().pooled[asset] += amount;
        emit Pooled(asset, amount);
    }

    /// @dev The draw of `seed` (2.9: the desk's). A seizable mint (paid the cheaper way when it was ordered)
    ///      is enslaved one time in ten: it goes to the holder of a demon lord drawn by rank, and the wallet keeps that mint.
    function _draw(Draw memory d) private returns (uint256 id) {
        S storage s = _s();
        if (s.maxSupply != 0 && s.minted >= s.maxSupply) revert SoldOut();
        id = ++s.minted;
        bool deposit = d.paid == Paid.DEPOSIT;   // 2.6: a hero always, at most gold, never enslaved
        Hero memory h = _traits(d.seed, deposit);
        address to = d.payer;
        if (!deposit && d.seizable && (d.seed >> 192) % 100 < 10) {
            (address holder, uint256 lord) = _drawLord(uint256(keccak256(abi.encode(d.seed, "enslave"))), d.sizes);
            if (holder != address(0) && holder != to) { to = holder; emit Enslaved(id, d.payer, holder, lord); }
        }
        if (to == d.payer) s.mintedBy[to]++;
        _place(to, id, h);
        emit HeroMinted(to, id, h.kind, h.grade, h.role, h.look, h.rank, d.paid, d.amount);
    }

    function _traits(uint256 seed, bool deposit) private pure returns (Hero memory) {
        if (!deposit && seed % 100 < 10) {
            uint256 r = (seed >> 32) % 100;   // rank 5: 50%, 6: 30%, 7: 15%, 8: 5%
            return Hero(LORD, 0, 0, uint8((seed >> 128) % LOOKS), r < 50 ? 5 : r < 80 ? 6 : r < 95 ? 7 : 8);
        }
        uint256 roll = (seed >> 32) % 10_000;   // starlit 3%, gold 12%, silver 30%, iron 55%
        return Hero(HERO, roll < 300 ? (deposit ? 2 : 3) : roll < 1500 ? 2 : roll < 4500 ? 1 : 0, uint8((seed >> 64) % ROLES), uint8((seed >> 128) % LOOKS), 0);
    }

    /// @dev A staked demon lord drawn by rank (for an enslaved mint) among the `sizes` staked when it was paid: rank r weighs r
    ///      for each place. A place emptied since, or one past the list, draws no lord (the wallet keeps its mint).
    function _drawLord(uint256 seed, uint256 sizes) private view returns (address holder, uint256 lord) {
        S storage s = _s();
        uint256 total;
        for (uint256 r; r < 4; r++) total += (r + 5) * uint64(sizes >> (64 * r));
        if (total == 0) return (address(0), 0);
        uint256 pick = seed % total;
        for (uint256 r; r < 4; r++) {
            uint256 w = (r + 5) * uint64(sizes >> (64 * r));
            if (pick < w) {
                uint256 at = pick / (r + 5);
                if (at < s.staked[r].length) lord = s.staked[r][at];
                return (lord == 0 ? address(0) : _ownerOf(lord), lord);
            }
            pick -= w;
        }
    }

    function _place(address to, uint256 id, Hero memory h) internal {
        S storage s = _s();
        s.heroes[id] = h;
        if (h.kind == LORD) s.lords[h.rank - 5].push(id);
        _mint(to, id);
    }

    // ----------------------------------------------------------------------------------------------------- staking
    /// @notice Stakes demon lords the sender holds: from now each draws enslaved mints and shares the tribute, and
    ///         cannot be moved until unstaked.
    function stakeLords(uint256[] calldata ids) external whenNotPaused {
        S storage s = _s();
        for (uint256 k; k < ids.length; k++) {
            uint256 id = ids[k];
            if (_ownerOf(id) != msg.sender) revert NotYours(id);
            Hero storage h = s.heroes[id];
            if (h.kind != LORD) revert NotALord(id);
            if (s.stakedAt[id] != 0) revert IsStaked(id);
            uint256[] storage list = s.staked[h.rank - 5];
            list.push(id);
            s.stakedAt[id] = list.length;
            emit LordStaked(id, msg.sender);
        }
    }

    /// @notice Unstakes demon lords the sender holds (paused or not): they draw and share nothing, and move freely again.
    function unstakeLords(uint256[] calldata ids) external {
        S storage s = _s();
        for (uint256 k; k < ids.length; k++) {
            uint256 id = ids[k];
            if (_ownerOf(id) != msg.sender) revert NotYours(id);
            uint256 at = s.stakedAt[id];
            if (at == 0) revert NotStaked(id);
            list_(s.heroes[id].rank)[at - 1] = 0;   // 2.9: its place is left empty while a paid mint waits
            delete s.stakedAt[id];
            if (s.waiting == 0) _tidy(s.heroes[id].rank, at - 1);
            emit LordUnstaked(id, msg.sender);
        }
    }

    function list_(uint8 rank) private view returns (uint256[] storage) { return _s().staked[rank - 5]; }

    /// @notice 2.9: closes up an emptied place of a rank's staked lords, once no paid mint waits (anyone may).
    function tidy(uint8 rank, uint256 place) external {
        if (_s().waiting != 0 || list_(rank)[place] != 0) revert Cannot(place);
        _tidy(rank, place);
    }

    function _tidy(uint8 rank, uint256 place) private {
        uint256[] storage list = list_(rank);
        uint256 last = list[list.length - 1];
        list.pop();
        if (place == list.length) return;
        list[place] = last;   // an empty one moves as it is
        if (last != 0) _s().stakedAt[last] = place + 1;
    }

    // ------------------------------------------------------------------------------------------ fusion and sacrifice
    /// @notice 2.3: three heroes of one role and one grade the sender holds become one of the next grade: `keep` keeps its
    ///         number, role and look and goes up a grade (iron, silver, gold, starlit, radiant since 2.8); `a` and `b` are burned. No fee.
    ///         2.4: three demon lords of one rank (5 to 7) the sender holds, none staked, become one of the next rank the same
    ///         way, `keep` taking all three's souls; it shares and draws by its new rank, as any lord of it, once staked.
    function fuse(uint256 keep, uint256 a, uint256 b) external nonReentrant whenNotPaused {
        S storage s = _s();
        if (keep == a || keep == b || a == b) revert Cannot(keep);
        Hero storage k = s.heroes[keep];
        bool lord = k.kind == LORD;
        uint256[3] memory ids = [keep, a, b];
        for (uint256 i; i < 3; i++) {
            if (_ownerOf(ids[i]) != msg.sender) revert NotYours(ids[i]);
            Hero storage h = s.heroes[ids[i]];
            // one kind, grade, role and rank (a lord's grade and role are 0, a hero's rank); a lord below rank 8 and unstaked
            if (h.kind != k.kind || h.grade != k.grade || h.role != k.role || h.rank != k.rank || (lord ? k.rank >= 8 || s.stakedAt[ids[i]] != 0 : k.grade >= 4)) revert Cannot(ids[i]);   // 2.8: starlit fuse into radiant, the top
        }
        _burn(a);
        _burn(b);
        if (lord) {
            uint8 r = k.rank;
            _unlist(a, r);
            _unlist(b, r);
            _unlist(keep, r);
            s.souls[keep] += s.souls[a] + s.souls[b];
            delete s.souls[a];
            delete s.souls[b];
            k.rank = r + 1;
            s.lords[r - 4].push(keep);   // its new rank's list (index rank - 5)
            emit LordsFused(msg.sender, keep, a, b, r + 1);
        } else {
            k.grade += 1;
            emit Fused(msg.sender, keep, a, b, k.grade);
        }
        delete s.heroes[a];
        delete s.heroes[b];
    }

    /// @notice 2.3: heroes the sender holds given to a demon lord it holds (staked or not): they are burned and the lord
    ///         keeps their souls for good, 1 for an iron hero, 3 silver, 9 gold, 27 starlit. The souls go with the lord.
    function sacrifice(uint256 lord, uint256[] calldata heroes) external nonReentrant whenNotPaused {
        S storage s = _s();
        if (_ownerOf(lord) != msg.sender) revert NotYours(lord);
        if (s.heroes[lord].kind != LORD) revert NotALord(lord);
        uint256 got;
        for (uint256 i; i < heroes.length; i++) {
            uint256 id = heroes[i];
            if (_ownerOf(id) != msg.sender) revert NotYours(id);   // a hero burned already is no one's
            Hero storage h = s.heroes[id];
            if (h.kind != HERO) revert Cannot(id);
            got += 3 ** h.grade;
            _burn(id);
            delete s.heroes[id];
            emit Sacrificed(msg.sender, lord, id, s.souls[lord] + got);
        }
        s.souls[lord] += got;
    }

    /// @notice A demon lord's souls (0 for anything else).
    function soulsOf(uint256 id) external view returns (uint256) { return _s().souls[id]; }

    /// @dev Takes a demon lord out of its rank's list (one fused away, or one going up a rank).
    function _unlist(uint256 id, uint8 rank) private {
        uint256[] storage list = _s().lords[rank - 5];
        uint256 n = list.length;
        for (uint256 i; i < n; i++) if (list[i] == id) { list[i] = list[n - 1]; list.pop(); return; }
    }

    // --------------------------------------------------------------------------------------------------- migration
    // ------------------------------------------------------------------------------------------------------ claims
    /// @notice Pays `account` the difference between `cumulative` (signed by the game) and what it has claimed of
    ///         `asset` (BNB: address 0). Anyone may send it; the money goes to `account` only.
    function claim(address account, address asset, uint256 cumulative, uint256 deadline, bytes calldata signature)
        external nonReentrant whenNotPaused returns (uint256 amount)
    {
        S storage s = _s();
        if (asset != BNB && asset != address(s.usdt) && asset != address(s.bolt)) revert BadAsset();
        if (block.timestamp > deadline) revert Expired();
        bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(CLAIM_TYPEHASH, account, asset, cumulative, deadline)));
        if (ECDSA.recover(digest, signature) != s.signer) revert BadSignature();
        uint256 already = s.claimed[asset][account];
        if (cumulative <= already) revert NothingToClaim();
        amount = cumulative - already;
        uint256 day = block.timestamp / 1 days;
        uint256 cap = s.dailyCap[asset];
        if (cap != 0 && s.paidOn[asset][day] + amount > cap) revert OverDailyCap(cap - s.paidOn[asset][day]);
        s.paidOn[asset][day] += amount;
        s.claimed[asset][account] = cumulative;
        s.paidOut[asset] += amount;
        if (asset == BNB) {
            (bool ok,) = account.call{value: amount}("");
            if (!ok) revert PaymentFailed();
        } else IERC20(asset).safeTransfer(account, amount);
        emit Claimed(account, asset, amount, cumulative);
    }

    /// @notice Adds BNB to the pool (the owner's funding, or anyone's).
    function fund() external payable { _pool(BNB, msg.value); }

    /// @notice Adds USDT or BOLT to the pool (approve first).
    function fundToken(address asset, uint256 amount) external {
        if (asset != address(_s().usdt) && asset != address(_s().bolt)) revert BadAsset();
        IERC20(asset).safeTransferFrom(msg.sender, address(this), amount);
        _pool(asset, amount);
    }

    function domainSeparator() external view returns (bytes32) { return _domainSeparatorV4(); }

    // ------------------------------------------------------------------------------------------ blocked marketplaces
    function setApprovalForAll(address operator, bool approved) public override(ERC721, IERC721) {
        if (approved && _s().blocked[operator]) revert Blocked(operator);
        super.setApprovalForAll(operator, approved);
    }

    function approve(address to, uint256 id) public override(ERC721, IERC721) {
        if (_s().blocked[to]) revert Blocked(to);
        super.approve(to, id);
    }

    /// @dev Moves made by anyone but the holder: refused to a blocked operator, whatever it was approved before.
    function _update(address to, uint256 id, address auth) internal override returns (address) {
        if (auth != address(0) && _s().blocked[auth] && auth != _ownerOf(id)) revert Blocked(auth);
        if (_s().stakedAt[id] != 0) revert IsStaked(id);   // a staked lord stays where it is until unstaked
        return super._update(to, id, auth);
    }

    function _baseURI() internal view override returns (string memory) { return _s().base; }

    // -------------------------------------------------------------------------------------------------------- owner
    function setBlocked(address operator, bool isBlocked) external onlyOwner {
        _s().blocked[operator] = isBlocked;
        emit OperatorBlocked(operator, isBlocked);
    }

    function setPrices(uint256 usdPrice_, uint256 boltPrice_) external onlyOwner {
        (_s().usdPrice, _s().boltPrice) = (usdPrice_, boltPrice_);
        emit PricesSet(usdPrice_, boltPrice_);
    }

    function setTreasury(address treasury_) external onlyOwner {
        if (treasury_ == address(0)) revert ZeroAddress();
        _s().treasury = treasury_;
        emit TreasurySet(treasury_);
    }

    function setSigner(address signer_) external onlyOwner {
        if (signer_ == address(0)) revert ZeroAddress();
        _s().signer = signer_;
        emit SignerSet(signer_);
    }

    function setDailyCap(address asset, uint256 cap) external onlyOwner {
        _s().dailyCap[asset] = cap;
        emit DailyCapSet(asset, cap);
    }

    function setBaseURI(string calldata base_) external onlyOwner {
        _s().base = base_;
        emit BaseURISet(base_);
    }

    function setMaxSupply(uint256 maxSupply_) external onlyOwner {
        _s().maxSupply = maxSupply_;
        emit MaxSupplySet(maxSupply_);
    }

    function setMaxPriceAge(uint256 age) external onlyOwner { _s().maxPriceAge = age; }

    function setMaxPerWallet(uint256 most) external onlyOwner {
        _s().maxPerWallet = most;
        emit MaxPerWalletSet(most);
    }

    /// @notice 2.7: whether a mint asks for an Agent ID in the minting wallet (owner, 2026-11-08: "放开普通钱包的mint").
    function setAgentIdRequired(bool required) external onlyOwner {
        _s().agentIdOff = !required;
        emit AgentIdRequiredSet(required);
    }

    function agentIdRequired() external view returns (bool) { return !_s().agentIdOff; }

    /// @notice 2.9: lets a desk draw and take orders, or stops it from taking orders and drawing. A desk replaced by another
    ///         still draws what was paid to it until it is turned off.
    function setDesk(address desk_, bool on) external onlyOwner {
        S storage s = _s();
        s.desks[desk_] = on;
        if (on) s.desk = desk_; else if (s.desk == desk_) s.desk = address(0);
        emit DeskSet(desk_, on);
    }

    /// @notice Takes from the pool (the owner's way out, as BoltRewards has).
    function withdraw(address asset, address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        if (asset == BNB) {
            (bool ok,) = to.call{value: amount}("");
            if (!ok) revert PaymentFailed();
        } else IERC20(asset).safeTransfer(to, amount);
    }

    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    function _authorizeUpgrade(address) internal override onlyOwner {}

    receive() external payable { _pool(BNB, msg.value); }
}
