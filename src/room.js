// Одне лобі: хто сидить, прокачка, раунди, матчі. Без мережі й Cloudflare, тому його можна тестувати звичайним Node.
const { Cup: U } = require('../public/cup.js');
const { Arena } = require('./arena.js'), { Courts } = require('../public/court.js');
const BOTS = ['Оля', 'Макс', 'Ігор', 'Катя', 'Діма', 'Лєна', 'Юра', 'Соня', 'Роман'];
const PACE = 0.8, BUILD = 60000, INTRO = 2500, r2 = (v) => Math.round(v * 100) / 100;
const EMO = ['vamos', 'heart', 'clap', 'net', 'slam', 'hips'];
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const clean = (s) => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f<>{}&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10) || 'Гравець';
const cleanTitle = (s) => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f<>{}&"`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);

class Room {
  constructor({ send, save, now, rnd }) { this.send = send; this.save = save || (() => {}); this.now = now || Date.now; this.rnd = rnd || Math.random; this.conn = new Map(); this.ms = []; this.d = null; this.seen = 0; }
  // duo: матч 2×2 до d.to очок, кожен сам обирає місце. Місця: 0, 1 ближня пара (зліва, справа), 2, 3 дальня; порожні займають боти
  create(duo) { this.d = { n: 4, pts: 8, skill: 1, gift: U.START, gain: 1, court: '', title: '', phase: 'lobby', round: 0, ps: [], res: null, until: 0 }; if (duo) Object.assign(this.d, { duo: true, to: 7, gift: 5 }); this.touch(); this.save(this.d); }
  restore(d) { this.d = d; d.gift ??= U.START; d.gain ??= 1; for (const p of d.ps) for (const l of [p.lv, p.floor]) if (l) l.rch ??= l.spd; // лобі зі старої версії
    if (d.phase === 'play') this.begin(); } // після перезапуску сервера раунд починається заново
  touch() { this.seen = this.now(); }
  live() { return this.conn.size > 0; }
  online(p) { return !p.bot && this.conn.has(p.token); }
  host() { const p = this.d.ps.find((q) => this.online(q)); return p ? p.id : -1; }

  join(token, name, c, side, rt, rk) {
    const d = this.d; let p = d.ps.find((q) => q.token === token); name = clean(name);
    if (!p) {
      if (d.phase === 'final' && !d.duo) return 'Турнір уже закінчився. Створіть нове лобі.';
      if (d.phase === 'lobby') { if (d.duo && d.ps.length >= 4) { d.ps = d.ps.filter((q) => this.online(q)); d.ps.forEach((q, i) => (q.id = i)); } if (d.ps.length >= (d.duo ? 4 : 8)) return d.duo ? 'Усі чотири місця вже зайняті' : 'У лобі вже немає місць'; p = { seat: d.duo && !d.ps.length ? (side ? 1 : 0) : -1, id: d.ps.length, pts: 0, wins: 0, lv: U.base(), like: 'spd', free: 0, ready: false }; d.ps.push(p); if (d.ps.length > d.n) d.n = 8; }
      else { p = d.ps.find((q) => q.bot); if (!p) return 'Усі місця зайняті живими гравцями'; p.ready = d.phase !== 'build'; } // турнір іде: новий гравець сідає замість бота
      p.token = token; p.bot = false; p.name = this.unique(name, p);
    } else if (d.phase === 'lobby') p.name = this.unique(name, p);
    p.side = side ? 1 : 0; this.rate(p, rt, rk); const old = this.conn.get(token); if (old && old !== c) this.send(old, { k: 'bye', t: 'Гру відкрито на іншому пристрої чи вкладці' });
    this.conn.set(token, c); this.touch(); this.seatHuman(p, true); this.state(); this.sendMatch(p); this.save(d); return null;
  }
  rate(p, rt, rk) { p.rt = int(rt, 0, 5000) ? rt : 300; p.rk = int(rk, 0, 6) ? rk : 0; } // рейтинг рахує телефон, сервер лише показує його іншим
  unique(name, me) { let n = name, i = 2; while (this.d.ps.some((q) => q !== me && q.name === n)) n = name.slice(0, 8) + ' ' + i++; return n; }
  leave(token, c, quit) {
    if (this.conn.get(token) !== c) return; this.conn.delete(token); const d = this.d, p = d.ps.find((q) => q.token === token); if (!p) return;
    if (d.phase === 'lobby' && quit) { d.ps = d.ps.filter((q) => q !== p); d.ps.forEach((q, i) => (q.id = i)); } else { this.seatHuman(p, false); if (quit && d.phase !== 'lobby') { p.bot = true; p.token = null; } }
    this.state(); this.save(d);
  }
  // гравець зник: за нього грає бот, повернувся: знову він сам
  seatHuman(p, on) { for (const m of this.ms) { const i = m.who.indexOf(p.id); if (i >= 0) m.setHuman(i, on, this.stats(p, on)); } }
  stats(p, human) { return human ? U.human(p.lv) : U.bot(p.lv, this.d.skill); }

  on(token, m) {
    const d = this.d, p = d.ps.find((q) => q.token === token); if (!p) return; const boss = p.id === this.host();
    if (m.k === 'mv' || m.k === 'arm' || m.k === 'srv') { const g = this.ms.find((x) => x.who.includes(p.id)); if (!g || d.phase !== 'play') return; const i = g.who.indexOf(p.id); if (m.k === 'srv') { if (g.server === g.ps[i]) g.serveTo(+m.x, +m.y, !!m.g); } else if (m.k === 'arm') g.arm(i, +m.x, +m.y, m.l); else { const t = this.now(); g.move(i, +m.x, +m.y, (t - (p.mt || t - 70)) / 1000); p.mt = t; } return; }
    if (m.k === 'emo') { // емоція після очка: одна за розіграш, кидок ракетки раз на три очки
      const g = this.ms.find((x) => x.who.includes(p.id)); if (!g || d.phase !== 'play' || !EMO.includes(m.e) || (g.phase !== 'dead' && g.phase !== 'ready')) return; const n = g.score[0] + g.score[1]; g.em ??= {}; const e = (g.em[p.id] ??= { last: 0, net: -9 }); if (!n || e.last === n || (m.e === 'net' && n - e.net < 3)) return;
      e.last = n; if (m.e === 'net') e.net = n; if (g.held(g.ps[g.who.indexOf(p.id)]) || g.phase === 'dead') g.wait = Math.max(g.wait, 1.3); for (const i of g.who) { const q = d.ps[i]; if (q !== p && this.online(q)) this.send(this.conn.get(q.token), { k: 'emo', i: g.who.indexOf(p.id), e: m.e }); } return;
    }
    this.touch();
    if (m.k === 'set' && boss && d.phase === 'lobby') { if (d.duo && [5, 7, 11].includes(m.to)) d.to = m.to; if (!d.duo && [4, 8].includes(m.n) && m.n >= d.ps.length) d.n = m.n; if ([8, 12, 16].includes(m.pts)) d.pts = m.pts; if (int(m.skill, 0, U.SKILL.length - 1)) d.skill = m.skill; if (int(m.gift, 0, U.GIFT)) d.gift = m.gift; if (int(m.gain, 0, U.GAIN)) d.gain = m.gain; if (m.court === '' || Courts.valid(m.court)) d.court = m.court; if (typeof m.title === 'string') d.title = cleanTitle(m.title); }
    else if (m.k === 'seat' && d.duo && d.phase === 'lobby') { if (![0, 1, 2, 3].includes(m.i)) return; const o = d.ps.find((q) => q.seat === m.i); if (!o || !this.online(o)) { if (o) o.seat = -1; p.seat = m.i; } }
    else if (m.k === 'rt') this.rate(p, m.rt, m.rk);
    else if (m.k === 'more' && d.duo && boss && d.phase === 'final') { d.round = 0; d.res = null; this.begin(); } // реванш: ті самі місця й прокачка
    else if (m.k === 'start' && boss && d.phase === 'lobby') this.start();
    else if (m.k === 'lv' && d.phase === 'build' && !p.ready && p.gift && m.lv) { // перевіряємо, що очок рівно стільки, скільки дали
      const lv = {}; let used = 0; for (const k of U.KEYS) { const v = Math.floor(+m.lv[k]); if (!(v >= p.floor[k] && v <= U.MAX)) return; lv[k] = v; used += v - p.floor[k]; } if (used > p.gift) return; p.lv = lv; p.free = p.gift - used;
    } else if (m.k === 'ready' && d.phase === 'build') p.ready = true;
    else if (m.k === 'again' && boss && d.phase === 'final') { d.ps = d.ps.filter((q) => this.online(q)); d.ps.forEach((q, i) => Object.assign(q, { id: i, pts: 0, wins: 0, lv: U.base(), free: 0, ready: false })); Object.assign(d, { phase: 'lobby', round: 0, res: null }); }
    else return;
    if (d.phase === 'build') this.tryBegin(); this.state(); this.save(d);
  }
  start() {
    const d = this.d; d.ps = d.ps.filter((q) => this.online(q)); d.ps.forEach((q, i) => (q.id = i)); if (d.ps.length > d.n) d.n = 8;
    const free = BOTS.filter((b) => !d.ps.some((p) => p.name === b)); while (d.ps.length < d.n) d.ps.push({ id: d.ps.length, name: free.shift(), bot: true, token: null, pts: 0, wins: 0, side: 1, like: U.KEYS[Math.floor(this.rnd() * U.KEYS.length)] });
    d.ps.forEach((p) => Object.assign(p, { pts: 0, wins: 0, lv: U.base() })); d.round = 0; d.res = null; if (d.duo) this.fill(); this.build(d.gift); if (d.duo && d.ps.every((p) => !p.free)) this.begin(); // розкидати нічого: одразу на корт
  }
  fill() { const d = this.d, free = [0, 1, 2, 3].filter((i) => !d.ps.some((p) => p.seat === i)); for (const p of d.ps) if (!(p.seat >= 0)) p.seat = free.shift(); } // хто не встиг обрати, сідає на вільне, далі боти
  build(gift) {
    const d = this.d; d.phase = 'build'; d.until = this.now() + BUILD;
    d.ps.forEach((p) => { p.floor = { ...p.lv }; p.gift = p.free = U.give(p.lv, gift); p.ready = false; if (p.bot) { U.botSpend(p, p.gift, this.rnd); p.free = 0; p.ready = true; } });
  }
  tryBegin() { const d = this.d, late = this.now() > d.until; if (!late && !d.ps.every((p) => p.ready || !this.online(p))) return false; d.ps.forEach((p) => { if (p.free) { U.botSpend(p, p.free, this.rnd); p.free = 0; } }); this.begin(); return true; }
  begin() {
    const d = this.d; d.phase = 'play'; d.look = Courts.pick(d.court, this.rnd, d.look); this.at = this.now() + INTRO; this.last = 0;
    const at = (i) => d.ps.find((p) => p.seat === i).id;
    this.ms = (d.duo ? [[[at(0), at(1)], [at(2), at(3)]]] : U.schedule(d.n, d.round)).map((c) => {
      const who = d.duo ? c.flat() : c.flatMap((t, k) => { let [a, b] = t; const right = (id) => (k ? !d.ps[id].side : !!d.ps[id].side); if (d.ps[a].bot ? !right(b) : right(a)) [a, b] = [b, a]; return [a, b]; }); // бік, який обрав гравець; для верхньої пари він дзеркальний
      const m = new Arena({ sum: d.duo ? 0 : d.pts, to: d.to, rnd: this.rnd, human: who.map((i) => this.online(d.ps[i])), each: who.map((i) => this.stats(d.ps[i], this.online(d.ps[i]))) }); m.who = who; m.c = [who.slice(0, 2), who.slice(2)]; m.ev = []; return m;
    });
    this.state(); d.ps.forEach((p) => this.sendMatch(p));
  }
  sendMatch(p) {
    if (this.d.phase !== 'play' || !this.online(p)) return; const j = this.ms.findIndex((x) => x.who.includes(p.id)), m = this.ms[j]; if (!m) return;
    this.send(this.conn.get(p.token), { k: 'match', court: j, who: m.who, me: m.who.indexOf(p.id), st: m.who.map((i) => { const s = this.stats(this.d.ps[i], true); return [s.speed, s.reach, s.acc, s.pow]; }), sum: this.d.pts, look: this.d.look, pos: m.ps.map((q) => [r2(q.x), r2(q.y)]), sc: m.score, ph: m.phase, ev: m.phase === 'fly' || m.phase === 'dead' ? m.hit : m.phase === 'ready' ? m.nextEvent() : null, go: this.at, over: m.phase === 'over' });
  }
  tick() {
    const d = this.d, t = this.now(); if (!d) return;
    if (d.phase === 'build') { if (t > d.until && this.tryBegin()) this.save(d); return; }
    if (d.phase !== 'play' || t < this.at) return;
    let ms = Math.min(250, t - (this.last || t)); this.last = t; const T = 1000 / 60; this.acc = (this.acc || 0) + ms;
    while (this.acc >= T) { this.acc -= T; for (const m of this.ms) if (m.phase !== 'over') { m.nowMs = t - this.acc; m.step(PACE / 60); } }
    this.n = (this.n || 0) + 1; const snap = this.n % 2 === 0;
    this.ms.forEach((m, j) => {
      const ev = m.ev.splice(0).filter((e) => e.e !== 'used' && e.e !== 'over'), o = this.ms[1 - j]; if (!snap && !ev.length) return; const out = { k: 's', p: m.ps.map((q) => [r2(q.x), r2(q.y), q.flip ? 1 : 0]) }; if (ev.length) out.ev = ev; if (o) out.o = o.score; if (m.phase === 'over') out.over = 1;
      for (const i of m.who) { const p = d.ps[i]; if (this.online(p)) this.send(this.conn.get(p.token), out); }
    });
    if (this.ms.every((m) => m.phase === 'over')) this.finish();
  }
  finish() {
    const d = this.d; d.res = this.ms.map((m) => ({ c: m.c, s: [...m.score] })); for (const r of d.res) U.settle(d.ps, r.c, r.s); this.ms = []; d.round++; d.done = (d.done || 0) + 1;
    if (d.duo || d.round >= U.rounds(d.n)) d.phase = 'final'; else this.build(d.gain); this.touch(); this.state(); this.save(d);
  }
  state() {
    const d = this.d; if (!d) return; const host = this.host(), left = Math.max(0, d.until - this.now());
    const ps = d.ps.map((p) => ({ id: p.id, name: p.name, bot: !!p.bot, on: this.online(p), pts: p.pts, wins: p.wins, ready: p.ready, lv: p.lv, seat: p.seat ?? -1, rt: p.bot ? U.SKILL[d.skill].elo : p.rt ?? 300, rk: p.bot ? d.skill + 1 : p.rk || 0 }));
    for (const p of d.ps) if (this.online(p)) this.send(this.conn.get(p.token), { k: 'room', done: d.done || 0, duo: d.duo ? 1 : 0, to: d.to, n: d.n, pts: d.pts, skill: d.skill, gift: d.gift, gain: d.gain, court: d.court || '', title: d.title || '', phase: d.phase, round: d.round, res: d.res, left, host, me: p.id, free: p.free || 0, floor: p.floor || p.lv, ps });
  }
}
module.exports = { Room, clean };
