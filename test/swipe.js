// Довгий свайп: завжди лоб. Середній і короткий: ніколи не лоб. Запуск: node test/swipe.js
const { Arena } = require('../src/arena.js'); const { Cup: U } = require('../public/cup.js'); const lv = { pow: 2, acc: 3, spd: 3 }, bad = {}, n = {};
for (let g = 0; g < 60; g++) { const m = new Arena({ sum: 8, human: [false, true, false, false], each: [0, 1, 2, 3].map((i) => (i === 1 ? U.human(lv) : U.bot(lv, 1))) }); let k = 0, want = null;
  while (m.phase !== 'over' && k++ < 60000) { if (m.phase === 'fly' && m.owner === m.ps[1] && m.guide) { m.move(1, m.guide[0] - 0.4, m.guide[1], 1 / 60); if (!m.ps[1].armed) { want = 1 + Math.floor(Math.random() * 2); m.arm(1, Math.random() * 6 - 3, want === 1 ? 2 : 4 + Math.random() * 4, want); } } m.step(1 / 60);
    for (const e of m.ev.splice(0)) if (e.e === 'hit' && e.i === 1 && e.type !== 'serve' && want) { n[want] = (n[want] || 0) + 1; if ((want === 1) !== (e.type === 'lob')) bad[want] = (bad[want] || 0) + 1; want = null; } } }
console.log('лобів', n[1], 'низьких', n[2], Object.keys(bad).length ? 'ПОМИЛКА ' + JSON.stringify(bad) : 'гаразд'); if (Object.keys(bad).length) process.exitCode = 1;
