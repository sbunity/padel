// Відскок від бокової сітки: трохи випадковий, однаковий у сервера й у телефонів. Запуск: node test/mesh.js
const { Arena } = require('../src/arena.js'), { Court: C } = require('../public/engine.js'), { Cup: U } = require('../public/cup.js');
// bad до 1: раз на ~500 тис. ударів відскок від скла припадає на межу кроку, і округлення зсуває його на один крок
const lv = { pow: 3, acc: 3, spd: 3 }; let hits = 0, mesh = 0, bad = 0, off = [], miss = 0, pts = 0, glassBad = 0;
for (let g = 0; g < 300; g++) { const m = new Arena({ sum: 8, each: [0, 1, 2, 3].map(() => U.bot(lv, 1)) }); let k = 0, seen = false;
  while (m.phase !== 'over' && k++ < 60000) { m.step(1 / 60); for (const e of m.ev.splice(0)) {
    if (e.e === 'mesh') seen = true; if (e.e === 'point') { pts++; if (seen && e.why === 'win') miss++; } if (e.e !== 'hit') continue; seen = false; hits++; const tr = m.tr; if (tr.fault) continue;
    const f = (s) => C.path({ x: s * e.f[0], y: s < 0 ? 20 - e.f[1] : e.f[1], z: e.f[2] }, { x: s * e.to[0], y: s < 0 ? 20 - e.to[1] : e.to[1] }, e.T, !!e.n, null, e.j ? { a: s * e.j[0], b: e.j[1] } : null), a = f(1), b = f(-1);
    for (let i = 0; i < tr.pts.length; i += 5) { const p = tr.pts[i], q = a.pts[i], r = b.pts[i]; if (!q || !r || Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) > 1e-6 || Math.hypot(p.x + r.x, p.y - 20 + r.y) > 1e-6) { bad++; break; } }
    if (!tr.mesh) { if (tr.plain) glassBad++; continue; } mesh++; const p = C.at(tr, tr.mesh + .5), q = C.at(tr.plain, tr.mesh + .5); off.push(Math.hypot(p.x - q.x, p.y - q.y)); } } }
off.sort((a, b) => a - b); console.log(`ударів ${hits}, у сітку ${mesh} (${(mesh / hits * 100).toFixed(1)}%), зсув за пів секунди: половина до ${off[off.length >> 1].toFixed(2)} м, найбільший ${off.at(-1).toFixed(2)} м; очок ${pts}, програно після сітки ${miss}; ${bad > 1 || glassBad || !mesh ? 'ПОМИЛКА' : 'гаразд'}`); if (bad > 1 || glassBad || !mesh) process.exitCode = 1;
