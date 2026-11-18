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

interface IPancakePair {
    function getReserves() external view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast);
}

interface IPriceFeed {
    function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound);
    function decimals() external view returns (uint8);
}

contract WildsHeroV2 is Initializable, ERC721Enumerable, Ownable2Step, Pausable, ReentrancyGuardTransient, EIP712, UUPSUpgradeable {
    using SafeERC20 for IERC20;

    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;

    address public constant BNB = address(0);
    uint8 public constant ROLES = 5;
    uint8 public constant LOOKS = 18;
    uint8 public constant HERO = 0;
    uint8 public constant LORD = 1;

    address private constant BOLT_POOL = 0x0D2F626bC333870d7162b2E4CCc0110b18ba18aB;
    bytes32 private constant CLAIM_TYPEHASH = keccak256("Claim(address account,address asset,uint256 cumulative,uint256 deadline)");

    struct Hero { uint8 kind; uint8 grade; uint8 role; uint8 look; uint8 rank; }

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

        uint256[][4] lords;

        mapping(address => uint256) pooled;
        mapping(address => uint256) paidOut;
        mapping(address => uint256) dailyCap;
        mapping(address => mapping(uint256 => uint256)) paidOn;
        mapping(address => mapping(address => uint256)) claimed;

        uint256[][4] staked;
        mapping(uint256 => uint256) stakedAt;

        mapping(uint256 => uint256) souls;
    }

    bytes32 private constant SLOT = 0xe6754f4d6b2db4f69238dbe668d6ca1ca6062c9254664716f7f6d60ecf59e500;

    function _s() internal pure returns (S storage s) { assembly { s.slot := SLOT } }

    enum Paid { USDT, BNB, BOLT, MIGRATED }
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
    event OperatorBlocked(address indexed operator, bool blocked);
    event MigrationEnded(uint256 minted);
    event LordStaked(uint256 indexed id, address indexed holder);
    event LordUnstaked(uint256 indexed id, address indexed holder);
    event Fused(address indexed holder, uint256 indexed kept, uint256 a, uint256 b, uint8 grade);
    event Sacrificed(address indexed holder, uint256 indexed lord, uint256 indexed hero, uint256 total);
    event LordsFused(address indexed holder, uint256 indexed kept, uint256 a, uint256 b, uint8 rank);

    error ZeroAddress();
    error NoAgentId();
    error MintLimit(uint256 most);
    error NotDirect();
    error SoldOut();
    error StalePrice();
    error Underpaid(uint256 needed);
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

    error Cannot(uint256 id);

    constructor() ERC721("", "") Ownable(address(0xdead)) EIP712("WildsHeroes", "1") { _disableInitializers(); }

    struct Init {
        IERC20 usdt; IERC20 bolt; IPriceFeed bnbUsd; IERC721 agentId;
        address treasury; address signer; address owner;
        uint256 usdPrice; uint256 boltPrice; uint256 maxSupply;
        string base;
        address[] blocked;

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

    function heroOf(uint256 id) external view returns (Hero memory) {
        if (_ownerOf(id) == address(0)) revert NoHero();
        return _s().heroes[id];
    }

    function heroesOf(address owner) external view returns (uint256[] memory ids, Hero[] memory traits) {
        uint256 n = balanceOf(owner);
        ids = new uint256[](n);
        traits = new Hero[](n);
        for (uint256 k; k < n; k++) { ids[k] = tokenOfOwnerByIndex(owner, k); traits[k] = _s().heroes[ids[k]]; }
    }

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

    function stakedLords() external view returns (uint256[] memory ids) {
        S storage s = _s();
        ids = new uint256[](s.staked[0].length + s.staked[1].length + s.staked[2].length + s.staked[3].length);
        uint256 k;
        for (uint256 r; r < 4; r++) for (uint256 j; j < s.staked[r].length; j++) ids[k++] = s.staked[r][j];
    }
    function isStaked(uint256 id) public view returns (bool) { return _s().stakedAt[id] != 0; }

    function minted() external view returns (uint256) { return _s().minted; }

    function mintedBy(address a) external view returns (uint256) { return _s().mintedBy[a]; }
    function maxPerWallet() external view returns (uint256) { return _s().maxPerWallet; }
    function hasMinted(address a) external view returns (bool) { return balanceOf(a) >= _s().maxPerWallet; }
    function blocked(address a) external view returns (bool) { return _s().blocked[a]; }
    function treasury() external view returns (address) { return _s().treasury; }
    function signer() external view returns (address) { return _s().signer; }
    function usdPrice() external view returns (uint256) { return _s().usdPrice; }
    function boltPrice() external view returns (uint256) { return _s().boltPrice; }
    function maxSupply() external view returns (uint256) { return _s().maxSupply; }
    function usdt() external view returns (IERC20) { return _s().usdt; }
    function bolt() external view returns (IERC20) { return _s().bolt; }

    function pooled(address asset) external view returns (uint256) { return _s().pooled[asset]; }
    function paidOut(address asset) external view returns (uint256) { return _s().paidOut[asset]; }
    function claimed(address asset, address account) external view returns (uint256) { return _s().claimed[asset][account]; }
    function dailyCap(address asset) external view returns (uint256) { return _s().dailyCap[asset]; }

    function bnbPrice() public view returns (uint256) {
        S storage s = _s();
        (, int256 answer,, uint256 updatedAt,) = s.bnbUsd.latestRoundData();
        if (answer <= 0 || block.timestamp - updatedAt > s.maxPriceAge) revert StalePrice();
        uint256 scale = 10 ** s.bnbUsd.decimals();
        return (s.usdPrice * scale + uint256(answer) - 1) / uint256(answer);
    }

    function mintWithUsdt() external nonReentrant whenNotPaused returns (uint256 id) {
        S storage s = _s();
        uint256 price = s.usdPrice;
        uint256 half = price / 2;
        id = _draw(Paid.USDT, price);
        s.usdt.safeTransferFrom(msg.sender, s.treasury, price - half);
        s.usdt.safeTransferFrom(msg.sender, address(this), half);
        _pool(address(s.usdt), half);
    }

    function mintWithBolt() external nonReentrant whenNotPaused returns (uint256 id) {
        S storage s = _s();
        uint256 price = s.boltPrice;
        uint256 half = price / 2;
        id = _draw(Paid.BOLT, price);
        s.bolt.safeTransferFrom(msg.sender, DEAD, price - half);
        s.bolt.safeTransferFrom(msg.sender, address(this), half);
        _pool(address(s.bolt), half);
    }

    function mintWithBnb() external payable nonReentrant whenNotPaused returns (uint256 id) {
        uint256 price = bnbPrice();
        uint256 half = price / 2;
        if (msg.value < price) revert Underpaid(price);
        id = _draw(Paid.BNB, price);
        _pool(BNB, half);
        (bool ok,) = _s().treasury.call{value: price - half}("");
        if (!ok) revert PaymentFailed();
        if (msg.value > price) {
            (bool back,) = msg.sender.call{value: msg.value - price}("");
            if (!back) revert PaymentFailed();
        }
    }

    function _boltDearer() internal view returns (bool) {
        S storage s = _s();
        address feed = address(s.bnbUsd);
        uint256 bnb; uint256 bolt; int256 answer; uint256 updatedAt;
        assembly ("memory-safe") {
            let m := mload(0x40)
            mstore(m, shl(224, 0x0902f1ac))

            let ok := staticcall(gas(), BOLT_POOL, m, 4, m, 0x60)
            if and(ok, gt(returndatasize(), 0x5f)) { bnb := mload(m) bolt := mload(add(m, 0x20)) }
            mstore(m, shl(224, 0xfeaf968c))
            ok := staticcall(gas(), feed, m, 4, m, 0xa0)
            if and(ok, gt(returndatasize(), 0x9f)) { answer := mload(add(m, 0x20)) updatedAt := mload(add(m, 0x60)) }
        }
        if (bolt == 0 || answer <= 0 || block.timestamp - updatedAt > s.maxPriceAge) return false;
        return s.boltPrice * bnb * uint256(answer) > s.usdPrice * bolt * 1e8;
    }

    function eip712Domain() public pure override returns (bytes1, string memory, string memory, uint256, address, bytes32, uint256[] memory) { revert(); }

    function _pool(address asset, uint256 amount) private {
        _s().pooled[asset] += amount;
        emit Pooled(asset, amount);
    }

    function _draw(Paid paid, uint256 amount) private returns (uint256 id) {
        S storage s = _s();
        if (msg.sender != tx.origin) revert NotDirect();
        if (s.agentId.balanceOf(msg.sender) == 0) revert NoAgentId();
        if (balanceOf(msg.sender) >= s.maxPerWallet) revert MintLimit(s.maxPerWallet);
        if (s.maxSupply != 0 && s.minted >= s.maxSupply) revert SoldOut();
        id = ++s.minted;
        uint256 seed = uint256(keccak256(abi.encode(blockhash(block.number - 1), block.prevrandao, msg.sender, id)));
        Hero memory h;
        if (seed % 100 < 10) {
            uint256 r = (seed >> 32) % 100;
            h = Hero(LORD, 0, 0, uint8((seed >> 128) % LOOKS), r < 50 ? 5 : r < 80 ? 6 : r < 95 ? 7 : 8);
        } else {
            uint256 roll = (seed >> 32) % 10_000;
            h = Hero(HERO, roll < 300 ? 3 : roll < 1500 ? 2 : roll < 4500 ? 1 : 0, uint8((seed >> 64) % ROLES), uint8((seed >> 128) % LOOKS), 0);
        }
        address to = msg.sender;
        if ((seed >> 192) % 100 < 10 && (paid == Paid.BOLT) != _boltDearer()) {
            (address holder, uint256 lord) = _drawLord(uint256(keccak256(abi.encode(seed, "enslave"))));
            if (holder != address(0) && holder != msg.sender) { to = holder; emit Enslaved(id, msg.sender, holder, lord); }
        }
        if (to == msg.sender) s.mintedBy[msg.sender]++;
        _place(to, id, h);
        emit HeroMinted(to, id, h.kind, h.grade, h.role, h.look, h.rank, paid, amount);
    }

    function _drawLord(uint256 seed) private view returns (address holder, uint256 lord) {
        S storage s = _s();
        uint256 total;
        for (uint256 r; r < 4; r++) total += (r + 5) * s.staked[r].length;
        if (total == 0) return (address(0), 0);
        uint256 pick = seed % total;
        for (uint256 r; r < 4; r++) {
            uint256 w = (r + 5) * s.staked[r].length;
            if (pick < w) { lord = s.staked[r][pick / (r + 5)]; return (_ownerOf(lord), lord); }
            pick -= w;
        }
    }

    function _place(address to, uint256 id, Hero memory h) internal {
        S storage s = _s();
        s.heroes[id] = h;
        if (h.kind == LORD) s.lords[h.rank - 5].push(id);
        _mint(to, id);
    }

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

    function unstakeLords(uint256[] calldata ids) external {
        S storage s = _s();
        for (uint256 k; k < ids.length; k++) {
            uint256 id = ids[k];
            if (_ownerOf(id) != msg.sender) revert NotYours(id);
            uint256 at = s.stakedAt[id];
            if (at == 0) revert NotStaked(id);
            uint256[] storage list = s.staked[s.heroes[id].rank - 5];
            uint256 last = list[list.length - 1];
            list[at - 1] = last;
            s.stakedAt[last] = at;
            list.pop();
            delete s.stakedAt[id];
            emit LordUnstaked(id, msg.sender);
        }
    }

    function fuse(uint256 keep, uint256 a, uint256 b) external nonReentrant whenNotPaused {
        S storage s = _s();
        if (keep == a || keep == b || a == b) revert Cannot(keep);
        Hero storage k = s.heroes[keep];
        bool lord = k.kind == LORD;
        uint256[3] memory ids = [keep, a, b];
        for (uint256 i; i < 3; i++) {
            if (_ownerOf(ids[i]) != msg.sender) revert NotYours(ids[i]);
            Hero storage h = s.heroes[ids[i]];

            if (h.kind != k.kind || h.grade != k.grade || h.role != k.role || h.rank != k.rank || (lord ? k.rank >= 8 || s.stakedAt[ids[i]] != 0 : k.grade >= 3)) revert Cannot(ids[i]);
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
            s.lords[r - 4].push(keep);
            emit LordsFused(msg.sender, keep, a, b, r + 1);
        } else {
            k.grade += 1;
            emit Fused(msg.sender, keep, a, b, k.grade);
        }
        delete s.heroes[a];
        delete s.heroes[b];
    }

    function sacrifice(uint256 lord, uint256[] calldata heroes) external nonReentrant whenNotPaused {
        S storage s = _s();
        if (_ownerOf(lord) != msg.sender) revert NotYours(lord);
        if (s.heroes[lord].kind != LORD) revert NotALord(lord);
        uint256 got;
        for (uint256 i; i < heroes.length; i++) {
            uint256 id = heroes[i];
            if (_ownerOf(id) != msg.sender) revert NotYours(id);
            Hero storage h = s.heroes[id];
            if (h.kind != HERO) revert Cannot(id);
            got += 3 ** h.grade;
            _burn(id);
            delete s.heroes[id];
            emit Sacrificed(msg.sender, lord, id, s.souls[lord] + got);
        }
        s.souls[lord] += got;
    }

    function soulsOf(uint256 id) external view returns (uint256) { return _s().souls[id]; }

    function _unlist(uint256 id, uint8 rank) private {
        uint256[] storage list = _s().lords[rank - 5];
        uint256 n = list.length;
        for (uint256 i; i < n; i++) if (list[i] == id) { list[i] = list[n - 1]; list.pop(); return; }
    }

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

    function fund() external payable { _pool(BNB, msg.value); }

    function fundToken(address asset, uint256 amount) external {
        if (asset != address(_s().usdt) && asset != address(_s().bolt)) revert BadAsset();
        IERC20(asset).safeTransferFrom(msg.sender, address(this), amount);
        _pool(asset, amount);
    }

    function domainSeparator() external view returns (bytes32) { return _domainSeparatorV4(); }

    function setApprovalForAll(address operator, bool approved) public override(ERC721, IERC721) {
        if (approved && _s().blocked[operator]) revert Blocked(operator);
        super.setApprovalForAll(operator, approved);
    }

    function approve(address to, uint256 id) public override(ERC721, IERC721) {
        if (_s().blocked[to]) revert Blocked(to);
        super.approve(to, id);
    }

    function _update(address to, uint256 id, address auth) internal override returns (address) {
        if (auth != address(0) && _s().blocked[auth] && auth != _ownerOf(id)) revert Blocked(auth);
        if (_s().stakedAt[id] != 0) revert IsStaked(id);
        return super._update(to, id, auth);
    }

    function _baseURI() internal view override returns (string memory) { return _s().base; }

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
