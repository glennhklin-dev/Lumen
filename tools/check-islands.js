// Usage: node tools/check-islands.js  (needs Playwright + Chromium)
// Island progression check: for every island (zone), which abilities each pickup, beacon, lamp, log stone and boss
// arena needs, starting from the island's dock. Prints the minimal ability sets ("none" = reachable at once).
// Also flags traps (reachable spots with no way back to the dock), 40+ empty walkable columns and enemies placed in rock.
// Model: walk, jump 3 up / 4 across (traps use a generous 5 up / 7 across both ways) (Flashstep: 8 and 8), swim along water surfaces and kick 1 up out of them (measured: feet rise about 1.3 tiles),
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
      // far: the generous jump a good player makes (5 up / 7 across), used only to find traps; items use the cautious one
      const nb = (k, far) => { const x = k % W, y = (k - x) / W, out = [], add = q => { if (q >= 0) out.push(q); };
        const U = floatC(x, y) ? (ab.dash ? 6 : 1) : (ab.dash ? 8 : far ? 5 : 3), G = ab.dash ? 8 : far ? 7 : 4;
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
      const start = land(Z.dock.x, Z.dock.gy - 1), seen = new Set([start]), q = [start], back = new Map();
      while (q.length) { const c = q.pop(); for (const n of nb(c)) { if (!back.has(n)) back.set(n, []); back.get(n).push(c); if (!seen.has(n)) { seen.add(n); q.push(n); } } }
      const home = new Set([start]), q2 = [start];                 // spots that can get back to the dock
      while (q2.length) { const c = q2.pop(); for (const n of back.get(c) || []) if (!home.has(n)) { home.add(n); q2.push(n); } }
      const wide = new Set([start]), q3 = [start];                 // traps: reachable with the generous jump and no way home even with it (the water kick stays 1: feet rise about 1.3 tiles)
      while (q3.length) { const c = q3.pop(); for (const n of nb(c, true)) if (!wide.has(n)) { wide.add(n); q3.push(n); } }
      const back2 = new Map(); for (const c of wide) for (const n of nb(c, true)) { if (!back2.has(n)) back2.set(n, []); back2.get(n).push(c); }
      const home2 = new Set([start]), q4 = [start];
      while (q4.length) { const c = q4.pop(); for (const n of back2.get(c) || []) if (!home2.has(n)) { home2.add(n); q4.push(n); } }
      seen.traps = [...wide].filter(k => !home2.has(k));
      return seen;
    };
    const R = sets.map(s => ({ s, r: reach(Object.fromEntries(s.map(a => [a, 1]))) }));
    const items = [
      ...Z.upgrades.map(u => ({ n: u.name + (u.boss ? ` (after ${u.boss})` : ''), x: u.x, y: u.gy - 1, kind: u.kind })),
      ...Z.beacons.map(o => ({ n: 'beacon', x: o.x, y: o.gy - 1 })), ...Z.lamps.map(o => ({ n: 'lamp', x: o.x, y: o.gy - 1 })),
      ...Z.lore.map(o => ({ n: 'log: ' + o.title, x: o.x, y: o.gy - 1 })),
      ...Z.passages.filter(q => q.kind === 'skiff').map(q => ({ n: 'skiff to ' + q.to, x: q.x, y: q.gy - 1 })),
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
    // Feel pass (v0.60): traps (reachable, but no way back to the dock without dying), long empty walks, enemies in rock.
    const isBoss = id === 'tower' || id === 'gallery';
    if (!isBoss) {
      const cl = [];
      for (const { s: st, r } of R) for (const k of r.traps) { const x = k % W, y = (k - x) / W, c = cl.find(c => x >= c.x0 - 3 && x <= c.x1 + 3 && Math.abs(c.y - y) <= 6);
        const name = st.length ? st.join('+') : 'none'; if (c) { c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.sets.add(name); } else cl.push({ x0: x, x1: x, y, sets: new Set([name]) }); }
      for (const c of cl) { problems++; console.log(`TRAP at x ${c.x0}-${c.x1}, row ${c.y}: reachable but no way back to the dock (with ${[...c.sets].slice(0, 4).join(', ')}${c.sets.size > 4 ? ', ...' : ''})`); }
    }
    if (!isBoss) {
      const marks = [...Z.upgrades, ...Z.beacons, ...Z.lamps, ...Z.lore, ...Z.passages].map(o => o.x).concat(Z.enemies.map(e => e.x), Z.bosses.flatMap(b => [b.arena[0], b.arena[2]])).sort((a, b) => a - b);
      const cols = new Set([...R[15].r].map(k => k % W)), xs = [...cols].sort((a, b) => a - b);
      for (let i = 0; i < marks.length - 1; i++) { const a = marks[i], b = marks[i + 1], walk = xs.filter(x => x > a && x < b).length; if (walk >= 40 && !Z.bosses.some(o => a >= o.arena[0] - 1 && b <= o.arena[2] + 1)) console.log(`EMPTY: ${walk} walkable columns between x ${a} and ${b} with nothing in them`); }
    }
    for (const e of Z.enemies) { const fly = e.t === 'wing' || e.t === 'wisp' || e.t === 'bloat', y = fly || e.t === 'drip' ? e.y : e.y - 1, c = g[y] && g[y][e.x];   // walkers: y is the floor row
      if (c === '#' || c === 'I') { problems++; console.log(`ENEMY IN ROCK: ${e.t} at ${e.x},${e.y}`); } }
    const flasks = Z.upgrades.filter(u => u.kind === 'fuel');
    for (const a of Z.areas) { const f = flasks.filter(u => u.x >= a.x0 && u.x <= a.x1); if (f.length > 1) { problems++; console.log(`TOO MANY FLASKS in ${a.name}: ${f.map(u => u.name).join(', ')}`); } }
  }
  console.log(problems ? `\n${problems} problem(s): something is never reachable, or a boss arena needs an ability (open order wants every arena reachable with none).` : '\nAll reachable; every boss arena is open with no abilities.');
  if (errs.length) console.log(errs);
})();
