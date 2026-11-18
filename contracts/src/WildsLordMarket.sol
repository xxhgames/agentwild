// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Initializable} from "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts/proxy/utils/UUPSUpgradeable.sol";
import {ReentrancyGuardTransient} from "@openzeppelin/contracts/utils/ReentrancyGuardTransient.sol";
import {EnumerableSet} from "@openzeppelin/contracts/utils/structs/EnumerableSet.sol";

interface IWildsHeroes is IERC721 {
    struct Hero { uint8 kind; uint8 grade; uint8 role; uint8 look; uint8 rank; }
    function heroOf(uint256 id) external view returns (Hero memory);
    function fundToken(address asset, uint256 amount) external;
}

contract WildsLordMarket is Initializable, UUPSUpgradeable, ReentrancyGuardTransient {
    using EnumerableSet for EnumerableSet.UintSet;
    using SafeERC20 for IERC20;

    uint256 public constant MAX_FEE_BPS = 1000;
    uint256 public constant MIN_PRICE = 1e18;
    uint256 public constant HERO_MIN_PRICE = 5e18;
    uint256 public constant ANY = 0;
    uint8 public constant LORD = 1;
    uint8 public constant MIN_RANK = 5;
    uint8 public constant MAX_RANK = 8;

    uint256 public constant MAX_BATCH = 100;

    struct Listing {
        address seller;
        uint64 expiresAt;
        uint256 price;
    }

    struct Bid {
        address bidder;
        uint64 expiresAt;
        uint256 tokenId;
        uint256 amount;
    }

    struct ListingView {
        uint256 tokenId;
        address seller;
        uint256 price;
        uint64 expiresAt;
        bool valid;
    }

    struct BidView {
        uint256 bidId;
        address bidder;
        uint256 tokenId;
        uint256 amount;
        uint64 expiresAt;
        uint8 rank;
    }

    struct Init {
        IWildsHeroes heroes;
        IERC20 usdt;
        address feeRecipient;
        address owner;
        uint256 feeBps;
        uint256 poolShareBps;
        uint256 maxTokenId;
    }

    struct MarketStorage {
        IWildsHeroes heroes;
        IERC20 usdt;
        address owner;
        address pendingOwner;
        address feeRecipient;
        bool paused;
        uint256 nextBidId;
        uint256 feeBps;
        uint256 poolShareBps;
        uint256 maxTokenId;
        mapping(uint256 tokenId => Listing) listings;
        mapping(uint256 bidId => Bid) bids;
        mapping(uint256 bidId => uint8) rankOf;
        EnumerableSet.UintSet openBids;
        EnumerableSet.UintSet listed;

        mapping(uint256 bidId => uint8) classOf;
    }

    bytes32 private constant STORAGE = 0x0467b0098fa470a93caf2615982f55d12d84b8e0cd9937088a1fded24ae4cc00;
    uint8 private constant FROM_LISTING = 0;
    uint8 private constant FROM_BID = 1;

    event Listed(uint256 indexed tokenId, address indexed seller, uint256 price, uint64 expiresAt);
    event ListingCancelled(uint256 indexed tokenId, address indexed seller);
    event BidPlaced(uint256 indexed bidId, address indexed bidder, uint256 indexed tokenId, uint256 amount, uint64 expiresAt, uint8 rank);
    event BidCancelled(uint256 indexed bidId, address indexed bidder, uint256 amount);
    event Sale(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price, uint256 fee, uint256 toPool, uint8 kind, uint256 bidId);
    event PoolMissed(uint256 amount);
    event HeroBidPlaced(uint256 indexed bidId, uint8 grade, uint8 role);
    event FeeRecipientChanged(address indexed previous, address indexed next);
    event FeeLowered(uint256 previousBps, uint256 nextBps);
    event PoolShareSet(uint256 bps);
    event Paused(address indexed by);
    event Unpaused(address indexed by);
    event OwnershipTransferStarted(address indexed previousOwner, address indexed newOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    error NotOwner();
    error MarketPaused();
    error ZeroAddress();
    error BadSettings();
    error FeeNotLower();
    error BadCount();
    error BadRecipient();
    error BadPrice();
    error BadDuration();
    error BadToken();
    error NotTokenOwner();
    error NotApproved();
    error NotSeller();
    error NotBidder();
    error NoListing();
    error NoBid();
    error Expired();
    error PriceChanged();
    error WrongToken();
    error SelfTrade();
    error NotALord();
    error WrongRank();
    error WrongClass();

    modifier onlyOwner() {
        if (msg.sender != _s().owner) revert NotOwner();
        _;
    }

    modifier whenNotPaused() {
        if (_s().paused) revert MarketPaused();
        _;
    }

    constructor() {
        _disableInitializers();
    }

    function initialize(Init calldata i) external initializer {
        if (address(i.heroes) == address(0) || address(i.usdt) == address(0) || i.feeRecipient == address(0) || i.owner == address(0)) revert ZeroAddress();
        if (i.feeBps > MAX_FEE_BPS || i.poolShareBps > 10_000 || i.maxTokenId == 0) revert BadSettings();
        if (i.feeRecipient == address(this)) revert BadRecipient();
        MarketStorage storage $ = _s();
        $.heroes = i.heroes;
        $.usdt = i.usdt;
        $.owner = i.owner;
        $.feeRecipient = i.feeRecipient;
        $.nextBidId = 1;
        $.feeBps = i.feeBps;
        $.poolShareBps = i.poolShareBps;
        $.maxTokenId = i.maxTokenId;
        i.usdt.forceApprove(address(i.heroes), type(uint256).max);
        emit OwnershipTransferred(address(0), i.owner);
        emit FeeRecipientChanged(address(0), i.feeRecipient);
        emit PoolShareSet(i.poolShareBps);
    }

    function list(uint256 tokenId, uint256 price, uint256 durationDays) external nonReentrant whenNotPaused {
        MarketStorage storage $ = _s();
        if (tokenId == ANY || tokenId > $.maxTokenId) revert BadToken();
        if (price < MIN_PRICE || (price < HERO_MIN_PRICE && _isHero($, tokenId))) revert BadPrice();
        uint64 expiresAt = _expiry(durationDays);
        if ($.heroes.ownerOf(tokenId) != msg.sender) revert NotTokenOwner();
        $.listings[tokenId] = Listing(msg.sender, expiresAt, price);
        $.listed.add(tokenId);
        emit Listed(tokenId, msg.sender, price, expiresAt);
    }

    function cancelListing(uint256 tokenId) external nonReentrant {
        MarketStorage storage $ = _s();
        if ($.listings[tokenId].seller != msg.sender) revert NotSeller();
        delete $.listings[tokenId];
        $.listed.remove(tokenId);
        emit ListingCancelled(tokenId, msg.sender);
    }

    function buy(uint256 tokenId, uint256 price) external nonReentrant whenNotPaused {
        MarketStorage storage $ = _s();
        Listing memory l = $.listings[tokenId];
        if (l.seller == address(0)) revert NoListing();
        if (block.timestamp >= l.expiresAt) revert Expired();
        if (price != l.price) revert PriceChanged();
        if (l.price < HERO_MIN_PRICE && _isHero($, tokenId)) revert BadPrice();
        if (msg.sender == l.seller) revert SelfTrade();
        if ($.heroes.ownerOf(tokenId) != l.seller) revert NotTokenOwner();
        if (!_approved($, tokenId, l.seller)) revert NotApproved();
        delete $.listings[tokenId];
        $.listed.remove(tokenId);
        $.usdt.safeTransferFrom(msg.sender, address(this), l.price);
        _sell($, tokenId, l.seller, msg.sender, l.price, FROM_LISTING, 0);
    }

    function buyMany(uint256[] calldata tokenIds, uint256[] calldata maxPrices) external nonReentrant whenNotPaused returns (uint256 bought) {
        if (tokenIds.length == 0 || tokenIds.length > MAX_BATCH || maxPrices.length != tokenIds.length) revert BadCount();
        MarketStorage storage $ = _s();
        for (uint256 i; i < tokenIds.length; ++i) {
            uint256 id = tokenIds[i];
            Listing memory l = $.listings[id];
            if (l.seller == address(0) || l.seller == msg.sender || l.price > maxPrices[i] || !_valid($, id, l)) continue;
            delete $.listings[id];
            $.listed.remove(id);
            ++bought;
            $.usdt.safeTransferFrom(msg.sender, address(this), l.price);
            _sell($, id, l.seller, msg.sender, l.price, FROM_LISTING, 0);
        }
        if (bought == 0) revert NoListing();
    }

    function bid(uint256 tokenId, uint256 amount, uint256 durationDays) external nonReentrant whenNotPaused returns (uint256 bidId) {
        MarketStorage storage $ = _s();
        if (tokenId > $.maxTokenId) revert BadToken();
        if (tokenId != ANY && !_exists($, tokenId)) revert BadToken();
        if (amount < MIN_PRICE) revert BadPrice();
        uint64 expiresAt = _expiry(durationDays);
        $.usdt.safeTransferFrom(msg.sender, address(this), amount);
        bidId = _offer($, tokenId, amount, expiresAt, 0, 0);
    }

    function bidMany(uint256 count, uint256 each, uint256 durationDays) external nonReentrant whenNotPaused returns (uint256 firstBidId) {
        return _offers(count, each, durationDays, 0, 0);
    }

    function bidRank(uint8 rank, uint256 count, uint256 each, uint256 durationDays) external nonReentrant whenNotPaused returns (uint256 firstBidId) {
        if (rank < MIN_RANK || rank > MAX_RANK) revert WrongRank();
        return _offers(count, each, durationDays, rank, 0);
    }

    function bidHero(uint8 grade, uint8 role, uint256 count, uint256 each, uint256 durationDays) external nonReentrant whenNotPaused returns (uint256 firstBidId) {
        if (grade > 3 || role > 5) revert WrongClass();
        return _offers(count, each, durationDays, 0, 1 + grade * 6 + role);
    }

    function cancelBids(uint256[] calldata bidIds) external nonReentrant {
        if (bidIds.length == 0 || bidIds.length > MAX_BATCH) revert BadCount();
        MarketStorage storage $ = _s();
        uint256 total;
        for (uint256 i; i < bidIds.length; ++i) total += _cancel($, bidIds[i]);
        $.usdt.safeTransfer(msg.sender, total);
    }

    function cancelBid(uint256 bidId) external nonReentrant {
        MarketStorage storage $ = _s();
        $.usdt.safeTransfer(msg.sender, _cancel($, bidId));
    }

    function acceptBid(uint256 bidId, uint256 tokenId) external nonReentrant whenNotPaused {
        MarketStorage storage $ = _s();
        Bid memory b = $.bids[bidId];
        if (b.bidder == address(0)) revert NoBid();
        if (block.timestamp >= b.expiresAt) revert Expired();
        if (tokenId == ANY || (b.tokenId != ANY && b.tokenId != tokenId)) revert WrongToken();
        if (tokenId > $.maxTokenId) revert BadToken();
        if (msg.sender == b.bidder) revert SelfTrade();
        if ($.heroes.ownerOf(tokenId) != msg.sender) revert NotTokenOwner();
        uint8 cls = $.classOf[bidId];
        if (cls != 0) {
            IWildsHeroes.Hero memory h = $.heroes.heroOf(tokenId);
            uint8 role = (cls - 1) % 6;
            if (h.kind == LORD || h.grade != (cls - 1) / 6 || (role != 5 && h.role != role)) revert WrongClass();
        } else if (b.tokenId == ANY) {
            uint8 rank = _rank($, tokenId);
            uint8 want = $.rankOf[bidId];
            if (rank == 0) revert NotALord();
            if (want != 0 && rank != want) revert WrongRank();
        }
        delete $.bids[bidId];
        delete $.rankOf[bidId];
        delete $.classOf[bidId];
        $.openBids.remove(bidId);
        address listed = $.listings[tokenId].seller;
        if (listed != address(0)) {
            delete $.listings[tokenId];
            $.listed.remove(tokenId);
            emit ListingCancelled(tokenId, listed);
        }
        _sell($, tokenId, msg.sender, b.bidder, b.amount, FROM_BID, bidId);
    }

    function delistCheapHeroes(uint256[] calldata tokenIds) external onlyOwner returns (uint256 removed) {
        MarketStorage storage $ = _s();
        for (uint256 i; i < tokenIds.length; ++i) {
            uint256 id = tokenIds[i];
            Listing memory l = $.listings[id];
            if (l.seller == address(0) || l.price >= HERO_MIN_PRICE || !_isHero($, id)) continue;
            delete $.listings[id];
            $.listed.remove(id);
            ++removed;
            emit ListingCancelled(id, l.seller);
        }
    }

    function pause() external onlyOwner {
        _s().paused = true;
        emit Paused(msg.sender);
    }

    function unpause() external onlyOwner {
        _s().paused = false;
        emit Unpaused(msg.sender);
    }

    function setFeeRecipient(address next) external onlyOwner {
        if (next == address(0)) revert ZeroAddress();
        if (next == address(this)) revert BadRecipient();
        MarketStorage storage $ = _s();
        emit FeeRecipientChanged($.feeRecipient, next);
        $.feeRecipient = next;
    }

    function lowerFee(uint256 nextBps) external onlyOwner {
        MarketStorage storage $ = _s();
        if (nextBps >= $.feeBps) revert FeeNotLower();
        emit FeeLowered($.feeBps, nextBps);
        $.feeBps = nextBps;
    }

    function setPoolShare(uint256 bps) external onlyOwner {
        if (bps > 10_000) revert BadSettings();
        _s().poolShareBps = bps;
        emit PoolShareSet(bps);
    }

    function transferOwnership(address next) external onlyOwner {
        MarketStorage storage $ = _s();
        $.pendingOwner = next;
        emit OwnershipTransferStarted($.owner, next);
    }

    function acceptOwnership() external {
        MarketStorage storage $ = _s();
        if (msg.sender != $.pendingOwner) revert NotOwner();
        emit OwnershipTransferred($.owner, msg.sender);
        $.owner = msg.sender;
        $.pendingOwner = address(0);
    }

    function heroes() external view returns (address) { return address(_s().heroes); }
    function usdt() external view returns (address) { return address(_s().usdt); }
    function feeBps() external view returns (uint256) { return _s().feeBps; }
    function poolShareBps() external view returns (uint256) { return _s().poolShareBps; }
    function maxTokenId() external view returns (uint256) { return _s().maxTokenId; }
    function owner() external view returns (address) { return _s().owner; }
    function pendingOwner() external view returns (address) { return _s().pendingOwner; }
    function feeRecipient() external view returns (address) { return _s().feeRecipient; }
    function paused() external view returns (bool) { return _s().paused; }
    function nextBidId() external view returns (uint256) { return _s().nextBidId; }
    function listing(uint256 tokenId) external view returns (Listing memory) { return _s().listings[tokenId]; }
    function bidOf(uint256 bidId) external view returns (Bid memory) { return _s().bids[bidId]; }
    function bidRankOf(uint256 bidId) external view returns (uint8) { return _s().rankOf[bidId]; }
    function bidClassOf(uint256 bidId) external view returns (uint8) { return _s().classOf[bidId]; }
    function openBidCount() external view returns (uint256) { return _s().openBids.length(); }
    function listingCount() external view returns (uint256) { return _s().listed.length(); }

    function listingsPage(uint256 offset, uint256 limit) external view returns (ListingView[] memory out) {
        MarketStorage storage $ = _s();
        uint256 total = $.listed.length();
        uint256 end = offset >= total ? offset : (limit > total - offset ? total : offset + limit);
        out = new ListingView[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            uint256 id = $.listed.at(i);
            Listing memory l = $.listings[id];
            out[i - offset] = ListingView(id, l.seller, l.price, l.expiresAt, _valid($, id, l));
        }
    }

    function bidsPage(uint256 offset, uint256 limit) external view returns (BidView[] memory out) {
        MarketStorage storage $ = _s();
        uint256 total = $.openBids.length();
        uint256 end = offset >= total ? offset : (limit > total - offset ? total : offset + limit);
        out = new BidView[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            uint256 id = $.openBids.at(i);
            Bid memory b = $.bids[id];
            out[i - offset] = BidView(id, b.bidder, b.tokenId, b.amount, b.expiresAt, $.rankOf[id]);
        }
    }

    function _offers(uint256 count, uint256 each, uint256 durationDays, uint8 rank, uint8 cls) private returns (uint256 firstBidId) {
        if (count == 0 || count > MAX_BATCH) revert BadCount();
        if (each < MIN_PRICE) revert BadPrice();
        MarketStorage storage $ = _s();
        uint64 expiresAt = _expiry(durationDays);
        $.usdt.safeTransferFrom(msg.sender, address(this), count * each);
        firstBidId = $.nextBidId;
        for (uint256 i; i < count; ++i) _offer($, ANY, each, expiresAt, rank, cls);
    }

    function _offer(MarketStorage storage $, uint256 tokenId, uint256 amount, uint64 expiresAt, uint8 rank, uint8 cls) private returns (uint256 bidId) {
        bidId = $.nextBidId++;
        $.bids[bidId] = Bid(msg.sender, expiresAt, tokenId, amount);
        if (rank != 0) $.rankOf[bidId] = rank;
        $.openBids.add(bidId);
        emit BidPlaced(bidId, msg.sender, tokenId, amount, expiresAt, rank);
        if (cls != 0) { $.classOf[bidId] = cls; emit HeroBidPlaced(bidId, (cls - 1) / 6, (cls - 1) % 6); }
    }

    function _cancel(MarketStorage storage $, uint256 bidId) private returns (uint256 amount) {
        Bid memory b = $.bids[bidId];
        if (b.bidder == address(0) || b.bidder != msg.sender) revert NotBidder();
        delete $.bids[bidId];
        delete $.rankOf[bidId];
        delete $.classOf[bidId];
        $.openBids.remove(bidId);
        emit BidCancelled(bidId, msg.sender, b.amount);
        return b.amount;
    }

    function _sell(MarketStorage storage $, uint256 tokenId, address seller, address buyer, uint256 price, uint8 kind, uint256 bidId) private {
        uint256 fee = price * $.feeBps / 10_000;
        uint256 toPool = fee * $.poolShareBps / 10_000;
        $.heroes.transferFrom(seller, buyer, tokenId);
        $.usdt.safeTransfer(seller, price - fee);
        if (toPool != 0) {
            try $.heroes.fundToken(address($.usdt), toPool) {}
            catch {
                emit PoolMissed(toPool);
                toPool = 0;
            }
        }
        if (fee > toPool) $.usdt.safeTransfer($.feeRecipient, fee - toPool);
        emit Sale(tokenId, seller, buyer, price, fee, toPool, kind, bidId);
    }

    function _approved(MarketStorage storage $, uint256 tokenId, address holder) private view returns (bool) {
        try $.heroes.getApproved(tokenId) returns (address operator) {
            if (operator == address(this)) return true;
        } catch {
            return false;
        }
        return $.heroes.isApprovedForAll(holder, address(this));
    }

    function _valid(MarketStorage storage $, uint256 tokenId, Listing memory l) private view returns (bool) {
        if (block.timestamp >= l.expiresAt) return false;
        if (l.price < HERO_MIN_PRICE && _isHero($, tokenId)) return false;
        try $.heroes.ownerOf(tokenId) returns (address holder) {
            return holder == l.seller && _approved($, tokenId, holder);
        } catch {
            return false;
        }
    }

    function _rank(MarketStorage storage $, uint256 tokenId) private view returns (uint8) {
        try $.heroes.heroOf(tokenId) returns (IWildsHeroes.Hero memory h) {
            return h.kind == LORD ? h.rank : 0;
        } catch {
            return 0;
        }
    }

    function _isHero(MarketStorage storage $, uint256 tokenId) private view returns (bool) {
        try $.heroes.heroOf(tokenId) returns (IWildsHeroes.Hero memory h) {
            return h.kind != LORD;
        } catch {
            return false;
        }
    }

    function _exists(MarketStorage storage $, uint256 tokenId) private view returns (bool) {
        try $.heroes.ownerOf(tokenId) returns (address) { return true; } catch { return false; }
    }

    function _expiry(uint256 durationDays) private view returns (uint64) {
        if (durationDays != 1 && durationDays != 7 && durationDays != 30 && durationDays != 90) revert BadDuration();
        return uint64(block.timestamp + durationDays * 1 days);
    }

    function _authorizeUpgrade(address) internal view override onlyOwner {}

    function _s() private pure returns (MarketStorage storage $) {
        assembly {
            $.slot := STORAGE
        }
    }
}
