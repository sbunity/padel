// Ранг гравця. Очки ростуть і падають за правилом Ело: переміг сильніших, отримав більше. Перші PLACE матчів визначають стартовий ранг.
// У кожному рангу три сходинки (III, II, I), далі матч за підвищення. Після підвищення перші SAFE поразок ранг не заберуть
(function (root) {
  const PLACE = 5, STEP = 200, SAFE = 3, TOP = 6, NAMES = ['Без рангу', 'Бронза', 'Срібло', 'Золото', 'Платина', 'Діамант', 'Майстер'], ACC = ['', 'Бронзу', 'Срібло', 'Золото', 'Платину', 'Діамант', 'Майстра'], COLOR = ['#8b989e', '#b9713a', '#a9b8c0', '#e3ac2b', '#35b3a5', '#4f8ff0', '#b14fd8'];
  const DIV = [0, 67, 134, STEP - 1]; // межі сходинок усередині рангу; остання відкриває матч за підвищення
  const of = (r) => 1 + Math.max(0, Math.min(TOP - 1, Math.floor(r / STEP))), low = (t) => (t - 1) * STEP, cap = (t) => t * STEP - 1;
  // t ранг, st серія перемог, sh скільки поразок ще не скинуть
  const fresh = () => ({ r: 300, n: 0, w: 0, t: 0, st: 0, sh: 0, on: null });
  const load = (o) => { const d = Object.assign(fresh(), o || {}); if (d.n >= PLACE && !d.t) { d.t = of(d.r); if (d.t < TOP) d.r = Math.min(d.r, cap(d.t)); } return d; };
  const tier = (d) => (d.n < PLACE ? 0 : d.t), promo = (d) => tier(d) > 0 && d.t < TOP && d.r >= cap(d.t); // чи відкрито матч за підвищення
  const step = (d) => { const t = tier(d); if (!t || t === TOP) return { t, i: 0, k: t ? 1 : d.n / PLACE, left: 0 }; const x = d.r - low(t), i = x >= DIV[2] ? 2 : x >= DIV[1] ? 1 : 0; return { t, i, k: (x - DIV[i]) / (DIV[i + 1] - DIV[i]), left: DIV[i + 1] - x }; };
  const title = (d) => { const s = step(d); return NAMES[s.t] + (s.t && s.t < TOP ? ' ' + ['III', 'II', 'I'][s.i] : ''); };
  // mate, foes: сила напарника й двох суперників; res: 1 перемога, .5 нічия, 0 поразка; o: { my, their: рахунок, low: найбільше відставання, promo: матч за підвищення }
  function apply(d, mate, foes, res, o = {}) {
    const old = d.r, was = tier(d), before = title(d), rows = [], place = d.n < PLACE; let saved = false; d.n++; if (res === 1) { d.w++; d.st++; } else if (!res) d.st = 0;
    if (o.promo) { if (res === 1) { d.t++; d.r = low(d.t) + 20; d.sh = SAFE; } else { d.r -= 25; rows.push(['Матч за підвищення', -25]); } }
    else {
      const e = 1 / (1 + 10 ** ((foes[0] + foes[1] - d.r - mate) / 400)); let x = Math.round((place ? 120 : 40) * (res - e)); if (res === 1) x = Math.max(1, x); if (!res) x = Math.min(-1, x); rows.push([res === 1 ? 'Перемога' : res ? 'Нічия' : 'Поразка', x]);
      if (!place && res === 1 && x >= 10) { if (o.my >= 3 * o.their && o.my > 3) rows.push(['Розгром', 4]); if (o.low >= 3) rows.push(['Камбек', 3]); if (d.st >= 3) rows.push([`Серія ${d.st}`, 3]); } // за перемоги над значно слабшими бонусів нема
      d.r = Math.max(0, d.r + rows.reduce((a, q) => a + q[1], 0));
      if (place) { if (d.n === PLACE) { d.t = of(d.r); d.sh = SAFE; } }
      else if (d.t < TOP) d.r = Math.min(d.r, cap(d.t));
      if (!place && d.r < low(d.t)) { if (d.sh > 0) { d.r = low(d.t); saved = true; } else d.t--; }
      if (!place && !res && d.sh > 0) d.sh--;
    }
    return { d: d.r - old, rows, was, now: tier(d), before, after: title(d), saved, open: promo(d), left: Math.max(0, PLACE - d.n) };
  }
  root.Rank = { PLACE, STEP, SAFE, TOP, NAMES, ACC, COLOR, fresh, load, of, tier, step, title, promo, apply };
})(typeof window === 'undefined' ? module.exports : window);
