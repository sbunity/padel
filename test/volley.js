// Гра біля сітки: чи зараховується удар живої людини (реакція 0,3 с, свайп 0,12-0,25 с). Запуск: node test/volley.js
const { Court: C } = require('../public/engine.js'), { Cup: U } = require('../public/cup.js'), { Arena } = require('../src/arena.js'); let bad = 0; const P = 0.8, lv = { pow: 2, acc: 2, spd: 3 }, N = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / 0.7; };
const res = { drive: [0, 0, 0], smash: [0, 0, 0], soft: [0, 0, 0] };
for (let g = 0; g < 6000; g++) {
  const m = new C.Match({ to: 7, each: [0, 1, 2, 3].map(() => U.bot(lv, 1)), pilot: 1, pilotStats: U.human(lv) }), me = m.pilot, f = m.ps[2 + (g & 1)]; me.x = me.tx = 2.4; me.y = me.ty = 13; m.ps[0].x = -2.4; m.ps[0].y = 13; f.x = g & 1 ? 2.4 : -2.4; f.y = 7; m.last = m.ps[0];
  m.plan = { p: f, t: 0, slack: 1, pos: { x: f.x + 0.5, y: 7, z: 0.6 + Math.random() * 1.6 }, q: 1 }; m.phase = 'fly'; m.tr = { pts: [], end: 9 }; m.strike(); const r = res[m.type]; if (m.tr.fault || !r || !m.mine) continue;
  let out = null; for (let t = 0; t < m.tr.end; t += 0.005) { const q = C.at(m.tr, t); if (q.y > 10.2 && q.z < 2.7 && Math.hypot(q.x - me.x, q.y - me.y) <= me.reach) out = t; else if (out !== null) break; } if (out === null) continue;
  const lift = (0.3 + N() * 0.05 + 0.12 + Math.random() * 0.13) * P; r[0]++; if (lift <= out) r[1]++; // палець відпущено
  while (m.phase === 'fly' && m.last.team && m.t < lift) m.step(1 / 90); let ok = false; for (let i = 0; i < 60 && !ok && m.phase === 'fly' && m.last.team; i++) { const n = m.reachable() || m.late(); if (n && (n.d < 0.65 || !m.reachable() || i > 12)) ok = m.pilotHit({ x: 0, y: 4.5, flat: true }); if (!ok) m.step(1 / 90); } if (ok) { r[2]++; const b = m.ball(); if (!isFinite(b.x) || m.last !== me) bad++; }
}
// на сервері: удар дійшов через 0,1 с після того, як м'яч проминув гравця
let late = 0, all = 0, far = 0; for (let g = 0; g < 400; g++) for (const wait of [0.2, 0.6]) {
  const m = new Arena({ sum: 8, human: [false, true, false, false], each: [0, 1, 2, 3].map(() => U.human(lv)) }), me = m.ps[1], f = m.ps[3]; me.x = me.tx = 2.4; me.y = me.ty = 13; m.last = m.ps[0]; f.x = 2.4; f.y = 7; m.phase = 'fly'; m.launch(f, { x: 2.4, y: 7, z: 1.2 }, { x: 2.5, y: 17.5 }, { type: 'drive', T: 0.8 }); if (m.owner !== me) continue;
  let was = null; for (let i = 0; i < 90 && m.phase === 'fly'; i++) { m.step(1 / 120); if (m.near(me)) was = m.t; else if (was !== null) break; } const t0 = m.t; while (m.t - t0 < wait && m.phase === 'fly' && m.last === f) m.step(1 / 120); if (m.last !== f || m.phase !== 'fly') continue; m.arm(1, 0, 4, 2); m.step(1 / 120); if (wait < 0.4) { all++; if (m.last === me) late++; } else if (m.last === me) far++;
}
if (late < all * 0.98 || !all || far) bad++; for (const k in res) if (res[k][2] < res[k][1] - res[k][0] * 0.05 - 1) bad++; if (res.drive[2] / res.drive[0] < 0.95) bad++;
console.log('біля сітки, влучних реакцій було → стало:', Object.entries(res).map(([k, [n, a, b]]) => `${k} ${Math.round(a / n * 100)}% → ${Math.round(b / n * 100)}%`).join(', '), `; сервер: запізнілий ${late}/${all}, надто пізній ${far}`, bad ? 'ПОМИЛКА ' + bad : 'гаразд'); if (bad) process.exitCode = 1;
