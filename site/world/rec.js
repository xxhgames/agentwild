const WITHIN = 180, FLY = 1800, HOLD = 3500, IDLE = 4000, SHOWN = 5200;
const wait = ms => new Promise(go => setTimeout(go, ms));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

export function startRec({get, fly, openFight, gearCard, T}) {
  const seen = new Set(), R = T.replay;
  async function poster(it, who, how) {
    const box = document.createElement('div');
    box.className = `rec-find ${how}`;
    box.style.setProperty('--rc', it.color || '#e8c547');
    box.setAttribute('role', 'status');
    box.innerHTML = `<div class="rf-rays" aria-hidden="true"></div><div class="rf-card"><p class="rf-kicker">${esc(who ? (String(who)[0] === '~' ? String(who).slice(1) : `${who}.ai`) : '')}</p>`
      + `<h2 class="rf-title">${esc((how === 'read' ? R.read : R.found)?.[it.rarity] ?? '')}</h2>`
      + `<div class="rf-gear wild-gearcard">${gearCard(it)}${how === 'read' ? '<div class="rf-seal" aria-hidden="true"></div>' : ''}</div></div>`;
    document.body.appendChild(box);
    await wait(how === 'read' ? SHOWN + 1600 : SHOWN);
    box.classList.add('out');
    await wait(400);
    box.remove();
  }
  (async () => {
    for (;;) {
      let pick = null;
      try { pick = (await get(`/fights?within=${WITHIN}`)).fights.find(f => !seen.has(`${f.kind}:${f.id}`)) ?? null; } catch { }
      if (!pick) { await wait(IDLE); continue; }
      seen.add(`${pick.kind}:${pick.id}`);
      if (seen.size > 500) seen.delete(seen.values().next().value);
      fly(pick.x, pick.y);
      await wait(FLY);
      if (pick.kind === 'identify') { await poster(pick.item, pick.who, 'read'); continue; }
      const shown = await openFight(pick, {rec: true}).catch(() => null);
      if (!shown) continue;
      await shown.ended;
      await wait(pick.rare ? 1600 : HOLD);
      shown.close();
      if (pick.rare && pick.loot) await poster(pick.loot, pick.who, 'found');
      await wait(400);
    }
  })();
}
