// Usage: node tools/make-icons.js  (needs Playwright). Draws the home-screen icon (the lighthouse lit over a night sea)
// at 180 (iOS), 192 (Android) and 512 px, plus a 32 px favicon, into the repo root.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
const out = await p.evaluate(() => {
  function draw(S) {
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.scale(S / 512, S / 512);
    let g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#050b1c'); g.addColorStop(0.62, '#10213b'); g.addColorStop(1, '#173150'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); x.translate(22, 0);
    // stars
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { const sx = r() * 512, sy = r() * 300; x.fillStyle = `rgba(225,232,255,${0.25 + r() * 0.55})`; const z = r() < 0.15 ? 3 : 2; x.fillRect(sx, sy, z, z); }
    // moon
    x.save(); x.beginPath(); x.rect(330, 50, 120, 120); x.arc(400, 98, 33, 0, 7); x.clip('evenodd'); x.fillStyle = '#d6deee'; x.beginPath(); x.arc(388, 106, 34, 0, 7); x.fill(); x.restore();
    const lx = 230, ly = 176;                    // the lamp
    // beams
    x.save(); x.globalCompositeOperation = 'lighter';
    for (const [a0, a1, al] of [[-0.24, 0.02, 0.32], [Math.PI - 0.02, Math.PI + 0.2, 0.22]]) {
      const bg = x.createRadialGradient(lx, ly, 6, lx, ly, 460); bg.addColorStop(0, `rgba(255,214,140,${al})`); bg.addColorStop(1, 'rgba(255,190,100,0)');
      x.fillStyle = bg; x.beginPath(); x.moveTo(lx, ly); x.arc(lx, ly, 460, a0, a1); x.closePath(); x.fill();
    }
    const hg = x.createRadialGradient(lx, ly, 0, lx, ly, 120); hg.addColorStop(0, 'rgba(255,210,130,.75)'); hg.addColorStop(0.25, 'rgba(255,180,90,.3)'); hg.addColorStop(1, 'rgba(255,160,70,0)');
    x.fillStyle = hg; x.fillRect(lx - 120, ly - 120, 240, 240); x.restore();
    // sea
    g = x.createLinearGradient(0, 372, 0, 512); g.addColorStop(0, '#0e2840'); g.addColorStop(1, '#040b16'); x.fillStyle = g; x.fillRect(-40, 372, 600, 140);
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const yy = 386 + i * 15, w = 60 - i * 6; x.fillStyle = `rgba(255,200,120,${0.22 - i * 0.025})`; x.fillRect(lx - w / 2 + Math.sin(i * 1.7) * 8, yy, w, 3); }
    x.restore();
    x.strokeStyle = 'rgba(150,200,230,.18)'; x.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const yy = 392 + i * i * 7; x.beginPath(); for (let k = -40; k <= 560; k += 16) { const py = yy + Math.sin(k * 0.03 + i * 2) * (2 + i); k > -40 ? x.lineTo(k, py) : x.moveTo(k, py); } x.stroke(); }
    // rock
    x.fillStyle = '#0a131d'; x.beginPath(); x.moveTo(120, 380); x.quadraticCurveTo(150, 330, 190, 318); x.lineTo(275, 312); x.quadraticCurveTo(320, 330, 348, 380); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(160,180,200,.22)'; x.lineWidth = 2; x.beginPath(); x.moveTo(150, 340); x.quadraticCurveTo(170, 322, 190, 318); x.lineTo(275, 312); x.stroke();
    // tower: tapering, with a band
    x.fillStyle = '#0c1722'; x.beginPath(); x.moveTo(204, 318); x.lineTo(214, 200); x.lineTo(246, 200); x.lineTo(256, 318); x.closePath(); x.fill();
    x.fillStyle = 'rgba(150,175,200,.16)'; x.beginPath(); x.moveTo(246, 200); x.lineTo(256, 318); x.lineTo(250, 318); x.lineTo(241, 200); x.closePath(); x.fill();   // moonlit edge
    x.fillStyle = '#14212e'; x.beginPath(); x.moveTo(208, 268); x.lineTo(252, 268); x.lineTo(253, 280); x.lineTo(207, 280); x.fill();
    x.fillStyle = '#0c1722'; x.fillRect(206, 194, 48, 8);                               // gallery
    x.fillStyle = '#ffd98a'; x.fillRect(216, 162, 28, 32);                              // lamp room, lit
    x.fillStyle = '#fff3d0'; x.fillRect(224, 168, 12, 22);
    x.fillStyle = '#0c1722'; x.fillRect(214, 160, 32, 4); x.fillRect(228, 162, 3, 32);
    x.beginPath(); x.moveTo(210, 162); x.lineTo(230, 140); x.lineTo(250, 162); x.closePath(); x.fill();   // roof
    x.fillRect(228, 128, 3, 14);
    return c.toDataURL('image/png');
  }
  return { a: draw(180), b: draw(192), c: draw(512), d: draw(32) };
});
const fs = require('fs'), dir = require('path').resolve(__dirname, '..') + '/';
for (const [k, f] of [['a', 'icon-180.png'], ['b', 'icon-192.png'], ['c', 'icon-512.png'], ['d', 'favicon-32.png']]) fs.writeFileSync(dir + f, Buffer.from(out[k].split(',')[1], 'base64'));
await b.close(); })();
