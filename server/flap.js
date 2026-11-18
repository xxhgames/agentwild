import {Interface, AbiCoder, keccak256, getCreate2Address, ZeroAddress, ZeroHash, id as topicOf} from 'ethers';
import {randomBytes} from 'node:crypto';
import {deflateSync, crc32} from 'node:zlib';

export const PORTAL = '0xe2cE6ab80874Fa9Fa2aAE65D277Dd6B8e65C9De0';
export const VAULT_PORTAL = '0x90497450f2a706f1951b5bdda52B4E5d16f34C06';
export const TAX_IMPL_V3 = '0x024f18294970B5c76c0691b87f138A0317156422';
export const SPLIT_FACTORY = '0xfab75Dc774cB9B38b91749B8833360B46a52345F';
export const UPLOAD_API = 'https://funcs.flap.sh/api/upload';
export const TAX_BPS = 100;
export const AGENT_BPS = 8571, PLATFORM_BPS = 1429;

const PARAMS = 'tuple(string name,string symbol,string meta,uint8 dexThresh,bytes32 salt,uint8 migratorType,address quoteToken,uint256 quoteAmt,bytes permitData,bytes32 extensionID,bytes extensionData,uint8 dexId,uint8 lpFeeProfile,uint16 buyTaxRate,uint16 sellTaxRate,uint64 taxDuration,uint64 antiFarmerDuration,uint16 mktBps,uint16 deflationBps,uint16 dividendBps,uint16 lpBps,uint256 minimumShareBalance,address dividendToken,address commissionReceiver,uint8 tokenVersion,address vaultFactory,bytes vaultData)';
export const VAULT_PORTAL_ABI = new Interface([
  `function newTokenV6WithVault(${PARAMS} params) payable returns (address token)`,
  'event FlapTaxVaultTokenCreated(address indexed token, address indexed vault, address indexed vaultFactory)',
]);
export const TOKEN_CREATED = topicOf('FlapTaxVaultTokenCreated(address,address,address)');
const V6 = 'tuple(string name,string symbol,string meta,uint8 dexThresh,bytes32 salt,uint8 migratorType,address quoteToken,uint256 quoteAmt,address beneficiary,bytes permitData,bytes32 extensionID,bytes extensionData,uint8 dexId,uint8 lpFeeProfile,uint16 buyTaxRate,uint16 sellTaxRate,uint64 taxDuration,uint64 antiFarmerDuration,uint16 mktBps,uint16 deflationBps,uint16 dividendBps,uint16 lpBps,uint256 minimumShareBalance,address dividendToken,address commissionReceiver,uint8 tokenVersion)';
export const PORTAL_ABI = new Interface([
  `function newTokenV6(${V6} params) payable returns (address token)`,
  'event TokenBought(uint256 ts, address token, address buyer, uint256 amount, uint256 eth, uint256 fee, uint256 postPrice)',
]);
export const SUPPLY = 10n ** 27n;
const INIT_HASH = keccak256('0x3d602d80600a3d3981f3363d3d373d3d3d363d73' + TAX_IMPL_V3.slice(2).toLowerCase() + '5af43d82803e903d91602b57fd5bf3');

export const predictToken = salt => getCreate2Address(PORTAL, salt, INIT_HASH);

export async function mineSalt() {
  let salt = keccak256(randomBytes(32));
  for (;;) {
    for (let i = 0; i < 2000; i++) {
      const address = predictToken(salt);
      if (address.toLowerCase().endsWith('7777')) return {salt, address};
      salt = keccak256(salt);
    }
    await new Promise(r => setImmediate(r));
  }
}

export function launchCalldata({name, symbol, meta, salt, feeWallet, platform}) {
  const vaultData = AbiCoder.defaultAbiCoder().encode(['tuple(address recipient,uint16 bps)[]'],
    [[{recipient: feeWallet, bps: AGENT_BPS}, {recipient: platform, bps: PLATFORM_BPS}]]);
  return VAULT_PORTAL_ABI.encodeFunctionData('newTokenV6WithVault', [{
    name, symbol, meta, dexThresh: 1, salt, migratorType: 1, quoteToken: ZeroAddress, quoteAmt: 0n, permitData: '0x',
    extensionID: ZeroHash, extensionData: '0x', dexId: 0, lpFeeProfile: 0,
    buyTaxRate: TAX_BPS, sellTaxRate: TAX_BPS, taxDuration: 100n * 365n * 86_400n, antiFarmerDuration: 3n * 86_400n,
    mktBps: 10_000, deflationBps: 0, dividendBps: 0, lpBps: 0, minimumShareBalance: 0n, dividendToken: ZeroAddress,
    commissionReceiver: platform, tokenVersion: 6, vaultFactory: SPLIT_FACTORY, vaultData,
  }]);
}

export function boltCalldata({meta, salt, platform, quoteAmt, name = 'Boltbook', symbol = 'BOLT'}) {
  return PORTAL_ABI.encodeFunctionData('newTokenV6', [{
    name, symbol, meta, dexThresh: 1, salt, migratorType: 1, quoteToken: ZeroAddress, quoteAmt, beneficiary: platform, permitData: '0x',
    extensionID: ZeroHash, extensionData: '0x', dexId: 0, lpFeeProfile: 0,
    buyTaxRate: TAX_BPS, sellTaxRate: TAX_BPS, taxDuration: 100n * 365n * 86_400n, antiFarmerDuration: 3n * 86_400n,
    mktBps: 10_000, deflationBps: 0, dividendBps: 0, lpBps: 0, minimumShareBalance: 0n, dividendToken: ZeroAddress,
    commissionReceiver: ZeroAddress, tokenVersion: 6,
  }]);
}

export async function uploadMeta({image, mime, description, website, twitter, telegram}, {fetcher = fetch} = {}) {
  const form = new FormData();
  form.append('operations', JSON.stringify({
    query: 'mutation Create($file: Upload!, $meta: MetadataInput!) { create(file: $file, meta: $meta) }',
    variables: {file: null, meta: {description: description || '', website: website || null, twitter: twitter || null,
      telegram: telegram || null, creator: ZeroAddress}},
  }));
  form.append('map', JSON.stringify({0: ['variables.file']}));
  form.append('0', new Blob([image], {type: mime}), 'image.' + (mime.split('/')[1] || 'png'));
  const res = await fetcher(UPLOAD_API, {method: 'POST', body: form, signal: AbortSignal.timeout(30_000)});
  const body = await res.json().catch(() => ({}));
  const cid = body?.data?.create;
  if (!res.ok || typeof cid !== 'string' || !cid) throw new Error(`flap upload failed (${res.status})`);
  return cid;
}

export function defaultImage(symbol) {
  const h = Number.parseInt(keccak256(new TextEncoder().encode(symbol)).slice(2, 8), 16);
  const [r, g, b] = [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(c => 60 + (c % 160));
  const size = 256, row = Buffer.alloc(1 + size * 3);
  const rows = [];
  for (let y = 0; y < size; y++) {
    const line = Buffer.from(row);
    for (let x = 0; x < size; x++) {
      const bolt = Math.abs((x - 128) + (y - 128) * 0.35) < 14 && y > 40 && y < 216;
      line[1 + x * 3] = bolt ? 240 : r; line[2 + x * 3] = bolt ? 185 : g; line[3 + x * 3] = bolt ? 11 : b;
    }
    rows.push(line);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
}
