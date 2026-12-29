// Якість картинки: заминки не шкодять, слабкий телефон спрощується, після перегріву чіткість повертається. Запуск: node test/quality.mjs
import { makeQuality } from '../art/3d/quality.js'; let bad = 0;
function run(name, sec, ms, ok, level = 0) { let q, n = 0, slow = 0, low = level; q = makeQuality({ level, set: () => { n++; low = Math.max(low, q.level); }, slow: () => slow++ }); for (let t = 0; t < sec * 1000;) { const d = ms(t / 1000, q.level); q.frame(d, t % 9000 > 7000); t += d; } const good = ok(q.level, low, n, slow); if (!good) bad++; console.log(good ? 'ok  ' : 'ПОМИЛКА', name, '| рівень', q.level, 'найнижчий', low, 'змін', n); }
const r = () => Math.random() * 2;
run('швидкий телефон, важкий старт 8 с', 90, (t) => (t < 8 ? (Math.random() < .3 ? 60 : 17) : 16.7), (l, low) => l === 0 && low === 0);
run('швидкий телефон, раз на секунду заминка', 90, () => (Math.random() < .02 ? 120 : 16 + r()), (l, low) => l === 0 && low === 0);
run('застряг на найнижчому, а телефон швидкий', 120, () => 16.7, (l) => l === 0, 3);
run('перегрівся на 30 с і відпустило', 240, (t, l) => (t > 20 && t < 50 ? [34, 28, 24, 17][l] : 16.7), (l) => l === 0);
run('тягне лише рівень 2', 300, (t, l) => [30, 25, 17, 14][l], (l, low, n) => l === 2 && n <= 5);
run('енергозбереження, 30 кадрів завжди', 120, () => 33.3, (l, low, n) => l === 0 && n === 2);
run('дуже слабкий: підказуємо 2D', 120, (t, l) => [140, 110, 90, 70][l], (l, low, n, s) => l === 3 && s === 1);
if (bad) process.exitCode = 1;
