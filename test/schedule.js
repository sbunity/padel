// Кожен з кожним у парі рівно раз. Запуск: node test/schedule.js
const { Cup: U } = require('../public/cup.js');
for (const n of [4, 8]) {
  const pairs = {};
  for (let r = 0; r < U.rounds(n); r++) for (const t of U.schedule(n, r).flat()) { const k = [...t].sort().join('-'); pairs[k] = (pairs[k] || 0) + 1; }
  const ok = Object.keys(pairs).length === n * (n - 1) / 2 && Object.values(pairs).every((v) => v === 1);
  console.log(`${n} гравців: ${ok ? 'гаразд' : 'ПОМИЛКА'}`); if (!ok) process.exitCode = 1;
}
