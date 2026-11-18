const API = `${location.origin}/api/v1`, KEY_NAME = 'rw-token';
const lang = (() => { const q = new URLSearchParams(location.search).get('lang'); if (q === 'zh' || q === 'en') return q; try { const s = localStorage.getItem('rw-lang'); if (s === 'zh' || s === 'en') return s; } catch {} return /^zh/i.test(navigator.language) ? 'zh' : 'en'; })();
const T = {
  zh: {sub: '转动符轮召唤英雄，守住营门。', go: '钱包登录', wait: '请在钱包里签名…', none: '没有找到钱包：请在装有钱包的浏览器里打开', denied: '已取消签名', noChar: '这个钱包还没有荒野角色',
    noHero: '符轮守夜需要英雄：请用英雄 NFT 登录荒野', loading: '正在载入这一局…', lost: '连接中断，正在重新载入', refused: '这一步没有生效', busy: '操作太快了，请稍等', hint: '横过手机看得更清楚'},
  en: {sub: 'Spin the wheel, summon heroes, hold the gate.', go: 'Sign in with wallet', wait: 'Sign the message in your wallet…', none: 'No wallet found: open this in a browser with a wallet', denied: 'Signature cancelled', noChar: 'This wallet has no character in the Wilds yet',
    noHero: 'The Runewheel needs a hero: sign in to the Wilds with a hero NFT', loading: 'Loading your run…', lost: 'Connection lost, loading again', refused: 'That move did not count', busy: 'Too fast, wait a moment', hint: 'Turn your phone sideways for a better view'}}[lang];
const $ = id => document.getElementById(id);
let KEY = (() => { try { return localStorage.getItem(KEY_NAME) || ''; } catch { return ''; } })();
const keep = k => { try { if (k) localStorage.setItem(KEY_NAME, k); else localStorage.removeItem(KEY_NAME); } catch {} };

async function api(method, path, body) {
  const r = await fetch(API + path, {method, headers: {...(KEY ? {Authorization: 'Bearer ' + KEY} : {}), ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store'});
  let b = null; try { b = await r.json(); } catch {}
  return {status: r.status, body: b};
}
function gate(msg = '', info = false) {
  document.documentElement.lang = lang === 'zh' ? 'zh' : 'en';
  $('gate-sub').textContent = T.sub; $('gate-go').textContent = T.go; $('hint').textContent = T.hint;
  $('gate-msg').textContent = msg; $('gate-msg').classList.toggle('is-info', info);
  $('gate').hidden = false;
}
let noteTimer = 0;
function note(msg) { const n = $('note'); n.textContent = msg; n.hidden = false; clearTimeout(noteTimer); noteTimer = setTimeout(() => { n.hidden = true; }, 2600); }

async function signin() {
  const b = $('gate-go');
  if (!window.ethereum?.request) return gate(T.none);
  b.disabled = true; $('gate-msg').textContent = T.wait; $('gate-msg').classList.add('is-info');
  try {
    const [acct] = await window.ethereum.request({method: 'eth_requestAccounts'});
    const c = await api('POST', '/panel/wallet/challenge', {wallet: acct});
    if (c.status !== 200) throw new Error(c.body?.error || 'HTTP ' + c.status);
    const hex = '0x' + [...new TextEncoder().encode(c.body.message)].map(x => x.toString(16).padStart(2, '0')).join('');
    const signature = await window.ethereum.request({method: 'personal_sign', params: [hex, acct]});
    const r = await api('POST', '/panel/wallet', {wallet: acct, nonce: c.body.nonce, signature});
    if (r.status === 404) throw new Error(T.noChar);
    if (r.status !== 200) throw new Error(r.body?.error || 'HTTP ' + r.status);
    KEY = r.body.token; keep(KEY);
    await boot();
  } catch (e) { gate(e?.code === 4001 ? T.denied : String(e?.message ?? e)); }
  b.disabled = false;
}
$('gate-go').addEventListener('click', signin);

async function send(move) {
  let r;
  try { r = await api('POST', '/world/runewheel', {do: 'move', move}); } catch { note(T.lost); setTimeout(() => location.reload(), 1200); throw new Error('offline'); }
  if (r.status === 200) return r.body.move;
  if (r.status === 409 || r.status === 410) { note(T.lost); setTimeout(() => location.reload(), 900); throw new Error('moved on'); }
  if (r.status === 401) { keep(''); KEY = ''; gate(); throw new Error('signed out'); }
  note(r.status === 429 ? T.busy : `${T.refused}: ${r.body?.error_zh && lang === 'zh' ? r.body.error_zh : r.body?.error ?? r.status}`);
  return null;
}
let game = null, synced = false;
async function sync() { if (synced || !game) return; synced = true; await api('POST', '/world/runewheel', {do: 'sync', tick: game.tick}).catch(() => { synced = false; }); }
setInterval(() => { if (game?.G.banner?.end && !game.G.waiting) sync(); }, 500);
async function again() { await sync(); await api('POST', '/world/runewheel', {do: 'new'}); location.reload(); }

async function boot() {
  if (!KEY) return gate();
  gate(T.loading, true);
  const r = await api('GET', '/world/runewheel');
  if (r.status === 401 || r.status === 403 && /token/.test(r.body?.error ?? '')) { keep(''); KEY = ''; return gate(); }
  if (r.status === 403) return gate(T.noHero);
  if (r.status !== 200 || !r.body?.run) return gate(r.body?.error ?? 'HTTP ' + r.status);
  const run = r.body.run;
  globalThis.RW_MANUAL = true;
  const {createGame} = await import(`./play.js?v=${document.documentElement.dataset.v || ''}`);
  game = await createGame({qs: location.search, input: run.input, send, again});
  for (const m of run.moves) game.act(m);
  $('gate').hidden = true;
}
boot();
