// Правила турніру Американо й прокачки. Без графіки: цей файл згодом можна поставити на сервер.
(function (root) {
  // чотири характеристики, рівні 1..6
  const STAT = {
    pow: { name: 'Сила', text: 'м’яч летить швидше', v: [0.9, 1.08, 1.26, 1.44, 1.62, 1.8] },
    acc: { name: 'Точність', text: 'менший розкид удару', v: [2.3, 1.8, 1.35, 1, 0.7, 0.45] },
    rch: { name: 'Реакція', text: 'ширше коло, дістаєш далі', v: [1.15, 1.27, 1.39, 1.51, 1.63, 1.75] },
    spd: { name: 'Швидкість руху', text: 'швидше бігаєш по корту', v: [3.9, 4.25, 4.6, 4.95, 5.3, 5.7] }, // метрів за секунду
  };
  const MAX = 6, START = 4, base = () => ({ pow: 1, acc: 1, rch: 1, spd: 1 });
  // налаштування турніру: скільки очок розкидати на старті (20 = усе на максимум) і скільки додавати після раунду
  const GIFT = 20, GAIN = 5; // найбільше, що можна вибрати
  const KEYS = Object.keys(STAT), val = (k, l) => STAT[k].v[l - 1];
  // гравець-людина: точні правила двох кіл
  const human = (l) => ({ speed: val('spd', l.spd), react: 0.2, reach: val('rch', l.rch ?? l.spd), acc: val('acc', l.acc) / 0.55, pow: val('pow', l.pow), hv: Math.max(0, val('pow', l.pow) - 1) });
  // бот має ті самі рівні, але грає через власні рішення: складність змінює реакцію й помилки у виборі
  // ранги, спільні для ботів і гравців. sp: додаток до швидкості, k: множник розкиду, rk: ширше дістає, pw: сильніший удар, trick: частка хитрих ударів, elo: сила для рейтингу
  const SKILL = [
    { name: 'Бронза', react: 0.5, noise: 1.6, sp: 0, k: 1, rk: 0, pw: 0, elo: 100 },
    { name: 'Срібло', react: 0.4, noise: 1.2, sp: 0.2, k: 0.97, rk: 0, pw: 0, elo: 300 },
    { name: 'Золото', react: 0.32, noise: 0.85, sp: 0.34, k: 0.93, rk: 0.01, pw: 0.01, elo: 500 },
    { name: 'Платина', react: 0.27, noise: 0.68, sp: 0.45, k: 0.87, rk: 0.025, pw: 0.03, elo: 700, trick: { back: 0.05 } },
    { name: 'Діамант', react: 0.225, noise: 0.53, sp: 0.56, k: 0.81, rk: 0.04, pw: 0.05, elo: 900, trick: { back: 0.08 } },
    { name: 'Майстер', react: 0.18, noise: 0.4, sp: 0.7, k: 0.74, rk: 0.06, pw: 0.075, elo: 1100, trick: { back: 0.1 } }];
  const bot = (l, sk) => { const s = SKILL[sk]; return { speed: 3.02 + 0.2 * (l.spd - 1) + s.sp, react: s.react, reach: 0.92 + 0.045 * ((l.rch ?? l.spd) - 1) + s.rk, acc: [1.4, 1.2, 1.02, 0.88, 0.76, 0.66][l.acc - 1] * s.k, pow: 0.86 + 0.06 * (l.pow - 1) + s.pw, hv: 0.1 * (l.pow - 1) + s.pw, noise: s.noise, trick: s.trick }; };
  // дати n очок: вертає, скільки лишилось розкидати. Якщо вистачає на все, піднімає все саме
  const space = (lv) => KEYS.reduce((a, k) => a + MAX - lv[k], 0);
  function give(lv, n) { if (n < space(lv)) return n; KEYS.forEach((k) => (lv[k] = MAX)); return 0; }
  // суперник із кампанії: вміння q плавно від 0 (новачок) до 1 (профі)
  const mixd = (a, b, q) => a + (b - a) * q;
  const foe = (l, q, trick) => ({ ...bot(l, 0), speed: 2.85 + 0.19 * (l.spd - 1) + 0.45 * q, react: Math.max(0.12, mixd(0.6, 0.22, q)), noise: Math.max(0.4, mixd(1.8, 0.7, q)), trick });
  // бот розкидає очки за своїм характером
  function botSpend(p, n, rnd) { for (; n > 0; n--) { const ks = KEYS.filter((k) => p.lv[k] < MAX); if (!ks.length) return; const w = ks.map((k) => (k === p.like ? 2.2 : 1)); let t = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (i < ks.length - 1 && (t -= w[i]) > 0) i++; p.lv[ks[i]]++; } }
  // Американо: з кожним у парі рівно раз
  const rounds = (n) => n - 1;
  function schedule(n, r) {
    if (n === 4) return [[[0, r + 1], [1, 2, 3].filter((x) => x !== r + 1)]];
    const f = (x) => ((x + r) % 7) + 1; return [[[0, f(0)], [f(4), f(5)]], [[f(1), f(3)], [f(2), f(6)]]];
  }
  const settle = (ps, c, s) => c.forEach((t, i) => t.forEach((id) => { ps[id].pts += s[i]; if (s[i] > s[1 - i]) ps[id].wins++; }));
  const table = (ps) => [...ps].sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.id - b.id);
  root.Cup = { STAT, KEYS, MAX, START, GIFT, GAIN, space, give, SKILL, base, val, human, bot, foe, botSpend, rounds, schedule, settle, table };
})(typeof window === 'undefined' ? module.exports : window);
