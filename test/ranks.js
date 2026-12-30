// Ранги ботів: кожен наступний має бути відчутно сильнішим. Запуск: node test/ranks.js [матчів]
const { Cup: U } = require('../public/cup.js'), { Court: C } = require('../public/engine.js');
const N = +process.argv[2] || 120, lv = (n) => { const p = { lv: U.base(), like: U.KEYS[Math.floor(Math.random() * U.KEYS.length)] }; U.botSpend(p, n, Math.random); return p.lv; };
const play = (a, b) => { const m = new C.Match({ to: 7, each: [...a, ...b] }); let k = 0; while (m.phase !== 'over' && k++ < 4e5) { m.step(1 / 60); m.ev.length = 0; } return [m.score[0] > m.score[1] ? 1 : 0, m.score[0] / (m.score[0] + m.score[1])]; };
const rate = (f) => { let w = 0, s = 0; for (let i = 0; i < N; i++) { const r = play(...f()); w += r[0]; s += r[1]; } return [w / N, s / N]; };
const pc = (x) => Math.round(x * 100) + '%';
for (const g of [0, 7, 13, 20]) {
  const up = U.SKILL.slice(1).map((_, i) => rate(() => [[0, 1].map(() => U.bot(lv(g), i + 1)), [0, 1].map(() => U.bot(lv(g), i))])[0]);
  // «жива» людина: її характеристики, реакція й вибір; напарник і суперники одного рангу
  const man = U.SKILL.map((_, i) => rate(() => [[{ ...U.human(lv(g)), react: .28, noise: .7, hv: undefined }, U.bot(lv(g), i)], [0, 1].map(() => U.bot(lv(g), i))]));
  console.log(`прокачка ${g}: вищий ранг перемагає сусіда ${up.map(pc).join(' ')} | модель людини: матчів ${man.map((x) => pc(x[0])).join(' ')}, очок ${man.map((x) => pc(x[1])).join(' ')}`);
  if (up.some((x) => x < .55)) { console.log('ПОМИЛКА: ранг не сильніший за нижчий'); process.exitCode = 1; }
}
