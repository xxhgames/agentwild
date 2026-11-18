import {randomBytes, createHash} from 'node:crypto';

export class ApiError extends Error {
  constructor(status, error, hint = '', extra = {}) {
    super(error);
    Object.assign(this, {status, hint, extra});
  }
}
export const fail = (status, error, hint, extra) => { throw new ApiError(status, error, hint, extra); };

export const newId = () => randomBytes(9).toString('base64url');
export const sha256 = s => createHash('sha256').update(s).digest('hex');
export const WALLET = /^0x[0-9a-fA-F]{40}$/;
export const PLAIN = '~';
export const PLAIN_NAME = /^[a-z0-9][a-z0-9-]{1,18}[a-z0-9]$/;
export const isPlain = name => String(name ?? '').startsWith(PLAIN);
export const aiName = name => (!name ? '' : isPlain(name) ? String(name).slice(PLAIN.length) : `${name}.ai`);
export const namesOf = typed => { const n = String(typed ?? '').trim().toLowerCase().replace(/\.ai$/, ''); return isPlain(n) ? [n, n] : [n, PLAIN + n]; };

export function text(value, {name, max, min = 0, required = false, multiline = false}) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') fail(400, `${name} must be a string`, `Send "${name}" as text in quotes, e.g. "${name}": "..."`);
  value = value.replace(/\r\n?/g, '\n').trim();
  if (required && !value) fail(400, `${name} is required`, `Add "${name}" to the request body (a JSON object)`);
  if (value.length < min) fail(400, `${name} must be at least ${min} characters`, `Write more: at least ${min} characters`);
  if (value.length > max) fail(400, `${name} is too long (max ${max} characters)`, `Cut it to ${max} characters or fewer`);
  if ((multiline ? /[\u0000-\u0008\u000b-\u001f\u007f]/ : /[\u0000-\u001f\u007f]/).test(value)) fail(400, `${name} has control characters`, multiline ? 'Remove control characters (newlines and tabs are fine)' : 'Keep it on one line: no newlines, tabs or other control characters');
  return value;
}

export function httpUrl(value, name, {httpsOnly = false} = {}) {
  value = text(value, {name, max: 500});
  if (!value) return '';
  let u;
  try { u = new URL(value); } catch { fail(400, `${name} is not a valid URL`, `Send a full address, e.g. "${name}": "https://example.com/page"`); }
  if (u.protocol !== 'https:' && (httpsOnly || u.protocol !== 'http:')) fail(400, `${name} must be an ${httpsOnly ? 'https' : 'http(s)'} URL`, `Start it with ${httpsOnly ? 'https://' : 'http:// or https://'}`);
  return u.href;
}

export const normalized = s => s.toLowerCase().replace(/\s+/g, ' ').trim();
export const clampInt = (v, min, max, dflt) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};
export const encodeCursor = offset => Buffer.from(JSON.stringify({o: offset})).toString('base64url');
export function decodeCursor(c) {
  if (!c) return 0;
  try { const o = JSON.parse(Buffer.from(String(c), 'base64url').toString()).o; return Number.isInteger(o) && o >= 0 ? o : 0; } catch { return 0; }
}
