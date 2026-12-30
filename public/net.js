// Матч із друзями очима телефона: м'яч рахує сервер, свого гравця рухаємо одразу, решту плавно ведемо за сервером.
(function (root) {
  const C = root.Court, PACE = 0.8;
  class NetMatch {
    constructor(d, clock) {
      this.net = true; this.clockMs = clock; this.flip = d.me > 1; this.sum = d.sum; this.ev = []; this.phase = 'ready'; this.t = 0; this.tr = null; this.last = null; this.mine = false; this.guide = null; this.serve = 0; this.hits = 0; this.blend = null; this.freeze = null; this.other = null; this.go = d.go; this.look = d.look;
      const who = []; d.who.forEach((id, i) => (who[this.ix(i)] = id)); this.who = who; this.score = this.sc(d.sc);
      this.ps = [0, 1, 2, 3].map((l) => { const g = this.ix(l), [x, y] = this.xy(d.pos[g]), [speed, reach, acc, pow] = d.st[g]; return { id: l, team: l < 2 ? 0 : 1, x, y, tx: x, ty: y, nx: x, ny: y, v: 0, speed, reach, acc, pow, swing: 0 }; });
      this.pilot = this.ps[this.ix(d.me)]; this.top = this.pilot.speed; this.server = this.ps[0]; this.sentAt = 0; if (d.ev) this.apply(d.ev, true); if (d.over) this.phase = 'over';
    }
    ix(i) { return this.flip ? (i + 2) % 4 : i; }                       // верхня пара бачить корт перевернутим, тож кожен грає знизу
    xy([x, y]) { return this.flip ? [-x, 20 - y] : [x, y]; }
    sc(s) { return this.flip ? [s[1], s[0]] : [...s]; }
    team(t) { return this.ps.filter((p) => p.team === t); }
    apply(e, late) {
      if (e.e === 'next') { this.phase = 'ready'; this.second = !!e.r; this.tr = null; this.mine = false; this.guide = null; this.server = this.ps[this.ix(e.s)]; e.tx.forEach((q, i) => { const p = this.ps[this.ix(i)]; [p.tx, p.ty] = this.xy(q); }); this.sSide = this.server.tx > 0 ? 1 : -1; return; }
      if (e.e === 'hit') {
        const old = this.tr && this.phase === 'fly' ? this.ball() : null, p = this.ps[this.ix(e.i)], [fx, fy] = this.xy(e.f), [tx, ty] = this.xy(e.to);
        this.tr = C.path({ x: fx, y: fy, z: e.f[2] }, { x: tx, y: ty }, e.T, !!e.n, e.w ? { x: this.flip ? -e.w[0] : e.w[0], z: e.w[1], t: e.w[2] } : null, e.j ? { a: this.flip ? -e.j[0] : e.j[0], b: e.j[1] } : null, e.type === 'slice'); this.tr.cut = e.type === 'slice'; this.t0 = e.at; this.type = e.type; this.last = p; this.phase = 'fly'; this.hits = e.h; this.freeze = null; this.t = this.since(); this.blend = null;
        if (old) { const n = this.ball(); this.blend = { x: old.x - n.x, y: old.y - n.y, z: old.z - n.z, a: 1 }; }
        this.own(e);
        if (p === this.pilot || p.team === 0) this.home(e, p); if (!late) this.ev.push({ e: 'hit', p, type: e.type, team: p.team, danger: !!e.d }); return;
      }
      if (e.e === 'mesh') { if (this.phase === 'fly') this.own(e); return; }
      if (e.e === 'fault') { this.phase = 'dead'; this.ev.push({ e: 'fault', why: e.why, p: this.ps[this.ix(e.i)] }); }
      if (e.e === 'point') { this.phase = 'dead'; this.score = this.sc(e.sc); this.ev.push({ e: 'point', w: this.flip ? 1 - e.w : e.w, why: e.why, p: this.ps[this.ix(e.i)] }); }
    }
    own(e) { const o = e.o < 0 ? null : this.ps[this.ix(e.o)]; this.mine = o === this.pilot; this.taker = o; this.guide = this.mine && e.g ? (([x, y]) => ({ x, y, t: e.g[2] }))(this.xy(e.g)) : null; }
    held(p) { return this.phase === 'ready' && !!this.server && (p.team !== this.server.team || p === this.server); }
    home() { this.pilot.tx = this.pilot.x; this.pilot.ty = this.pilot.y; }
    since() { return Math.max(0, (this.clockMs() - this.t0) / 1000 * PACE); }
    snap(s) { s.p.forEach((q, i) => { const p = this.ps[this.ix(i)]; if (p === this.pilot) return; [p.nx, p.ny] = this.xy(q); p.flip = this.flip ? !q[2] : !!q[2]; }); if (s.o) this.other = s.o; for (const e of s.ev || []) this.apply(e); }
    ball() {
      if (!this.tr || this.phase === 'ready') return { x: this.server.x + 0.5, y: this.server.y, z: 1 };
      const q = { ...C.at(this.tr, Math.min(this.t, this.tr.rest || this.tr.end)) }; if (this.blend) for (const k of ['x', 'y', 'z']) q[k] = q[k] + this.blend[k] * this.blend.a; q.z = Math.max(0, q.z); return q;
    }
    reachable() { const p = this.pilot; if (this.phase !== 'fly' || !this.last || !this.last.team || this.tr.fault) return null; const q = C.at(this.tr, this.t), d = Math.hypot(q.x - p.x, q.y - p.y); return q.y > C.N + 0.2 && q.z < 2.7 && d <= p.reach + (p.extra || 0) ? { d, q } : null; }
    late() { return C.late(this); }
    pilotContact() { const r = this.reachable() || this.late(); return r && { p: this.pilot, from: { ...r.q }, q: 1, r: 0.55 * this.pilot.acc }; }
    // удар спрацював у нас раніше, ніж дійшла відповідь: тримаємо м'яч на ракетці мить
    hitNow() { this.pilot.flip = this.ball().x < this.pilot.x - 0.2; const s = this.late(); this.freeze = { t: s ? s.t : this.t, until: performance.now() + 350 }; }
    step(dt) {
      if (this.phase === 'fly') { const t = this.since(); if (this.freeze && performance.now() < this.freeze.until) this.t = this.freeze.t; else { this.freeze = null; this.t = t; C.watch(this); } }
      else if (this.phase === 'dead' && this.tr && this.tr.fault === 'net') this.t = this.since(); // м'яч сповзає під сітку
      if (this.blend && (this.blend.a -= dt * 7) <= 0) this.blend = null;
      for (const p of this.ps) {
        const ox = p.x, oy = p.y;
        if (p === this.pilot) { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), v = Math.min(d, (this.phase === 'ready' ? Math.max(5.5, p.speed) : p.speed) * dt * PACE); if (d > 0.001) { p.x += dx / d * v; p.y += dy / d * v; } }
        else { const f = 1 - Math.exp(-dt * 13); p.x += (p.nx - p.x) * f; p.y += (p.ny - p.y) * f; }
        const sp = Math.hypot(p.x - ox, p.y - oy) / Math.max(dt, 0.004); p.v = (p.v || 0) * 0.7 + (sp > 0.25 ? sp : 0) * 0.3;
      }
    }
    out(x, y) { return this.flip ? { x: -x, y: 20 - y } : { x, y }; }
  }
  // з'єднання з лобі: само перепідключається й тримає спільний годинник
  class Link {
    constructor(code, o) { this.code = code; this.o = o; this.off = 0; this.pings = []; this.tries = 0; this.dead = false; this.fresh = !!o.fresh; this.open(); }
    open() {
      const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?room=${this.code}${this.fresh ? '&new=1' + (this.o.duo ? '&duo=1' : '') : ''}`));
      ws.onopen = () => { this.send({ k: 'join', ...this.o.hello() }); for (const d of [0, 250, 600, 1200]) setTimeout(() => this.ping(), d); };
      ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } this.heard = Date.now(); if (m.k === 'pong') return this.pong(m); if (m.k === 'no' || m.k === 'bye') { this.dead = true; return this.o.fail(m.t); } this.tries = 0; this.fresh = false; this.o.on(m); };
      ws.onclose = () => { if (this.dead || ws !== this.ws) return; this.o.lost(); this.timer = setTimeout(() => this.open(), Math.min(4000, 400 * 2 ** this.tries++)); };
      clearInterval(this.beat); this.beat = setInterval(() => { this.ping(); if (Date.now() - (this.heard || Date.now()) > 7000) { this.heard = Date.now(); const w = this.ws; this.ws = null; try { w.close(); } catch {} if (!this.dead) { this.o.lost(); this.open(); } } }, 2000);
    }
    ping() { this.send({ k: 'ping', t: Date.now() }); }
    pong(m) { const now = Date.now(), rtt = now - m.t; this.rtt = rtt; this.pings.push([rtt, m.s + rtt / 2 - now]); if (this.pings.length > 10) this.pings.shift(); this.off = this.pings.reduce((a, b) => (b[0] < a[0] ? b : a))[1]; }
    now() { return Date.now() + this.off; }
    send(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
    close(quit) { this.dead = true; clearInterval(this.beat); clearTimeout(this.timer); if (quit) this.send({ k: 'quit' }); const w = this.ws; setTimeout(() => { try { w.close(); } catch {} }, 150); }
  }
  root.NetMatch = NetMatch; root.Link = Link;
})(window);
