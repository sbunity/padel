// Фізика паделу в метрах: x -5..5, y 0 (далеке скло) .. 20 (ближнє), сітка y=10. Без графіки.
(function (root) {
  const W = 5, L = 20, N = 10, g = 9.8, DT = 0.03, NETH = 0.95;
  const LOB = 1.95, GLASS_T = 1.9, BACK = 7, /* задня лінія, метрів від сітки */ SLICE = 4; /* куди падає слайс, метрів за сіткою */ // секунд у польоті: лоб злітає метрів на п'ять
  const MESH = 6, KICK = 1.5; // бокове скло займає 4 м від задньої стіни, решта сітка; KICK: поштовх, м/с
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const near = (t) => t === 0;                       // команда 0 внизу
  const depth = (p) => Math.abs(p.y - N);            // відстань до сітки
  const side = (t, d) => (near(t) ? N + d : N - d);  // y для команди t на відстані d від сітки

  // Політ від from до точки приземлення за T секунд, далі відскоки до другого торкання підлоги
  // w: спершу м'яч іде у своє скло (точка x, z за t секунд), а від нього вже через сітку
  // j: випадковий поштовх від бокової сітки, a вздовж корту, b сила відскоку (обидва -1..1)
  // cut: зрізаний м'яч. Після відскоку стелиться: низько, але швидко їде вперед
  function path(from, to, T, net, w, j, cut) {
    if (w) {
      const wy = from.y > N ? L - 0.1 : 0.1, n = Math.max(1, Math.round(w.t / DT)), a = []; for (let i = 0; i < n; i++) { const u = i / n; a.push({ t: i * DT, x: from.x + (w.x - from.x) * u, y: from.y + (wy - from.y) * u, z: from.z + (w.z - from.z) * u, b: 0 }); }
      const r = path({ x: w.x, y: wy, z: w.z }, to, T, false, null, j), k = n * DT; return { ...r, wall: k, mesh: r.mesh && r.mesh + k, pts: a.concat(r.pts.map((q) => ({ ...q, t: q.t + k }))), end: r.end + k, land: r.land && { ...r.land, t: r.land.t + k }, glass: r.glass && r.glass + k };
    }
    if (net) return netted(from, to, T);
    const pts = []; let x = from.x, y = from.y, z = from.z, vx = (to.x - x) / T, vy = (to.y - y) / T, vz = (g * T * T / 2 - z) / T, t = 0, b = 0, land = null, glass = null, mesh = 0;
    for (; t < 6; t += DT) {
      pts.push({ t, x, y, z, b });
      const py = y;
      x += vx * DT; y += vy * DT; z += vz * DT - g * DT * DT / 2; vz -= g * DT;
      if (!b && (y < 0 || y > L) && z > 0) { pts.push({ t: t + DT, x, y: clamp(y, 0, L), z, b }); return { pts, end: t + DT, fault: 'glass' }; }
      if (!b && Math.abs(x) > W && z > 0) { const far = Math.abs(y - N) > MESH; pts.push({ t: t + DT, x: clamp(x, -W, W), y, z, b }); return { pts, end: t + DT, fault: z > 4 ? 'out' : far && z < 3 ? 'glass' : 'side' }; } // одразу в бокове скло чи бокову сітку
      if (z <= 0) {
        b++; z = 0; if (b === 1) { land = { x, y, t }; if (Math.abs(x) > W || y < 0 || y > L) return { pts, land, end: t, fault: 'out' }; }
        if (b === 2) { pts.push({ t: t + DT, x, y, z: 0, b }); return { pts, land, glass, mesh, end: t + DT }; }
        vz = Math.abs(vz) * (cut ? 0.32 : 0.72); vx *= cut ? 0.8 : 0.72; vy *= cut ? 0.8 : 0.72;
      }
      if (b && (y < 0.1 || y > L - 0.1)) { y = clamp(y, 0.1, L - 0.1); vy *= -0.62; glass = glass || t; }
      if (b && Math.abs(x) > W - 0.1) { x = clamp(x, -W + 0.1, W - 0.1); glass = glass || t;
        if (Math.abs(y - N) > MESH) vx *= -0.62; // скло: кут прильоту = кут відльоту
        else { vx *= -0.55; if (j) { vx *= 1 + j.b * 0.3; vy += j.a * KICK; vz += j.b * 0.5; } mesh = mesh || t + DT; } } // металева сітка нерівна: м'яч відлітає трохи не туди
    }
    return { pts, land, glass, mesh, end: t };
  }
  // удар у сітку: низька дуга, що справді влучає в сітку, а потім м'яч падає під неї. end: дотик, rest: м'яч ліг
  function netted(from, to, T) {
    const D = Math.max(.05, Math.abs(N - from.y) - .08), sg = Math.sign(N - from.y) || 1, tn = Math.max(.06, Math.min(T * D / Math.max(.1, Math.abs(to.y - from.y)), D / 14 + .08)), u = D / Math.max(D, Math.abs(to.y - from.y)), xn = from.x + (to.x - from.x) * u, zn = .5 + .3 * Math.abs(Math.sin(to.x * 3 + to.y)), v = (zn - from.z + g * tn * tn / 2) / tn, pts = [];
    for (let t = 0; t < tn; t += DT) { const k = t / tn; pts.push({ t, x: from.x + (xn - from.x) * k, y: from.y + sg * D * k, z: Math.max(.05, from.z + v * t - g * t * t / 2), b: 0 }); }
    const end = pts.length * DT; let t = end, x = xn, y = N - sg * .08, z = zn, vz = 0; for (let n = 0; n < 3 && t < end + 1.2; t += DT) { pts.push({ t, x, y, z, b: 0 }); y -= sg * .7 * DT; vz -= g * DT; z += vz * DT; if (z <= .05) { z = .05; vz = -vz * .45; n++; } }
    return { pts, end, rest: pts[pts.length - 1].t, fault: 'net' };
  }
  // чи зачепить така подача бокову сітку після відскоку (якщо летить точно в ціль)
  const risky = (f, to) => { const a = { x: f.x, y: f.y, z: 1 }; return !!path(a, to, clear(a, to, 1.05), false).mesh; };
  function netZ(from, to, T) { const u = (N - from.y) / (to.y - from.y), t = u * T; return from.z + ((g * T * T / 2 - from.z) / T) * t - g * t * t / 2; }

  const at = (tr, t) => { const i = clamp(Math.floor(t / DT), 0, tr.pts.length - 1), a = tr.pts[i], b = tr.pts[Math.min(i + 1, tr.pts.length - 1)], f = clamp((t - a.t) / DT, 0, 1); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, b: a.b }; };

  // м'яч над головою? Біля сітки (передня половина свого боку) вистачає і трохи нижчого
  const over = (z, d) => z > 1.75 || (z > 1.5 && d < 5);

  // Біля сітки м'яч пролітає крізь коло за 0,1 с, тож удар, запізнілий на мить, теж зараховуємо: б'ємо з найближчої точки, де м'яч щойно був
  const LATE = 0.24, NEAR = 5.5; // секунди гри; метри від сітки
  const watch = (m) => { const n = m.reachable(), s = m.spot; if (n) m.spot = { tr: m.tr, t: m.t, b: s && s.tr === m.tr && s.b.d < n.d ? s.b : { ...n, t: m.t } }; };
  const late = (m) => { const s = m.spot; return s && s.tr === m.tr && m.phase === 'fly' && m.t > s.t && m.t - s.t <= LATE && depth(m.pilot) < NEAR && !m.reachable() ? s.b : null; };

  // Хто й де встигне до м'яча. t0: скільки м'яч уже летить
  function plan(tr, ps, t0 = 0, mul = 1) {
    if (tr.plain && t0 < tr.mesh) tr = tr.plain; // поки м'яч не торкнувся сітки, усі чекають рівного відскоку
    let best = null; const deep = tr.high && tr.land && Math.abs(tr.land.y - N) > 6; // глибокий лоб з льоту не дістати: треба бігти до скла
    for (const p of ps) for (let i = Math.ceil(t0 / DT); i < tr.pts.length - 1; i += 2) {
      const q = tr.pts[i]; if (deep && !q.b) continue; if ((q.y - N) * (p.team ? -1 : 1) < 0.35 || q.z > 2.55 || q.z < 0.12) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y), need = (t0 ? 0 : p.react) + Math.max(0, d - p.reach) / (p.speed * mul), slack = q.t - t0 - need;
      if (slack < 0) continue;
      const high = q.z > 0.55 && q.z < 1.5 ? 0.25 : q.z >= 1.5 ? 0.35 : -0.1;
      const score = Math.min(slack, 0.45) * 2 + high + (q.b ? 0 : 0.35) - q.t * 0.12;
      if (!best || score > best.score) best = { p, t: q.t, slack, score, pos: q, deep, cut: !!tr.cut && q.b > 0 };
    }
    return best;
  }
  const quality = (pl) => clamp(0.3 + pl.slack / 0.5, 0.3, 1) * (pl.pos.z < 0.4 ? 0.75 : 1) * (pl.deep ? 0.8 : 1) * (pl.cut ? 0.7 : 1); // з-під скла після лоба бити незручно
  // точка в квадраті подачі: g половина корту (-1 ліва, 1 права), d метрів за сітку
  const box = (g, t, x, d) => ({ x: g * clamp(x * g, 0.6, 4.4), y: side(t, clamp(d, 2, 6.4)) });
  const spread = (p, q) => (0.55 + (1 - q) * 1.7) * p.acc;

  // Який саме удар вийде, якщо бити з from у to: сильний повз, перекинути, смеш чи м'який
  function shot(p, from, to, q, foes) {
    const d = Math.hypot(to.x - from.x, to.y - from.y);
    const wall = foes.some((f) => { if (depth(f) > 5.2 || Math.abs(to.y - N) < depth(f) + 1.8) return false; const u = (f.y - from.y) / (to.y - from.y), lx = from.x + (to.x - from.x) * u; return Math.abs(lx - f.x) < 1.15; });
    if (from.z > 1.75 && q > 0.5) return { type: 'smash', T: clear(from, to, d / (19 * p.pow)) };
    if (wall) return { type: 'lob', T: LOB };
    return { type: Math.abs(to.y - N) < 3.6 ? 'soft' : 'drive', T: clear(from, to, d / ((10.5 + 3 * q) * p.pow)) };
  }
  function clear(from, to, T) { while (netZ(from, to, T) < NETH + 0.22 && T < 2.4) T += 0.03; return T; }

  function aim(p, from, q, foes, rnd, noise) {
    let best = null; const r = spread(p, q);
    for (const x of [-4.3, -2.6, 0, 2.6, 4.3]) for (const d of [2.6, 5.6, 8.6]) {
      const to = { x, y: side(1 - p.team, d) }, s = shot(p, from, to, q, foes), tr = path(from, to, s.T); tr.high = s.type === 'lob'; const pl = plan(tr, foes);
      const risk = Math.max(0, (r - (W - Math.abs(x))) / r) * 0.5 + Math.max(0, (r - (N - d)) / r) * 0.5;
      const v = (pl ? -Math.min(pl.slack, 0.9) - quality(pl) * 0.35 : 0.9) - risk * 1.1 + (s.type === 'lob' && depth(p) > 5 ? 0.15 : 0) + (rnd() - 0.5) * noise;
      if (!best || v > best.v) best = { v, to };
    }
    return best.to;
  }

  class Match {
    constructor(o = {}) {
      this.rnd = o.rnd || Math.random; this.to = o.to || 7; this.sum = o.sum || 0; /* sum: матч на фіксовану кількість очок, як в Американо */ this.score = o.score ? [...o.score] : [0, 0]; this.tie = !!o.tie; /* tie: тай-брейк, перемога з різницею 2 */ this.serve = Math.floor(this.rnd() * 4); this.ev = []; this.clock = 0; this.long = 0; this.heavy = 0; this.beat = 0; this.stop = 0; 
      const b = { speed: 3.9, react: 0.2, reach: 0.95, acc: 1, pow: 1, noise: 0.7 };
      this.ps = [0, 0, 1, 1].map((team, i) => ({ id: i, team, x: 0, y: 0, tx: 0, ty: 0, ...b, ...(o.stats && o.stats[team]), ...(o.each && o.each[i]) }));
      this.fx = [{ dash: 0, sniper: false, jam: false }, { dash: 0, sniper: false, jam: false }]; this.pilot = o.pilot == null ? null : this.ps[o.pilot]; if (this.pilot) Object.assign(this.pilot, o.pilotStats); this.next(); this.ps.forEach((p) => { p.x = p.tx; p.y = p.ty; });
    }
    team(t) { return this.ps.filter((p) => p.team === t); }
    mul(t) { return this.fx[t].dash > this.clock ? 1.7 : 1; }
    next() {
      this.second = !!this.again; this.again = false; const s = this.serve % 2, right = Math.floor(this.serve / 2) % 2; this.phase = 'ready'; this.wait = 0.9; this.hold = 0.8; this.sAim = null; this.sGo = false; this.hits = 0; this.aimed = null; this.plan = null; this.tr = null;
      const A = this.team(s), B = this.team(1 - s), sx = right ? 2.3 : -2.3; this.server = A[right];
      A[0].tx = -2.4; A[1].tx = 2.4; A[right].ty = side(s, 7.4); this.sSide = right ? 1 : -1; A[1 - right].ty = side(s, 3);
      B[0].tx = -2.5; B[1].tx = 2.5; B.forEach((p) => p.ty = side(1 - s, 7.4)); this.sTo = { x: -sx * 0.95, y: side(1 - s, 5.6) };
    }
    human(p) { return p === this.pilot || !!p.human; }
    // на подачі приймаючі й той, хто подає, стоять за задньою лінією, доки м'яч не введено
    held(p) { return this.phase === 'ready' && (p.team !== this.server.team || p === this.server); }
    // людина обирає точку в квадраті по діагоналі; go: палець відпущено, можна подавати
    serveTo(x, y, go) { if (this.phase !== 'ready' || !isFinite(x) || !isFinite(y)) return; this.sAim = box(-this.sSide, 1 - this.server.team, x, Math.abs(y - N)); if (go) this.sGo = true; }
    // усі на місцях? людині-подавачу ще мить на вибір
    ready(dt) {
      this.wait -= dt; if (this.wait > 0) return; const late = this.wait < -4;
      if (!late && !this.ps.every((p) => this.human(p) ? !this.held(p) || depth(p) >= BACK : Math.hypot(p.tx - p.x, p.ty - p.y) < 0.4)) return;
      if (this.human(this.server) && !this.sGo && (this.hold -= dt) > 0) return; this.begin();
    }
    begin() {
      const p = this.server, t = 1 - p.team; this.last = p; const f = { x: p.x, y: p.y, z: 1 }; let to = this.sTo;
      if (this.human(p)) { const c = this.sAim || box(-this.sSide, t, -this.sSide * 2.2, 5), a = this.rnd() * 6.283, k = Math.sqrt(this.rnd()) * spread(p, 1), g = -this.sSide; to = { x: g * clamp((c.x + Math.cos(a) * k) * g, 0.15, 4.7), y: side(t, clamp(Math.abs(c.y + Math.sin(a) * k - N), 1, 6.85)) }; }
      this.launch(p, f, to, { type: 'serve', T: clear(f, to, 1.05) });
    }
    setPath(from, to, T, net, w, j, type) {
      const tr = this.tr = path(from, to, T, net, w, j, type === 'slice'); tr.cut = type === 'slice'; tr.high = type === 'lob' || type === 'glass'; if (tr.mesh && !tr.fault) { tr.plain = path(from, to, T, net, w, null, tr.cut); tr.plain.high = tr.high; tr.plain.cut = tr.cut; }
    }
    // м'яч щойно відбився від сітки: тепер видно, куди він летить насправді
    meshed() { const tr = this.tr; if (!tr.plain || tr.seen || this.t < tr.mesh) return false; tr.seen = true; this.replan(this.t); return true; }
    launch(p, from, to, s, net) {
      this.setPath(from, to, s.T, net, s.w, { a: this.rnd() * 2 - 1, b: this.rnd() * 2 - 1 }, s.type); this.t = 0; this.type = s.type; this.last = p; this.heavy = p.hv ?? (p === this.pilot ? Math.max(0, p.pow - 1) : 0); this.phase = 'fly'; this.hits++; this.aimed = null; this.missed = false; this.long = Math.max(this.long, this.hits);
      const mine = this.team(p.team), foes = this.team(1 - p.team), up = s.type === 'lob' || s.type === 'serve' || depth(p) < 5.6;
      const sh = clamp(to.x * 0.3, -1.2, 1.2), d = up ? 3 : 7; const own = this.pilot && !p.team; if (!own) mine.sort((a, b) => a.x - b.x); mine.forEach((m, i) => { if (m === this.pilot) return; m.tx = (i ? 2.4 : -2.4) + sh; m.ty = side(p.team, d); });
      this.guide = null; this.mine = false; this.replan(0); this.ev.push({ e: 'hit', p, type: s.type, mine: this.mine, danger: !this.mine && !this.plan && !this.tr.fault, team: p.team });
    }
    // Прийом, коли одним із пари керує людина: чий м'яч і де на нього чекати
    replanPilot(t0 = 0) {
      const tr = this.tr, me = this.pilot, mate = this.ps[1 - me.id], sd = me.id ? 1 : -1; this.plan = null; if (tr.fault) return;
      const X = at(tr, Math.min(tr.end, tr.land.t + 0.3)).x, a = plan(tr, [me], t0), b = plan(tr, [mate], t0);
      this.mine = X * sd > 0.6 ? !!a || !b : !b; mate.flip = false;
      if (this.mine) { this.guide = (a || { pos: at(tr, tr.end * 0.85) }).pos; mate.tx = -sd * 1.7; mate.ty = side(0, clamp(this.guide.y - N, 3, 7.5)); }
      else { this.plan = b; const q = b ? b.pos : at(tr, tr.end * 0.9); mate.flip = q.x < -3.4; mate.tx = clamp(q.x + (mate.flip ? 0.75 : -0.75), -W + 0.3, W - 0.3); mate.ty = q.y + 0.12; }
    }
    // чи дістає зараз ракетка людини до м'яча
    reachable() { const p = this.pilot; if (!p || this.phase !== 'fly' || !this.last.team || this.tr.fault) return null; const q = at(this.tr, this.t), d = Math.hypot(q.x - p.x, q.y - p.y); return q.y > N + 0.2 && q.z < 2.7 && d <= p.reach + (p.extra || 0) ? { d, q } : null; }
    late() { return this.pilot ? late(this) : null; }
    pilotContact() { const r = this.reachable() || this.late(); if (!r) return null; const p = this.pilot, q = 1; return { p, from: { x: r.q.x, y: r.q.y, z: Math.max(0.15, r.q.z) }, q, r: spread(p, q) }; }
    pilotHit(to) { const c = this.pilotContact(), o = this.late() && this.ball(); if (!c) return false; c.p.flip = c.from.x < c.p.x - 0.2; this.plan = { p: c.p, t: this.t, slack: 1, pos: { ...c.from, t: this.t }, q: c.q }; this.aimed = to; this.strike(); if (o) this.blend = { x: o.x - c.from.x, y: o.y - c.from.y, z: o.z - c.from.z, a: 1 }; /* м'яч плавно повертається на ракетку */ return true; }
    replan(t0) {
      if (this.pilot && this.last.team) return this.replanPilot(t0);
      const foes = this.team(1 - this.last.team), tr = this.tr; this.plan = tr.fault ? null : plan(tr, foes, t0, this.mul(1 - this.last.team));
      const run = this.plan || { p: foes.reduce((a, b) => (Math.hypot(a.x - at(tr, tr.end).x, a.y - at(tr, tr.end).y) < Math.hypot(b.x - at(tr, tr.end).x, b.y - at(tr, tr.end).y) ? a : b)), pos: at(tr, tr.end * 0.9) };
      const other = foes.find((f) => f !== run.p); if (tr.fault) return;
      run.p.flip = run.pos.x < -3.4; run.p.tx = clamp(run.pos.x + (run.p.flip ? 0.75 : -0.75), -W + 0.3, W - 0.3); run.p.ty = run.pos.y + 0.12; // стає так, щоб м'яч був збоку, біля ракетки
      other.tx = run.pos.x < other.x ? Math.max(1.6, 2.4 + Math.min(0, run.pos.x * 0.2)) : Math.min(-1.6, -2.4 + Math.max(0, run.pos.x * 0.2)); if (Math.abs(other.x - run.p.tx) < 1 ) other.tx = -Math.sign(run.pos.x || 1) * 2.2;
      other.ty = side(other.team, clamp(Math.abs(run.pos.y - N), 3, 7.5));
    }
    // чи скінчився м'яч. Подача після відскоку в квадраті не може торкнутись бокової сітки. Помилка на першій подачі дає другу
    ended() {
      const sv = this.type === 'serve', bad = sv && this.tr.mesh && this.t >= this.tr.mesh ? 'mesh' : this.tr.fault; if (bad !== 'mesh' && this.t < this.tr.end) return null;
      this.phase = 'dead'; this.wait = 1.25; if (sv && bad && !this.second) { this.again = true; return { e: 'fault', why: bad }; }
      const w = bad ? 1 - this.last.team : this.last.team; this.score[w]++; this.serve++; return { e: 'point', w, why: bad || 'win' };
    }
    left() { return this.plan && this.phase === 'fly' ? this.plan.t - this.t : Infinity; }
    contact() { const pl = this.plan, q = pl.q ?? Math.max(0.3, quality(pl) * (1 - this.heavy * 0.7)); /* сильний удар важче прийняти */ return { p: pl.p, from: { x: pl.pos.x, y: pl.pos.y, z: pl.pos.z }, q, r: spread(pl.p, q) }; }
    strike() {
      const c = this.contact(), p = c.p, f = this.fx[p.team], foes = this.team(1 - p.team), rnd = this.rnd; let { q, r } = c;
      // улюблений удар суперника з кампанії
      if (p.trick && !this.aimed && !this.human(p) && q > 0.45) { const u = rnd(), k = p.trick, t = aim(p, c.from, q, foes, rnd, p.noise); if (u < (k.back || 0)) this.aimed = { ...t, back: true }; else if (u < (k.back || 0) + (k.lob || 0)) this.aimed = { x: t.x, y: side(1 - p.team, 7.6), lob: true }; }
      const back = this.aimed && this.aimed.back, viaGlass = back && depth(p) > BACK; if (viaGlass) r *= 1.35; else if (back) r *= 1.2; if (this.human(p) && this.tr && this.tr.cut && at(this.tr, this.t).b) r *= 1.3; // зрізаний м'яч важче повернути точно
      const high = !!this.aimed && !back && depth(p) < 5 && over(c.from.z, depth(p)); if (high) this.aimed = { ...this.aimed, y: side(1 - p.team, ((d) => (d > 9.3 ? d : Math.min(8, d)))(Math.abs(this.aimed.y - N))) }; // біля сітки м'яч над головою забиваємо; надто сильний смеш летить у скло
      if (f.sniper) { q = 1; r = 0.12; } 
      if (back) this.aimed = { ...this.aimed, y: side(1 - p.team, viaGlass ? clamp(Math.abs(this.aimed.y - N), 5, 8) : SLICE) };
      let to0 = this.aimed || aim(p, c.from, q, foes, rnd, f.sniper ? 0 : p.noise), s = high ? { type: 'smash', T: Math.hypot(this.aimed.x - c.from.x, this.aimed.y - c.from.y) / (19 * p.pow) } : this.aimed && this.aimed.lob ? { type: 'lob', T: LOB } : viaGlass ? { type: 'glass', T: GLASS_T } : back ? { type: 'slice', T: Math.hypot(this.aimed.x - c.from.x, this.aimed.y - c.from.y) / (12 * (0.8 + 0.2 * p.pow)) } : shot(p, c.from, to0, q, this.aimed && this.aimed.flat ? [] : foes); // короткий і середній летять низько, довгий свайп завжди перекидає
      if (!this.aimed && s.type === 'lob' && rnd() < clamp((p.noise - 0.3) * 0.65, 0.2, 0.8)) to0 = { x: to0.x * 0.8, y: side(1 - p.team, 3.2 + rnd() * 1.8) }; // бот не завжди докидає лоб до скла: такий можна забити смешем
      if (f.sniper && s.type !== 'lob') s.T = clear(c.from, to0, s.T * 0.72); 
      const a = rnd() * 6.283, k = Math.sqrt(rnd()) * r, to = { x: to0.x + Math.cos(a) * k, y: to0.y + Math.sin(a) * k };
      if (f.jam) { to.x = clamp(to0.x, -3, 3); to.y = side(1 - p.team, 15); s.T = 1.15; s.type = 'jam'; }
      const net = !f.jam && q < 0.55 && s.type !== 'lob' && !viaGlass && rnd() < 0.14;
      if (Math.sign(to.y - N) !== Math.sign(to0.y - N)) to.y = N + Math.sign(to0.y - N) * 0.5;
      if (f.sniper || f.jam) this.ev.push({ e: 'used', p, what: f.sniper ? 'sniper' : 'jam' }); const f0 = f.jam; f.sniper = f.jam = false;
      if (viaGlass) { const wy = p.team ? 0.1 : L - 0.1, a = Math.abs(wy - c.from.y), b = Math.abs(wy - to.y); s.w = { x: clamp(c.from.x + (to.x - c.from.x) * a / (a + b), -4.8, 4.8), z: 1.7, t: Math.max(0.12, a / 13) }; s.T = clear({ x: s.w.x, y: wy, z: s.w.z }, to, s.T); }
      else if (!net && !f0) s.T = clear(c.from, to, s.T); /* розкид змінив точку, тож висоту над сіткою рахуємо ще раз */
      p.swing = 1; this.launch(p, c.from, to, s, net);
    }
    step(dt) {
      if (this.stop > 0) { if ((this.stop -= dt) <= 0) { this.stop = 0; this.strike(); } return; } // спільна пауза перед ударом
      this.clock += dt;
      for (const p of this.ps) {
        if (this.phase === 'fly' && p !== this.pilot && this.t < p.react && p.team !== this.last.team) continue;
        const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), v = Math.min(d, (this.phase === 'fly' ? p.speed * this.mul(p.team) : 5.5) * dt); p.v = d > 0.05 ? v / dt : 0; if (d > 0.001) { p.x += dx / d * v; p.y += dy / d * v; }
      }
      if (this.phase === 'ready') return this.ready(dt);
      if (this.phase === 'dead') { if ((this.wait -= dt) <= 0) { if (this.sum ? this.score[0] + this.score[1] >= this.sum : Math.max(...this.score) >= this.to && (!this.tie || Math.abs(this.score[0] - this.score[1]) > 1)) { this.phase = 'over'; this.ev.push({ e: 'over' }); } else this.next(); } this.t += dt; return; }
      if (this.phase !== 'fly') return;
      this.t += dt; const end = this.ended(); if (end) { this.ev.push({ ...end, p: this.last, type: this.type, hits: this.hits }); return; } this.meshed(); if (this.pilot) watch(this); if (this.blend && (this.blend.a -= dt * 9) <= 0) this.blend = null;
      if (this.plan && this.t >= this.plan.t) { if (!this.beat) return this.strike(); this.stop = this.beat; this.ev.push({ e: 'stop', p: this.plan.p }); return; }
    }
    ball() { if (this.blend && this.phase === 'fly') { const q = at(this.tr, Math.min(this.t, this.tr.rest || this.tr.end)), k = this.blend; return { x: q.x + k.x * k.a, y: q.y + k.y * k.a, z: Math.max(0, q.z + k.z * k.a), b: q.b }; } return this.tr && this.phase !== 'ready' ? at(this.tr, Math.min(this.t, this.tr.rest || this.tr.end)) : { x: this.server.x + 0.5, y: this.server.y, z: 1 }; }
    // чи врятує ривок м'яч, до якого зараз не встигають
    saveable(t) { return this.phase === 'fly' && !this.missed && !this.plan && !this.tr.fault && this.last.team !== t && !!plan(this.tr, this.team(t), Math.max(this.t, 0.01), 1.7); }
    // чи є зараз удар, який суперники точно не дістануть
    winner() { const c = this.contact(), foes = this.team(1 - c.p.team), to = aim(c.p, c.from, 1, foes, () => 0.5, 0), s = shot(c.p, c.from, to, 1, foes); if (s.type !== 'lob') s.T = clear(c.from, to, s.T * 0.72); return plan(path(c.from, to, s.T), foes) ? null : to; }
    dash(t) { this.fx[t].dash = this.clock + 2; if (this.phase === 'fly' && this.last.team !== t) this.replan(Math.max(this.t, 0.01)); }
  }
  root.Court = { Match, path, plan, shot, over, risky, aim, spread, quality, side, depth, at, watch, late, NEAR, W, L, N, clamp, box, BACK, SLICE, netZ };
})(typeof window === 'undefined' ? module.exports : window);
