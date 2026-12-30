// Матч 2×2: місця, боти на порожніх, рахунок, реванш. Запуск: node test/duo.js
const { Room } = require('../src/room.js'); const A = require('assert');
const mk = (n, seats, opt = {}) => {
  let t = 1e6; const room = new Room({ now: () => t, send: (c, m) => { if (m.k === 'room') c.r = m; if (m.k === 'match') c.m = m; } }); room.create(true);
  const cl = seats.map((s, i) => ({ t: 'token-' + i + '-xxxxxxxxxx' })); cl.forEach((c, i) => A.equal(room.join(c.t, 'Г' + i, c, 0), null)); seats.forEach((s, i) => s != null && room.on(cl[i].t, { k: 'seat', i: s })); room.on(cl[0].t, { k: 'set', to: 7, gift: 0, n: 8, ...opt });
  const go = () => { let k = 0; while (room.d.phase !== 'final' && k++ < 1e6) { t += 33; if (room.d.phase === 'build') cl.forEach((c) => room.conn.has(c.t) && room.on(c.t, { k: 'ready' })); room.tick(); } }; return { room, cl, go, d: () => room.d, tick: (ms) => (t += ms) };
};
for (const [name, seats, bots] of [['сам із ботами', [0], 3], ['удвох проти ботів', [0, 1], 2], ['один проти одного', [0, 3], 2], ['троє', [0, 2, 3], 1], ['четверо', [3, 0, 1, 2], 0]]) for (const gift of [0, 5, 10, 15]) {
  const g = mk(4, seats, { gift }), a = g.cl[0]; g.room.on(a.t, { k: 'start' }); const d = g.d(); A.equal(d.ps.length, 4); A.equal(d.n, 4); A.equal(d.ps.filter((p) => p.bot).length, bots); A.deepEqual(d.ps.map((p) => p.seat).sort(), [0, 1, 2, 3]); A.equal(d.phase, gift % 15 ? 'build' : 'play');
  g.go(); const s = d.res[0].s; A.equal(Math.max(...s), 7); A(Math.min(...s) < 7); seats.forEach((x, i) => { A.equal(d.res[0].c.flat()[x], i); A.equal(g.cl[i].m.me, x); }); const lv = d.ps.map((p) => p.lv.pow + p.lv.acc + p.lv.spd); A(lv.every((v) => v === 3 + gift), String(lv));
  g.room.on(a.t, { k: 'more' }); A.equal(d.phase, 'play'); A.deepEqual(d.ps.map((p) => p.lv.pow + p.lv.acc + p.lv.spd), lv); g.go(); g.room.on(a.t, { k: 'again' }); A.equal(d.phase, 'lobby'); seats.forEach((x, i) => A.equal(d.ps[i].seat, x)); console.log(`${name}, прокачка ${gift}: гаразд, ${s.join(':')}`);
}
{ const g = mk(4, [0, null]), [a, b] = g.cl, d = g.d(); g.room.on(b.t, { k: 'seat', i: 0 }); A.equal(d.ps[1].seat, -1); g.room.on(b.t, { k: 'set', to: 11 }); A.equal(d.to, 7); g.room.on(b.t, { k: 'seat', i: 9 }); g.room.on(b.t, { k: 'start' }); A.equal(d.phase, 'lobby'); g.room.on(a.t, { k: 'start' }); A.equal(d.ps[1].seat, 1); A.equal(d.phase, 'play');
  g.room.leave(b.t, b, true); const c = { t: 'token-new-xxxxxxxxxxx' }; A.equal(g.room.join(c.t, 'Нова', c, 0), null); A(c.m && c.m.me >= 0); g.go(); A.equal(d.phase, 'final'); console.log('чуже місце, чужі налаштування, вихід і заміна посеред матчу: гаразд'); }
{ const g = mk(4, [0, 1, 2, 3]), x = { t: 'token-five-xxxxxxxxxx' }; A.equal(g.room.join(x.t, 'П', x, 0), 'Усі чотири місця вже зайняті'); g.room.leave(g.cl[2].t, g.cl[2], false); A.equal(g.room.join(x.t, 'П', x, 0), null); g.room.on(x.t, { k: 'seat', i: 2 }); A.deepEqual(g.d().ps.map((p) => p.seat).sort(), [0, 1, 2, 3]); console.log('п’ятий гравець: гаразд'); }
