// Кампанія: три клуби Ясс, у кожному чотири матчі й бос. Без графіки, щоб можна було перевірити звичайним Node
(function (root) {
  // суперники a й напарник b: номери персонажів (вигляд та ім'я), q: вміння 0..1, l: їхня прокачка [сила, точність, швидкість], m: прокачка напарника
  // task: третя зірка. hit: зроби n таких ударів; win: виграй ними n очок; row: n очок поспіль; lose: віддай не більше n; long: виграй розіграш на n ударів
  const CLUBS = [
    { id: 'up', name: 'Up Paddle', court: '0.0.0.1', need: 0, text: 'Перші кроки: базові удари й прості суперники', games: [
      { t: 'Знайомство', a: [4, 5], b: 1, q: 0, l: [1, 1, 1], m: [1, 1, 1], to: 5, task: { k: 'hit', s: 'lob', n: 2 } },
      { t: 'Удар згори', a: [7, 6], b: 2, q: 0.14, l: [1, 1, 2], m: [1, 2, 1], to: 5, task: { k: 'hit', s: 'smash', n: 2 } },
      { t: 'Не поспішай', a: [3, 1], b: 4, q: 0.3, l: [1, 2, 2], m: [1, 1, 2], to: 5, task: { k: 'long', n: 8 } },
      { t: 'Скло допоможе', a: [2, 5], b: 7, q: 0.4, l: [2, 2, 2], m: [1, 2, 2], to: 5, task: { k: 'hit', s: 'glass', n: 2 } },
      { t: 'Раду та Іоана', boss: 1, a: [3, 6], names: ['Раду', 'Іоана'], b: 1, q: 0.5, l: [2, 2, 2], m: [2, 2, 2], to: 7, trick: { lob: .4 }, say: 'Лобують майже щоразу. Стій ближче до центру й забивай смешем', task: { k: 'hit', s: 'smash', n: 3 }, gives: 'slice' }] },
    { id: 'sa', name: 'Strategic Arena', court: '3.2.1.1', need: 7, text: 'Суперники грають від скла й підрізають', games: [
      { t: 'Новий удар', a: [1, 7], b: 5, q: 0.55, l: [2, 2, 3], m: [2, 2, 3], to: 5, task: { k: 'hit', s: 'slice', n: 3 } },
      { t: 'Тримай рахунок', a: [4, 2], b: 6, q: 0.62, l: [3, 2, 3], m: [2, 3, 3], to: 5, task: { k: 'lose', n: 2 } },
      { t: 'Серія', a: [6, 3], b: 2, q: 0.7, l: [3, 3, 3], m: [3, 3, 3], to: 5, task: { k: 'row', n: 3 } },
      { t: 'Низький м’яч', a: [5, 7], b: 4, q: 0.74, l: [3, 3, 3], m: [3, 3, 3], to: 5, trick: { back: .2 }, task: { k: 'win', s: 'slice', n: 1 } },
      { t: 'Влад і Елена', boss: 1, a: [2, 4], names: ['Влад', 'Елена'], b: 3, q: 0.84, l: [3, 4, 4], m: [3, 4, 3], to: 7, trick: { back: .25 }, say: 'Підрізають і б’ють через скло. Підходь до м’яча раніше', task: { k: 'hit', s: 'glass', n: 3 } }] },
    { id: 'fzn', name: 'FZN Arena', court: '7.0.3.1', need: 16, text: 'Великий турнір міста. Звідси виходять чемпіонами', games: [
      { t: 'Відбір', a: [3, 5], b: 1, q: 0.84, l: [4, 4, 4], m: [4, 4, 4], to: 5, task: { k: 'long', n: 12 } },
      { t: 'Групова гра', a: [6, 1], b: 7, q: 0.9, l: [4, 4, 4], m: [4, 4, 4], to: 5, trick: { lob: .15 }, task: { k: 'hit', s: 'slice', n: 4 } },
      { t: 'Чвертьфінал', a: [2, 7], b: 5, q: 0.95, l: [4, 5, 4], m: [4, 5, 4], to: 5, trick: { back: .15 }, task: { k: 'row', n: 3 } },
      { t: 'Півфінал', a: [4, 3], b: 6, q: 1.02, l: [4, 5, 5], m: [5, 4, 5], to: 5, trick: { back: .15, lob: .1 }, task: { k: 'lose', n: 3 } },
      { t: 'Фінал', boss: 1, a: [5, 6], names: ['Андрей', 'Крістіна'], b: 2, q: 1.04, l: [5, 5, 5], m: [5, 5, 5], to: 7, trick: { back: .15, lob: .15 }, say: 'Чемпіони міста вміють усе: лоби, слайси, удари від скла', task: { k: 'hit', s: 'smash', n: 3 } }] },
  ];
  const GAMES = CLUBS.flatMap((c, k) => c.games.map((g, j) => ({ ...g, club: k, j }))); GAMES.forEach((g, i) => (g.i = i));
  const lv = ([pow, acc, spd]) => ({ pow, acc, spd });
  const fresh = () => ({ lv: { pow: 1, acc: 1, spd: 1 }, stars: {} });
  // зірки матчу: біти 1 перемога, 2 різниця, 4 завдання. Збираються за кілька спроб
  const bits = (v) => (v & 1) + (v >> 1 & 1) + (v >> 2 & 1), got = (d, i) => d.stars[i] || 0, total = (d) => Object.values(d.stars).reduce((a, b) => a + bits(b), 0), wins = (d) => GAMES.filter((g) => got(d, g.i)).length;
  // за першу перемогу в кожному матчі одне очко прокачки: на останній виграш якраз усе на максимумі
  const free = (d) => wins(d) - (d.lv.pow + d.lv.acc + d.lv.spd - 3);
  const clubOpen = (d, k) => !k || !!got(d, k * 5 - 1) && total(d) >= CLUBS[k].need;
  const open = (d, i) => clubOpen(d, GAMES[i].club) && (!GAMES[i].j || !!got(d, i - 1));
  const next = (d) => { const g = GAMES.find((x) => open(d, x.i) && !got(d, x.i)); return g ? g.i : null; };
  const has = (d, s) => s !== 'slice' || !!got(d, 4); // слайс відкриває перший бос
  // лічильник матчу: події рушія -> виконання завдання
  const NAME = { lob: ['лоб', 'лоби', 'лобів', 'лобом'], smash: ['смеш', 'смеші', 'смешів', 'смешем'], slice: ['слайс', 'слайси', 'слайсів', 'слайсом'], glass: ['удар через скло', 'удари через скло', 'ударів через скло', 'ударом через скло'] };
  const text = (t) => t.k === 'hit' ? `Зроби ${t.n} ${NAME[t.s][t.n === 1 ? 0 : t.n < 5 ? 1 : 2]}` : t.k === 'win' ? `Виграй ${t.n} ${t.n === 1 ? 'очко' : 'очки'} ${NAME[t.s][3]}` : t.k === 'row' ? `Виграй ${t.n} очки поспіль` : t.k === 'lose' ? `Віддай не більше ${t.n} очок` : `Виграй розіграш на ${t.n}+ ударів`;
  // кнопкою слайсу й удару через скло немає: замість них смеш
  const task = (g, swipe) => (swipe || !g.task.s || g.task.s === 'lob' || g.task.s === 'smash' ? g.task : { ...g.task, k: 'hit', s: 'smash', n: 2 });
  const meter = (t) => ({ t, n: 0, row: 0, lost: 0 });
  function count(q, e, me, m) { // повертає true, якщо завдання щойно просунулось
    const t = q.t, was = q.n; if (e.e === 'hit' && t.k === 'hit' && e.p === me && e.type === t.s) q.n++;
    if (e.e === 'point') { const ok = !e.w; q.row = ok ? q.row + 1 : 0; if (!ok) q.lost++; if (t.k === 'row') q.n = Math.max(q.n, q.row); if (t.k === 'win' && ok && e.why === 'win' && e.p === me && m.type === t.s) q.n++; if (t.k === 'long' && ok) q.n = Math.max(q.n, e.hits || m.hits || 0); if (t.k === 'lose') q.n = q.lost; }
    return q.n > was;
  }
  const done = (q) => (q.t.k === 'lose' ? q.n <= q.t.n : q.n >= q.t.n);
  const stars = (s, q) => (s[0] > s[1] ? [true, s[0] - s[1] >= 3, done(q)] : [false, false, false]);
  const SHORT = { lob: 'Лоби', smash: 'Смеші', slice: 'Слайси', glass: 'Через скло' };
  const brief = (q) => `${q.t.k === 'hit' ? SHORT[q.t.s] : q.t.k === 'win' ? 'Очки: ' + NAME[q.t.s][3] : q.t.k === 'row' ? 'Серія' : q.t.k === 'lose' ? 'Віддано' : 'Розіграш'} ${q.t.k === 'lose' ? q.n : Math.min(q.n, q.t.n)}/${q.t.n}`;
  const award = (d, i, st) => { const was = got(d, i), now = was | st.reduce((a, v, j) => a | (v ? 1 << j : 0), 0); d.stars[i] = now; return { first: !was && !!now, more: bits(now) - bits(was) }; };
  root.Camp = { bits, brief, award, CLUBS, GAMES, lv, fresh, got, total, wins, free, clubOpen, open, next, has, text, task, meter, count, done, stars };
})(typeof window === 'undefined' ? module.exports : window);
