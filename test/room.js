// Повний турнір із живими гравцями й ботами на прискореному годиннику. Запуск: node test/room.js
const { Room } = require('../src/room.js'); const { Court: C } = require('../public/engine.js');
function run(n, people, drop, gift = 4, gain = 1) {
  let t = 1e6; const box = new Map(), last = {}, count = {}; const room = new Room({ now: () => t, send: (c, m) => { count[m.k] = (count[m.k] || 0) + 1; c.on(m); } }); room.create();
  const cl = [...Array(people)].map((_, i) => ({ token: 'token-' + i + '-xxxxxxxxxx', on(m) { if (m.k === 'room') this.room = m; if (m.k === 'match') { this.m = m; this.pos = [...m.pos[m.me]]; this.go(m.ev); } if (m.k === 's') { (m.ev || []).forEach((e) => this.go(e)); } }, go(e) { if (!e) return; if (e.e === 'next') this.tg = e.tx[this.m.me]; if (e.e === 'hit') { this.armed = 0; if (e.o === this.m.me && e.g) { this.tg = e.g; this.hot = t + 300; hits.mine++; } else this.hot = 0; if (e.i === this.m.me) hits.made++; } } }));
  const hits = { mine: 0, made: 0 }; cl.forEach((c, i) => { const e = room.join(c.token, 'Г' + i, c, i % 2); if (e) throw e; });
  room.on(cl[0].token, { k: 'set', n, pts: 8, skill: 1, gift, gain, skill: 5 }); room.on(cl[0].token, { k: 'start' }); let steps = 0, off = false;
  while (room.d.phase !== 'final' && steps++ < 4e6) {
    t += 33;
    if (room.d.phase === 'build') cl.forEach((c, i) => { const r = c.room; if (!room.conn.has(c.token) || r.ps[r.me].ready) return; const lv = { ...r.floor }; for (let k = 0; k < r.free; k++) { const q = ['pow', 'acc', 'rch', 'spd'][(k + i) % 4]; lv[q]++; } room.on(c.token, { k: 'lv', lv: { ...lv, pow: lv.pow + 9 } }); room.on(c.token, { k: 'lv', lv }); room.on(c.token, { k: 'ready' }); });
    if (room.d.phase === 'play') cl.forEach((c) => { if (!c.m || !room.conn.has(c.token) || t < c.hot) return; const [x, y] = c.pos, [tx, ty] = c.tg || c.pos, d = Math.hypot(tx - x, ty - y), v = Math.min(d, 4 * .8 * .033); if (d > .01) { c.pos = [x + (tx - x) / d * v, y + (ty - y) / d * v]; room.on(c.token, { k: 'mv', x: c.pos[0], y: c.pos[1] }); } if (c.hot && !c.armed) { c.armed = 1; room.on(c.token, { k: 'arm', x: Math.random() * 6 - 3, y: c.m.me > 1 ? 15 : 5 }); } });
    if (drop && !off && room.d.round === 1 && room.d.phase === 'play' && room.ms[0].score[0] + room.ms[0].score[1] > 2) { off = true; room.leave(cl[1].token, cl[1], false); } // один зник посеред раунду
    if (off === true && room.d.round === 2) { off = 2; const e = room.join(cl[1].token, 'x', cl[1], 0); if (e) throw e; }
    room.tick();
  }
  const d = room.d, sum = d.ps.reduce((a, p) => a + p.pts, 0), want = d.n === 4 ? 3 * 8 * 2 : 7 * 2 * 8 * 2, lvl = d.ps.map((p) => p.lv.pow + p.lv.acc + p.lv.rch + p.lv.spd);
  const good = d.phase === 'final' && sum === want && lvl.every((v) => v === Math.min(24, 4 + gift + gain * (d.round - 1)));
  console.log(`старт ${gift}, +${gain}: ${n} місць, людей ${people}${drop ? ', один зникав' : ''}: ${good ? 'гаразд' : 'ПОМИЛКА'}; очок ${sum}/${want}, рівні ${lvl}, раунд ~${Math.round((t - 1e6) / d.round / 1000)}с, люди відбили ${hits.made} з ${hits.mine}`); if (!good) process.exitCode = 1;
}
run(4, 1); run(4, 2); run(4, 4); run(4, 2, true); run(8, 3); run(8, 8); run(4, 2, false, 0, 0); run(8, 3, false, 10, 3); run(4, 4, false, 20, 5); run(4, 2, true, 5, 2);
