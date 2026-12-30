// Ранг гравця. Сила (рейтинг) росте й падає за звичним правилом Ело: переміг сильніших, отримав більше. Перші PLACE матчів визначають стартовий ранг
(function (root) {
  const PLACE = 5, STEP = 200, NAMES = ['Без рангу', 'Бронза', 'Срібло', 'Золото', 'Платина', 'Діамант', 'Майстер'], COLOR = ['#8b989e', '#b9713a', '#a9b8c0', '#e3ac2b', '#35b3a5', '#4f8ff0', '#b14fd8'];
  const fresh = () => ({ r: 300, n: 0, w: 0, on: null });
  const of = (r) => 1 + Math.max(0, Math.min(5, Math.floor(r / STEP)));
  const tier = (d) => (d.n < PLACE ? 0 : of(d.r));
  // mate, foes: сила напарника й двох суперників; res: 1 перемога, .5 нічия, 0 поразка
  function apply(d, mate, foes, res) {
    const was = tier(d), e = 1 / (1 + 10 ** ((foes[0] + foes[1] - d.r - mate) / 400)), K = d.n < PLACE ? 120 : 40; let x = Math.round(K * (res - e)); if (res === 1) x = Math.max(1, x); if (res === 0) x = Math.min(-1, x);
    const old = d.r; d.r = Math.max(0, d.r + x); d.n++; if (res === 1) d.w++; return { d: d.r - old, was, now: tier(d), left: Math.max(0, PLACE - d.n) };
  }
  root.Rank = { PLACE, STEP, NAMES, COLOR, fresh, of, tier, apply };
})(typeof window === 'undefined' ? module.exports : window);
