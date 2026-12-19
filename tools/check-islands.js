// Usage: node tools/check-islands.js  (needs Playwright + Chromium)
// Island progression check: for every island (zone), which abilities each pickup, beacon, lamp, log stone and boss
// arena needs, starting from the island's dock. Prints the minimal ability sets ("none" = reachable at once).
// Model: walk, jump 3 up / 4 across (Flashstep: 8 and 8), swim along water surfaces and kick 2 up out of them,
// fall onto anything; red/blue seals need Prism, fire curtains Ember Shell, hooks and snags (findSnags) Lightline. Murk water (K) kills.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForTimeout(800);
  const D = await p.evaluate(() => { const L = window.__lumen, { ZONES, order } = L.zones(), zones = JSON.parse(JSON.stringify(ZONES));
    for (const id of order) { const Z = zones[id]; Z.snags = L.findSnags((x, y) => Z.rows[y][x] || '#', Z.w, Z.h, Z.hooks || [], Z.bosses || [], Z.noSnag); }
    return { order, zones, range: L.T.lineRange }; });
  await b.close();
  const ABS = ['dash', 'prism', 'ember', 'line'];
  const sets = []; for (let m = 0; m < 16; m++) sets.push(ABS.filter((_, i) => m & (1 << i)));
  let problems = 0;
  for (const id of D.order) {
    const Z = D.zones[id], W = Z.w, H = Z.h, g = Z.rows;
    const reach = ab => {
      const tc = (x, y) => x < 0 || x >= W || y >= H ? '#' : y < 0 ? '.' : g[y][x];
      const solid = (x, y) => { const c = tc(x, y); return c === '#' || c === 'I' || c === 'G' || c === 'w' || ((c === 'R' || c === 'B') && !ab.prism); };
      const open = (x, y) => !solid(x, y) && tc(x, y) !== '~' && tc(x, y) !== 'K' && (tc(x, y) !== 'F' || ab.ember);
      const plat = (x, y) => solid(x, y) || tc(x, y) === '=';
      const floatC = (x, y) => open(x, y) && tc(x, y + 1) === '~';             // swimming at the surface
      const stand = (x, y) => open(x, y) && (plat(x, y + 1) || floatC(x, y));
      const land = (x, y) => { while (y < H - 1) { if (!open(x, y)) return -1; if (stand(x, y)) return y * W + x; if (tc(x, y + 1) === 'K') return -1; y++; } return -1; };
      const nb = k => { const x = k % W, y = (k - x) / W, out = [], add = q => { if (q >= 0) out.push(q); };
        const U = floatC(x, y) ? (ab.dash ? 6 : 2) : (ab.dash ? 8 : 3), G = ab.dash ? 8 : 4;
        for (const dx of [-1, 1]) if (open(x + dx, y)) { if (stand(x + dx, y)) add(y * W + x + dx); else add(land(x + dx, y)); }
        for (let up = 0; up <= U; up++) {
          let ok = true; for (let k2 = 0; k2 <= up; k2++) if (!open(x, y - k2)) { ok = false; break; } if (!ok) break;
          const ty = y - up;
          for (const dx of [-1, 1]) for (let d = 1; d <= G; d++) { if (!open(x + dx * d, ty)) break; const tx = x + dx * d; if (stand(tx, ty)) add(ty * W + tx); add(land(tx, ty)); }
          if (up > 0 && stand(x, ty)) add(ty * W + x);
        }
        if (ab.line) for (const h of [...(Z.hooks || []), ...Z.snags]) {
          const hy = h.y + 1; if (Math.hypot(h.x - x, hy - y) * 32 > D.range || !open(h.x, hy)) continue;
          let clear = true; const n = Math.ceil(Math.hypot(h.x - x, hy - y) * 4);
          for (let i = 1; i < n && clear; i++) { const sx = Math.round(x + (h.x - x) * i / n), sy = Math.round(y + (hy - y) * i / n); if (solid(sx, sy)) clear = false; }
          if (clear) { add(hy * W + h.x); for (const dx of [-3, -2, -1, 1, 2, 3]) add(land(h.x + dx, hy)); }   // hang, or let go to either side
        }
        return out; };
      const start = land(Z.dock.x, Z.dock.gy - 1), seen = new Set([start]), q = [start];
      while (q.length) { const c = q.pop(); for (const n of nb(c)) if (!seen.has(n)) { seen.add(n); q.push(n); } }
      return seen;
    };
    const R = sets.map(s => ({ s, r: reach(Object.fromEntries(s.map(a => [a, 1]))) }));
    const items = [
      ...Z.upgrades.map(u => ({ n: u.name + (u.boss ? ` (after ${u.boss})` : ''), x: u.x, y: u.gy - 1, kind: u.kind })),
      ...Z.beacons.map(o => ({ n: 'beacon', x: o.x, y: o.gy - 1 })), ...Z.lamps.map(o => ({ n: 'lamp', x: o.x, y: o.gy - 1 })),
      ...Z.lore.map(o => ({ n: 'log: ' + o.title, x: o.x, y: o.gy - 1 })),
      ...Z.bosses.map(o => ({ n: 'arena: ' + o.id, x: o.entry ? o.entry[0] : o.gates[0][0], y: o.entry ? o.entry[1] : o.gates[0][3], boss: true })),
    ];
    console.log(`\n== ${Z.name} (${id}) == ${Z.snags.length} snags`);
    for (const it of items) {
      const ok = R.filter(({ r }) => r.has(it.y * W + it.x)).map(({ s }) => s);
      const minimal = ok.filter(s => !ok.some(o => o !== s && o.length < s.length && o.every(a => s.includes(a))));
      const txt = minimal.length ? minimal.map(s => s.length ? s.join('+') : 'none').join(' | ') : 'NEVER';
      if (!minimal.length || (it.boss && !ok.some(s => !s.length))) problems++;
      console.log(txt.padEnd(22), `${it.n} @${it.x},${it.y + 1}`);
    }
    const flasks = Z.upgrades.filter(u => u.kind === 'fuel');
    for (const a of Z.areas) { const f = flasks.filter(u => u.x >= a.x0 && u.x <= a.x1); if (f.length > 1) { problems++; console.log(`TOO MANY FLASKS in ${a.name}: ${f.map(u => u.name).join(', ')}`); } }
  }
  console.log(problems ? `\n${problems} problem(s): something is never reachable, or a boss arena needs an ability (open order wants every arena reachable with none).` : '\nAll reachable; every boss arena is open with no abilities.');
  if (errs.length) console.log(errs);
})();
