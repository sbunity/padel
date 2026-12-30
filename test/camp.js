// Кампанія: дані без помилок, складність росте плавно. Повна таблиця: node test/camp.js 200
const { Camp: K } = require('../public/camp.js'), { Cup: U } = require('../public/cup.js'), { Court: C } = require('../public/engine.js'), { Courts } = require('../public/court.js'); let bad = 0; const N = +process.argv[2] || 0, err = (...a) => { bad++; console.log('ПОМИЛКА', ...a); };
for (const c of K.CLUBS) if (!Courts.valid(c.court)) err('корт', c.name);
for (const g of K.GAMES) { const s = new Set([...g.a, g.b, 0]); if (s.size !== 4 || [...s].some((i) => i > 7)) err('персонажі', g.t); if (/undefined/.test(K.text(g.task))) err('текст', g.t); }
const d = K.fresh(); for (const g of K.GAMES) { if (K.next(d) !== g.i || !K.open(d, g.i)) err('порядок', g.i, K.next(d)); if (K.free(d) !== Math.max(0, g.i ? 1 : 0)) err('очки', g.i, K.free(d)); if (K.free(d)) d.lv[['spd', 'acc', 'pow'][g.i % 3]]++; d.stars[g.i] = 3; } if (K.next(d) !== null || K.free(d) !== 1) err('кінець');
const poor = K.fresh(); for (let i = 0; i < 5; i++) poor.stars[i] = 1; if (K.clubOpen(poor, 1)) err('ворота');
// «людина»: середній гравець, що іноді запізнюється
function play(g, lv) {
  const me = 1, st = [K.lv(g.m), null, K.lv(g.l), K.lv(g.l)], m = new C.Match({ to: g.to, tie: !!g.boss, each: st.map((l, i) => (l ? U.foe(l, i ? g.q : g.q + 0.05, i ? g.trick : null) : {})), pilot: me, pilotStats: U.human(lv) }), p = m.pilot, q = K.meter(g.task); let k = 0;
  while (m.phase !== 'over' && k++ < 4e5) { if (m.phase === 'ready') { if (m.server === p) m.serveTo(-m.sSide * (1 + Math.random() * 3), 5, true); p.tx = m.held(p) ? p.tx : 2.4; p.ty = m.held(p) ? Math.max(17.4, p.ty) : 13; }
    else if (m.phase === 'fly') { if (m.last.team && m.mine && m.guide) { if (m.t > .35) { p.tx = m.guide.x - .5; p.ty = Math.max(10.6, m.guide.y); } const r = m.reachable(); if (r && m.t >= (m.guide.t || 0) - .05 && Math.random() < .5) { const f = m.team(1), s = f.reduce((a, z) => a + z.x, 0) > 0 ? -1 : 1, x = (Math.random() < .65 ? s : -s) * (1.5 + Math.random() * 2.4), u = Math.random(); m.pilotHit(p.y > 17.05 ? (u < .5 ? { x, y: 4, back: true } : { x, y: 1.6, lob: true }) : g.i > 4 && u < .25 ? { x, y: 6, back: true } : u < .45 ? { x, y: 1.8, lob: true } : { x, y: 10 - (3 + Math.random() * 4.5), flat: true }); } } else { p.tx = 2.4; p.ty = m.last.team ? p.ty : 13.2; } }
    m.step(1 / 60); for (const e of m.ev.splice(0)) K.count(q, e, p, m); }
  return { s: m.score, st: K.stars(m.score, q), t: m.clock / .8 };
}
const L = { pow: 1, acc: 1, spd: 1 }; for (const g of K.GAMES) { const n = N || 6; let w = 0, t = 0, st = [0, 0, 0]; for (let i = 0; i < n; i++) { const r = play(g, L); if (Math.max(...r.s) < g.to) err('не скінчився', g.t); w += r.s[0] > r.s[1]; t += r.t; r.st.forEach((v, j) => (st[j] += v)); } if (N) console.log(`${g.i + 1}. ${g.t}: перемог ${Math.round(100 * w / n)}%, зірки ${st.map((v) => Math.round(100 * v / n) + '%').join(' ')}, ${(t / n / 60).toFixed(1)} хв, я ${Object.values(L).join('-')}`); L[['spd', 'acc', 'pow'][g.i % 3]]++; }
console.log('кампанія:', bad ? 'ПОМИЛКА ' + bad : 'гаразд', K.GAMES.length, 'матчів'); if (bad) process.exitCode = 1;
