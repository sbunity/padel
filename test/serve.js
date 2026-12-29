// Подача: у квадрат по діагоналі, вибір людини, приймаючі за лінією до удару. Запуск: node test/serve.js
const { Arena } = require('../src/arena.js'), { Court: C } = require('../public/engine.js'), { Cup: U } = require('../public/cup.js');
const lv = { pow: 2, acc: 1, spd: 3 }; let n = 0, bad = 0, mid = [], near = [], deep = [], wait = [];
for (let g = 0; g < 200; g++) { const m = new Arena({ sum: 16, human: [true, true, true, true], each: [0, 1, 2, 3].map(() => U.human(lv)) }); let k = 0, t = 0, mode = g % 3, sent = false;
  while (m.phase !== 'over' && k++ < 60000) {
    if (m.phase === 'ready') { t += 1 / 60; for (const p of m.ps) { const back = m.held(p); m.move(p.id, p.tx, back && C.side(p.team, 0) === 10 && Math.abs(p.y - 10) >= 7 ? 10 : p.ty, 1 / 60); // щойно став на місце, лізе до сітки
        if (back && t > 1.5 && Math.abs(p.y - 10) < 7) bad++; }
      if (mode && !sent && t > .3) { sent = true; const g2 = -m.sSide; m.serveTo(g2 * (mode === 1 ? .2 : 9), C.side(1 - m.server.team, mode === 1 ? 0 : 9), true); } }
    m.step(1 / 60);
    for (const e of m.ev.splice(0)) if (e.e === 'hit' && e.type === 'serve') { n++; const x = -m.sSide * e.to[0], d = Math.abs(e.to[1] - 10), land = m.tr.land; if (m.tr.fault || x < .1 || x > 4.9 || d > 6.9 || (e.to[1] - 10) * (e.f[1] - 10) > 0 || Math.abs(e.f[1] - 10) < 7) bad++; [mid, near, deep][mode].push([x, d]); wait.push(t); t = 0; sent = false; } } }
const av = (a) => a[0].map((_, i) => (a.reduce((s, v) => s + v[i], 0) / a.length).toFixed(1)).join(' × ');
wait.sort((a, b) => a - b); console.log(`подач ${n}; без вибору ${av(mid)} м, ближче до центру й сітки ${av(near)}, до скла й лінії ${av(deep)}; очікування ${wait[wait.length >> 1].toFixed(1)} с; ${bad ? 'ПОМИЛКА ' + bad : 'гаразд'}`); if (bad) process.exitCode = 1;
