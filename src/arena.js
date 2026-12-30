// Матч, де людьми можуть бути від 0 до 4 гравців. Рахує сервер. Фізика та боти ті самі, що й у грі проти ботів.
const { Court: C } = require('../public/engine.js');
const { path, plan, side, depth, at, clamp, W, N, L } = C;
const r3 = (v) => Math.round(v * 1000) / 1000;
const LATE = 0.4; // запізнілий удар біля сітки: 0,24 с, як у телефоні, плюс дорога до сервера
const SLACK = 0.2; // поблажка на затримку мережі, метрів

class Arena extends C.Match {
  // each: характеристики чотирьох; human: [bool x4]
  constructor(o) { super({ sum: o.sum, to: o.to, each: o.each, rnd: o.rnd }); this.ps.forEach((p, i) => { p.human = !!(o.human && o.human[i]); p.armed = null; }); this.owner = null; this.ev = []; this.next(); this.ps.forEach((p) => { p.x = p.tx; p.y = p.ty; }); }
  next() { super.next(); if (!this.ps[0] || this.ps[0].armed === undefined) return; this.ps.forEach((p) => (p.armed = null)); this.owner = null; this.ev.push(this.nextEvent()); }
  nextEvent() { return { e: 'next', tx: this.ps.map((p) => [r3(p.tx), r3(p.ty)]), s: this.server.id, r: this.second ? 1 : 0 }; }
  hasHuman(t) { return this.ps.some((p) => p.team === t && p.human); }
  launch(p, from, to, s, net) {
    from = { x: r3(from.x), y: r3(from.y), z: r3(from.z) }; to = { x: r3(to.x), y: r3(to.y) }; const T = r3(s.T); // клієнт відтворює політ із цих самих чисел
    const w = s.w && { x: r3(s.w.x), z: r3(s.w.z), t: r3(s.w.t) }; const j = { a: r3(this.rnd() * 2 - 1), b: r3(this.rnd() * 2 - 1) }; this.setPath(from, to, T, net, w, j, s.type); this.t = 0; this.type = s.type; this.last = p; this.heavy = p.hv || 0; this.phase = 'fly'; this.hits++; this.aimed = null; this.long = Math.max(this.long, this.hits); this.ps.forEach((q) => { q.armed = null; q.lastD = 9; });
    const mine = this.team(p.team), up = s.type === 'lob' || s.type === 'serve' || depth(p) < 5.6, sh = clamp(to.x * 0.3, -1.2, 1.2), d = up ? 3 : 7;
    if (!this.hasHuman(p.team)) mine.sort((a, b) => a.x - b.x);
    mine.forEach((m, i) => { if (m.human) return; m.tx = (i ? 2.4 : -2.4) + sh; m.ty = side(p.team, d); });
    this.owner = null; this.guide = null; this.replan(0);
    this.hit = { e: 'hit', i: p.id, type: s.type, f: [from.x, from.y, from.z], to: [to.x, to.y], T, n: net ? 1 : 0, w: w ? [w.x, w.z, w.t] : 0, j: this.tr.mesh ? [j.a, j.b] : 0, at: this.nowMs || 0, o: this.owner ? this.owner.id : -1, g: this.guide, d: !this.tr.fault && !this.plan && !(this.owner && this.owner.human) ? 1 : 0, h: this.hits };
    this.ev.push(this.hit);
  }
  replan(t0) {
    this.guide = null;
    const t = 1 - this.last.team, tr = this.tr; if (tr.fault) { this.plan = null; return; }
    if (!this.hasHuman(t)) { super.replan(t0); this.owner = this.plan && this.plan.p; return; }
    const ps = this.team(t), X = at(tr, Math.min(tr.end, tr.land.t + 0.3)).x, pl = ps.map((p) => plan(tr, [p], t0)); this.plan = null;
    let k = X < 0 ? 0 : 1; if (Math.abs(X) < 0.6) { const bot = ps.findIndex((p) => !p.human); if (bot >= 0) k = bot; } // нічийний м'яч по центру бере бот
    if (!pl[k] && pl[1 - k]) k = 1 - k;
    const p = ps[k], mate = ps[1 - k], g = (pl[k] || { pos: at(tr, tr.end * 0.85) }).pos; this.owner = p;
    if (p.human) { this.guide = [r3(g.x), r3(g.y), r3(g.t || tr.end * 0.85)]; if (!mate.human) { mate.tx = k ? -1.7 : 1.7; mate.ty = side(t, clamp(Math.abs(g.y - N), 3, 7.5)); } }
    else { this.plan = pl[k]; p.flip = g.x < -3.4; p.tx = clamp(g.x + (p.flip ? 0.75 : -0.75), -W + 0.3, W - 0.3); p.ty = g.y + 0.12; if (!mate.human) { mate.tx = k ? -1.7 : 1.7; mate.ty = side(t, clamp(Math.abs(g.y - N), 3, 7.5)); } }
  }
  near(p) { if (this.phase !== 'fly' || this.last.team === p.team || this.tr.fault) return null; const q = at(this.tr, this.t), d = Math.hypot(q.x - p.x, q.y - p.y); return (q.y - N) * (p.team ? -1 : 1) > 0.2 && q.z < 2.75 && d <= p.reach + SLACK + (p.armed && p.armed.back && depth(p) > 7 ? 0.6 : 0) ? { d, q } : null; }
  catchFor(p) {
    let n = this.near(p); const s = p.spot; if (!n && s && s.tr === this.tr && this.t - s.t <= LATE && depth(p) < C.NEAR && !p.armed.back) n = s.b; if (!n) return false; if (n.d > 0.65 && n.d < p.lastD - 0.001) { p.lastD = n.d; return false; }
    const to = p.armed; p.flip = n.q.x < p.x - 0.2; this.plan = { p, t: this.t, slack: 1, pos: { x: n.q.x, y: n.q.y, z: Math.max(0.15, n.q.z), t: this.t }, q: 1 }; this.aimed = to; this.strike(); return true;
  }
  arm(i, x, y, lob) { const p = this.ps[i]; if (!p.human || this.phase !== 'fly' || this.last.team === p.team || !isFinite(x) || !isFinite(y)) return; const d = clamp((N - y) * (p.team ? -1 : 1), 0.8, 12.5); p.armed = { x: clamp(x, -8, 8), y: side(1 - p.team, d), lob: lob === 1, flat: lob === 2, back: lob === 3 }; }
  // телефон сам рухає свого гравця, сервер лише не дає бігати швидше, ніж можна
  move(i, x, y, dt) { const p = this.ps[i]; if (!p.human || !isFinite(x) || !isFinite(y)) return; x = clamp(x, -4.8, 4.8); y = p.team ? clamp(y, 0.4, 9.3) : clamp(y, 10.7, 19.6); if (this.held(p) && depth(p) >= 7) y = side(p.team, Math.max(7, Math.abs(y - N))); const d = Math.hypot(x - p.x, y - p.y), top = Math.max(5.6, p.speed * 1.25) * Math.min(dt, 1) + 0.35, k = d > top ? top / d : 1; p.x += (x - p.x) * k; p.y += (y - p.y) * k; }
  setHuman(i, on, stats) { const p = this.ps[i]; if (p.human === on) return; p.human = on; p.armed = null; Object.assign(p, stats); p.tx = p.x; p.ty = p.y; if (this.phase === 'fly' && this.last.team !== p.team) this.replan(Math.max(this.t, 0.01)); }
  step(dt) {
    this.clock += dt; const fly = this.phase === 'fly';
    for (const p of this.ps) { if (p.human) continue; if (fly && this.t < p.react && p.team !== this.last.team) continue; const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), v = Math.min(d, (fly ? p.speed : 5.5) * dt); if (d > 0.001) { p.x += dx / d * v; p.y += dy / d * v; } }
    if (this.phase === 'ready') return this.ready(dt);
    if (this.phase === 'dead') { if ((this.wait -= dt) <= 0) { if (this.sum ? this.score[0] + this.score[1] >= this.sum : Math.max(...this.score) >= this.to) this.phase = 'over'; else this.next(); } return; }
    if (!fly) return;
    this.t += dt; const end = this.ended(); if (end) { this.ev.push({ ...end, i: this.last.id, sc: [...this.score] }); return; } if (this.meshed()) { this.hit.o = this.owner ? this.owner.id : -1; this.hit.g = this.guide; this.ev.push({ e: 'mesh', o: this.hit.o, g: this.guide }); }
    for (const p of this.ps) if (p.human) { const n = this.near(p), s = p.spot; if (n) p.spot = { tr: this.tr, t: this.t, b: s && s.tr === this.tr && s.b.d < n.d ? s.b : n }; }
    for (const p of this.ps) if (p.human && p.armed && this.catchFor(p)) return;
    if (this.plan && this.t >= this.plan.t) return this.strike();
  }
}
module.exports = { Arena };
