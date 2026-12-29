// Удар через своє скло і високий лоб. Запуск: node test/glass.js
const { Arena } = require('../src/arena.js'), { Court: C } = require('../public/engine.js'), { Cup: U } = require('../public/cup.js');
const lv = { pow: 2, acc: 2, spd: 3 }; let shots = 0, fault = {}, near = {}, sync = 0, wall = 0, far = 0, apex = 0;
for (let g = 0; g < 150; g++) {
  const m = new Arena({ sum: 8, human: [true, false, true, false], each: [0, 1, 2, 3].map((i) => (i % 2 ? U.bot(lv, 1) : U.human(lv))) }); let k = 0, sent = -1;
  while (m.phase !== 'over' && k++ < 60000) {
    for (const p of m.ps) if (p.human && m.phase === 'fly' && m.last.team !== p.team) { // «людина» біжить, куди просить підказка, і б'є через скло
      const [x, y] = m.guide && m.owner === p ? m.guide : [p.x, p.y], d = Math.hypot(x - p.x, y - p.y), v = Math.min(d, p.speed / 60); if (d > .01) m.move(p.id, p.x + (x - p.x) / d * v, p.y + (y - p.y) / d * v, 1 / 60);
      if (m.owner === p && sent !== m.hits && d < .3) { sent = m.hits; m.arm(p.id, Math.random() * 7 - 3.5, C.side(1 - p.team, 5 + Math.random() * 3), 3); }
    }
    const back = m.ps.map((p) => Math.abs(p.y - 10) > 7); m.step(1 / 60);
    for (const e of m.ev.splice(0)) { if (e.e !== 'hit') { sent = -1; continue; } if (!m.ps[e.i].human || e.type === 'serve') continue; if (back[e.i] !== (e.type === 'glass')) throw new Error('не з того місця ' + JSON.stringify(e)); if (e.type !== 'glass') { far++; const q = C.path({ x: e.f[0], y: e.f[1], z: e.f[2] }, { x: e.to[0], y: e.to[1] }, e.T, !!e.n); near[q.fault || 'у корт'] = (near[q.fault || 'у корт'] || 0) + 1; if (e.type !== 'soft' || Math.abs(e.to[1] - 10) > 5.6) throw new Error('мав бути легкий удар ' + JSON.stringify(e)); continue; }
      shots++; const tr = C.path({ x: e.f[0], y: e.f[1], z: e.f[2] }, { x: e.to[0], y: e.to[1] }, e.T, !!e.n, { x: e.w[0], z: e.w[1], t: e.w[2] }, e.j ? { a: e.j[0], b: e.j[1] } : null);
      if (Math.abs(tr.end - m.tr.end) > 1e-6 || tr.pts.length !== m.tr.pts.length || tr.pts.some((q, i) => Math.abs(q.t - i * .03) > .031)) sync++;
      const q = C.at(tr, tr.wall); if (Math.min(q.y, 20 - q.y) > .4) wall++; apex += Math.max(...tr.pts.map((o) => o.z)); fault[tr.fault || 'у корт'] = (fault[tr.fault || 'у корт'] || 0) + 1;
      const i = tr.pts.findIndex((o, j) => j && (tr.pts[j - 1].y - 10) * (o.y - 10) <= 0); if (i > 0 && !tr.fault && tr.pts[i].z < .95) throw new Error('крізь сітку'); }
  }
}
console.log('ударів через скло', shots, fault, 'висота', (apex / shots).toFixed(1), 'легких із-перед лінії', far, near, sync || wall || !shots ? 'ПОМИЛКА' : 'гаразд', sync, wall); if (sync || wall || !shots) process.exitCode = 1;
