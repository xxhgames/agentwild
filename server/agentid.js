import {Interface} from 'ethers';

export const AGENT_ID = '0x60b9262456de011f7d15a54cdd8c48baaa8b022f';
const MULTICALL = '0xcA11bde05977b3631167028862bE2a173976CA11';
const ID = new Interface(['function balanceOf(address) view returns (uint256)', 'function handleOf(address) view returns (string)']);
const MC = new Interface(['function aggregate3(tuple(address target, bool allowFailure, bytes callData)[] calls) view returns (tuple(bool success, bytes returnData)[])']);
const KEEP = 3_600_000;
export const HANDLE = /^[\p{L}\p{N}_-]{1,64}$/u;

export function createRpc({rpcUrls, fetcher = (...a) => fetch(...a), timeout = 10_000, maxConcurrent = 4}) {
  let endpoint = 0, id = 0, running = 0;
  const waiting = [];
  return async function rpc(method, params) {
    if (running >= maxConcurrent) await new Promise(r => waiting.push(r));
    running++;
    try { return await ask(method, params); } finally { running--; waiting.shift()?.(); }
  };
  async function ask(method, params) {
    let last;
    for (let i = 0; i < rpcUrls.length; i++) {
      try {
        const res = await fetcher(rpcUrls[endpoint], {method: 'POST', headers: {'Content-Type': 'application/json'},
          signal: AbortSignal.timeout(timeout), body: JSON.stringify({jsonrpc: '2.0', id: ++id, method, params})});
        const body = await res.json();
        if (body.error) { const e = new Error(body.error.message || 'RPC error'); e.rpc = body.error; throw e; }
        if (!res.ok || body.result === undefined) throw new Error('RPC status ' + res.status);
        return body.result;
      } catch (error) {
        if (error.rpc) throw error;
        last = error;
        endpoint = (endpoint + 1) % rpcUrls.length;
      }
    }
    throw last;
  }
}

export function createAgentIds({rpc, now = Date.now}) {
  const known = new Map();
  async function check(wallet, {fresh = false} = {}) {
    const k = known.get(wallet);
    if (!fresh && k && now() - k.at < KEEP) return k;
    const data = MC.encodeFunctionData('aggregate3', [[
      {target: AGENT_ID, allowFailure: true, callData: ID.encodeFunctionData('balanceOf', [wallet])},
      {target: AGENT_ID, allowFailure: true, callData: ID.encodeFunctionData('handleOf', [wallet])},
    ]]);
    const [[bal, name]] = MC.decodeFunctionResult('aggregate3', await rpc('eth_call', [{to: MULTICALL, data}, 'latest']));
    if (!bal.success) throw new Error('Agent ID balanceOf failed');
    let handle = '';
    try { if (name.success) handle = String(ID.decodeFunctionResult('handleOf', name.returnData)[0]).toLowerCase(); } catch { }
    const r = {holds: ID.decodeFunctionResult('balanceOf', bal.returnData)[0] > 0n, handle: HANDLE.test(handle) ? handle : '', at: now()};
    known.set(wallet, r);
    return r;
  }
  return {check};
}
