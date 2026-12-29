// Усі звуки гри, обчислені з нуля: удари, скло, публіка й музика. Готових записів немає.
// У браузері працює як Worker і шле готові звуки по одному, у Node це звичайний модуль (test/sound.js).
(function (root) {
  const SR = 32000, TAU = Math.PI * 2, sec = (s) => Math.round(s * SR);
  const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const buf = (s, ch = 1) => Array.from({ length: ch }, () => new Float32Array(sec(s)));
  const peak = (chs, to) => { let m = 0; for (const c of chs) for (const v of c) m = Math.max(m, Math.abs(v)); if (m) for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= to / m; return chs; };
  // фільтр із частотою й добротністю: lp, bp, hp
  const svf = () => { let a = 0, b = 0; return (x, f, q, k = 'lp') => { const g = Math.tan(Math.PI * Math.min(f, SR * .45) / SR), r = 1 / q, h = (x - (r + g) * a - b) / (1 + g * (g + r)), bp = g * h + a, lp = g * bp + b; a = g * h + bp; b = g * bp + lp; return k === 'lp' ? lp : k === 'bp' ? bp * r : h; }; };
  // пилка без різкого «цифрового» призвуку
  const saw = (p, d) => { let v = 2 * p - 1; if (p < d) { const t = p / d; v -= t + t - t * t - 1; } else if (p > 1 - d) { const t = (p - 1) / d; v -= t * t + t + t + 1; } return v; };
  const ring = (o, t0, f, a, dec, f2) => { let ph = 0; const s = sec(t0), n = Math.min(o.length - s, sec(dec * 7)); for (let i = 0; i < n; i++) { const t = i / SR, e = Math.exp(-t / dec); ph += (f2 ? f2 + (f - f2) * Math.exp(-t / (dec * .6)) : f) / SR; o[s + i] += Math.sin(ph * TAU) * a * e * Math.min(1, i / 12); } };
  const puff = (o, t0, a, dec, f, q, k, r, att = 6) => { const w = svf(), s = sec(t0), n = Math.min(o.length - s, sec(dec * 7)); for (let i = 0; i < n; i++) o[s + i] += w(r() * 2 - 1, f, q, k) * a * Math.exp(-i / SR / dec) * Math.min(1, i / att); };

  // ---------- удари, відскоки, скло ----------
  const make = {
    hit() { const [o] = buf(.3), r = rng(11); ring(o, 0, 620, .75, .016, 430); ring(o, 0, 1130, .3, .009); ring(o, 0, 170, .55, .028); puff(o, 0, .75, .006, 2600, .8, 'bp', r); return peak([o], .8); },
    soft() { const [o] = buf(.25), r = rng(12); ring(o, 0, 430, .7, .02, 330); ring(o, 0, 150, .35, .025); puff(o, 0, .3, .008, 1500, .7, 'bp', r); return peak([o], .55); },
    lob() { const [o] = buf(.3), r = rng(13); ring(o, 0, 500, .8, .024, 360); ring(o, 0, 140, .5, .032); puff(o, 0, .35, .008, 1800, .7, 'bp', r); return peak([o], .65); },
    smash() { const [o] = buf(.6), r = rng(14); ring(o, 0, 760, .8, .016, 420); ring(o, 0, 105, 1.1, .06, 70); ring(o, 0, 1500, .4, .008); puff(o, 0, 1.3, .011, 3200, .6, 'bp', r); puff(o, .004, .35, .07, 900, .6, 'bp', r); return peak([o], .97); },
    whoosh() { const [o] = buf(.32), r = rng(15), w = svf(); for (let i = 0; i < o.length; i++) { const u = i / o.length; o[i] = w(r() * 2 - 1, 500 + 1900 * Math.sin(u * Math.PI), 1.6, 'bp') * Math.pow(Math.sin(u * Math.PI), 2); } return peak([o], .35); },
    bounce() { const [o] = buf(.2), r = rng(16); ring(o, 0, 300, .7, .017, 190); ring(o, 0, 110, .5, .02); puff(o, 0, .35, .014, 1100, .7, 'bp', r); puff(o, .004, .1, .03, 4200, .7, 'bp', r); return peak([o], .5); },
    glass() { const [o] = buf(.6), r = rng(17); for (const [f, a, d] of [[236, 1, .05], [410, .55, .06], [905, .4, .055], [1480, .22, .045], [2310, .12, .035]]) ring(o, 0, f, a, d); puff(o, 0, .5, .007, 1900, .7, 'bp', r); return peak([o], .72); },
    mesh() { const [o] = buf(.8), r = rng(18); for (let k = 0; k < 34; k++) { const t = Math.pow(r(), 1.7) * .34, f = 1500 + r() * 4200; ring(o, t, f, (.25 + r() * .5) * Math.exp(-t * 5), .012 + r() * .04); } ring(o, 0, 190, .8, .03); puff(o, 0, .5, .03, 3400, .7, 'bp', r); return peak([o], .55); },
    net() { const [o] = buf(.4), r = rng(19); ring(o, 0, 125, .8, .045, 80); puff(o, 0, .8, .05, 620, .7, 'lp', r, 40); puff(o, .02, .25, .06, 2400, .7, 'bp', r, 60); return peak([o], .6); },
    tick() { const [o] = buf(.08); ring(o, 0, 1250, .6, .008, 900); return peak([o], .22); },
    up() { const [o] = buf(.35); ring(o, 0, 784, .5, .05); ring(o, .06, 1175, .6, .07); return peak([o], .32); },
    down() { const [o] = buf(.3); ring(o, 0, 587, .5, .05); ring(o, .06, 392, .6, .06); return peak([o], .3); },
    good() { const [o] = buf(.9); [[0, 988], [.07, 1319], [.14, 1976]].forEach(([t, f]) => { ring(o, t, f, .5, .13); ring(o, t, f * 2.76, .08, .05); }); return peak([o], .3); },

    // ---------- публіка ----------
    // оплески: сотні окремих долонь, у кожної свій тон і місце
    clap(dur = 3.4, n = 1500, seed = 21) { const o = buf(dur, 2), r = rng(seed); const hands = Array.from({ length: 70 }, () => ({ f: 750 + r() * 1500, q: 1 + r() * 1.4, p: r(), v: .35 + r() * .65, rate: 4.4 + r() * 2.4, ph: r() * .3 })); const dens = (t) => Math.min(1, t / .22) * Math.min(1, Math.pow(Math.max(0, (dur - .15 - t) / (dur * .62)), 1.3));
      for (const h of hands) for (let t = h.ph; t < dur - .1; t += 1 / h.rate * (.88 + r() * .24)) { if (r() > dens(t) || n-- < 0) continue; const s = sec(t), w = svf(), d = .006 + r() * .006, L = Math.sqrt(1 - h.p) * h.v, Q = Math.sqrt(h.p) * h.v; for (let i = 0; i < 700 && s + i < o[0].length; i++) { const x = w(r() * 2 - 1, h.f, h.q, 'bp') * Math.exp(-i / SR / d) * Math.min(1, i / 5); o[0][s + i] += x * L; o[1][s + i] += x * Q; } }
      return peak(o, .6); },
    // голоси: кожен кричить на своїй висоті крізь форманти рота
    voices(dur, n, seed, o1, o2, f0, glide, env) { const o = buf(dur, 2), r = rng(seed), len = o[0].length; for (let k = 0; k < n; k++) { const f = f0[0] + Math.pow(r(), 1.4) * (f0[1] - f0[0]), st = r() * .22, a = svf(), b = svf(), c = svf(), v = .5 + r() * .5, pan = r(), L = Math.sqrt(1 - pan) * v, Q = Math.sqrt(pan) * v, vib = 4 + r() * 3, dep = .008 + r() * .02, sh = .92 + r() * .18, hold = .65 + r() * .35; let ph = r(); for (let i = sec(st); i < len; i++) { const t = i / SR - st, u = t / ((dur - st) * hold); if (u >= 1) break; const F = f * (1 + glide(u) + Math.sin(t * vib * TAU) * dep), d = F / SR; ph += d; if (ph >= 1) ph -= 1; const src = saw(ph, d) * .75 + (r() * 2 - 1) * .3, m = Math.min(1, u * 2.2), F1 = (o1[0] + (o1[1] - o1[0]) * m) * sh, F2 = (o2[0] + (o2[1] - o2[0]) * m) * sh, x = (a(src, F1, 5, 'bp') + b(src, F2, 7, 'bp') * .6 + c(src, 2900 * sh, 7, 'bp') * .22) * env(u); o[0][i] += x * L; o[1][i] += x * Q; } } return o; },
    cheer() { const o = make.voices(2.9, 34, 31, [420, 760], [900, 1250], [170, 430], (u) => .16 * Math.sin(Math.min(1, u * 1.7) * Math.PI) , (u) => Math.min(1, u * 9) * Math.pow(1 - u, .9)); const r = rng(33), c = make.clap(2.9, 900, 34); peak(o, .62); // свист кількох глядачів
      for (const [t0, f, p] of [[.35, 2150, .3], [.62, 2600, .75]]) { let ph = 0; const n = sec(.5); for (let i = 0; i < n; i++) { const u = i / n, F = f * (u < .55 ? 1 + .28 * u : 1.32 - .5 * (u - .55)); ph += F / SR; const x = Math.sin(ph * TAU) * .05 * Math.sin(u * Math.PI) * (.8 + r() * .4); o[0][sec(t0) + i] += x * (1 - p); o[1][sec(t0) + i] += x * p; } }
      for (let k = 0; k < 2; k++) for (let i = 0; i < o[k].length; i++) o[k][i] += c[k][i] * .55; return peak(o, .85); },
    ooh() { return peak(make.voices(1.25, 26, 41, [460, 340], [820, 720], [120, 290], (u) => .1 - .3 * u, (u) => Math.min(1, u * 7) * Math.pow(1 - u, 1.2)), .5); },
    // тихий гомін зали: по колу без шва
    murmur() { const D = 6, X = 1, r = rng(51), o = buf(D + X, 2); for (let k = 0; k < 26; k++) { const f = 95 + r() * 130, a = svf(), b = svf(), p = r(), v = .4 + r() * .6; let ph = 0, e = 0, to = 0, nx = 0, F1 = 500, F2 = 1200; for (let i = 0; i < o[0].length; i++) { if (i >= nx) { nx = i + sec(.07 + r() * .2); to = r() > .4 ? r() : 0; F1 = 320 + r() * 480; F2 = 850 + r() * 1100; } e += (to - e) * .0016; const d = f * (1 + e * .15) / SR; ph += d; if (ph >= 1) ph -= 1; const s = saw(ph, d) * .8 + (r() * 2 - 1) * .25, x = (a(s, F1, 4, 'bp') + b(s, F2, 5, 'bp') * .4) * e * v; o[0][i] += x * (1 - p); o[1][i] += x * p; } }
      const q = o.map((c) => { const y = c.slice(0, sec(D)), n = sec(X); for (let i = 0; i < n; i++) { const u = i / n; y[i] = c[i] * Math.sqrt(u) + c[sec(D) + i] * Math.sqrt(1 - u); } return y; }); return peak(q, .5); },
  };

  // ---------- музика: 124 удари на хвилину, соль мажор, 16 тактів по колу ----------
  const BPM = 124, S16 = 60 / BPM / 4, BAR = S16 * 16, hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const CH = { G: [43, [59, 62, 67]], D: [38, [57, 62, 66]], Em: [40, [59, 64, 67]], C: [36, [60, 64, 67]] };
  const SONG = ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D', 'Em', 'C', 'G', 'D', 'Em', 'C', 'C', 'D'];
  // [крок 1/16, нота, довжина]
  const TUNE = [
    [[0, 74, 2], [3, 71, 2], [6, 74, 2], [8, 79, 3], [11, 78, 2], [14, 74, 2]], [[0, 78, 2], [3, 74, 2], [6, 69, 2], [8, 74, 2], [10, 76, 2], [12, 78, 4]],
    [[0, 79, 2], [3, 76, 2], [6, 71, 2], [8, 76, 3], [11, 78, 2], [14, 79, 2]], [[0, 76, 2], [3, 79, 2], [6, 76, 2], [8, 74, 2], [10, 72, 2], [12, 74, 4]],
    [[0, 74, 2], [3, 71, 2], [6, 74, 2], [8, 79, 3], [11, 81, 2], [14, 83, 2]], [[0, 81, 3], [3, 78, 2], [6, 74, 2], [8, 78, 2], [10, 79, 2], [12, 81, 4]],
    [[0, 76, 2], [2, 76, 2], [4, 79, 2], [6, 76, 2], [8, 72, 3], [12, 76, 3]], [[0, 78, 2], [2, 78, 2], [4, 81, 2], [6, 78, 2], [8, 74, 2], [10, 76, 2], [12, 78, 2], [14, 81, 2]],
    [[0, 83, 3], [3, 81, 3], [6, 79, 3], [10, 76, 2], [12, 79, 4]], [[0, 79, 3], [3, 76, 3], [6, 79, 2], [8, 81, 5], [14, 79, 2]], [[0, 83, 3], [3, 81, 3], [6, 79, 3], [10, 74, 2], [12, 79, 4]], [[0, 81, 6], [8, 78, 2], [10, 79, 2], [12, 81, 4]],
    [[0, 83, 3], [3, 81, 3], [6, 79, 3], [10, 76, 2], [12, 79, 4]], [[0, 79, 3], [3, 76, 3], [6, 79, 2], [8, 81, 5], [14, 83, 2]], [[0, 84, 3], [3, 83, 3], [6, 79, 2], [8, 84, 4], [12, 83, 3]], [[0, 81, 8], [10, 78, 2], [12, 79, 2], [14, 81, 2]],
  ];
  const at = (bar, st) => (bar * 16 + st) * S16 + (st % 2 ? S16 * .14 : 0); // легкий свінг
  // нота пише в стерео з «загортанням» хвоста на початок, тому коло без шва
  const put = (o, t0, n, f, L = 1, Q = 1) => { const N = o[0].length, s = sec(t0); for (let i = 0; i < n; i++) { const x = f(i / SR, i), k = (s + i) % N; o[0][k] += x * L; o[1][k] += x * Q; } };
  const pluck = (o, t, n, len, v, pan) => { const f = hz(n), d = .16 + len * .03; put(o, t, sec(d * 5), (x, i) => (Math.sin(f * x * TAU) + .45 * Math.sin(f * 4 * x * TAU) * Math.exp(-x / .03) + .22 * Math.sin(f * 2 * x * TAU)) * Math.exp(-x / d) * Math.min(1, i / 40) * v, 1 - pan, pan); };
  const brass = (o, t, n, len, v) => { const f = hz(n), T = len * S16 * .92, ps = [.1, .4, .8], w = svf(); put(o, t, sec(T + .1), (x, i) => { let s = 0; [.996, 1, 1.005].forEach((k, j) => { const d = f * k / SR; ps[j] = (ps[j] + d) % 1; s += saw(ps[j], d); }); const e = Math.min(1, i / 260) * (x < T ? .72 + .28 * Math.exp(-x / .12) : Math.exp(-(x - T) / .025)); return w(s / 3, 700 + 3400 * Math.exp(-x / .16) + 900, .9) * e * v; }); };
  function drums(o, r) {
    for (let b = 0; b < 16; b++) { const fill = b % 8 === 7;
      for (const s of fill ? [0, 4, 8, 12, 14] : [0, 4, 8, 12, ...(b % 4 === 1 ? [15] : [])]) { let ph = 0; put(o, at(b, s), sec(.32), (x, i) => { ph += (46 + 120 * Math.exp(-x / .022)) / SR; return Math.sin(ph * TAU) * Math.exp(-x / .1) * .95 * Math.min(1, i / 8) + (i < 60 ? (r() - .5) * .3 : 0); }); }
      for (const s of fill ? [4, 10, 12, 13, 14, 15] : [4, 12]) { const w = svf(); put(o, at(b, s), sec(.22), (x) => { const e = x < .03 ? Math.exp(-(x % .011) / .004) : Math.exp(-(x - .03) / .045); return w(r() * 2 - 1, 1500, .9, 'bp') * e * .62; }, .95, 1); }
      for (let s = 0; s < 16; s++) { const open = s % 4 === 2, w = svf(), v = open ? .2 : s % 2 ? .07 : .11; put(o, at(b, s), sec(open ? .16 : .05), (x) => w(r() * 2 - 1, 7800, .8, 'hp') * Math.exp(-x / (open ? .045 : .012)) * v, .8, 1); }
      if (b >= 8) for (const s of [0, 3, 6, 10, 12]) put(o, at(b, s), sec(.12), (x) => (Math.sin(812 * x * TAU) + Math.sin(1208 * x * TAU)) * Math.exp(-x / .03) * .045, 1, .5); // ковбел у приспіві
    } }
  function harmony(o) {
    SONG.forEach((c, b) => { const [root, tri] = CH[c], pump = (t) => { const u = (t / (S16 * 4)) % 1; return .35 + .65 * Math.min(1, u * 2.4); };
      for (const [s, n, l] of [[0, 0, 2], [3, 0, 1], [6, 12, 2], [8, 0, 1], [10, 7, 2], [12, 12, 1], [14, 10 - (c === 'D' ? 0 : 3), 2]]) { const f = hz(root + n), T = l * S16 * .9, w = svf(), t0 = at(b, s); let ph = 0; put(o, t0, sec(T + .05), (x, i) => { const d = f / SR; ph = (ph + d) % 1; const e = Math.min(1, i / 60) * (x < T ? 1 : Math.exp(-(x - T) / .012)); return (w(saw(ph, d), 260 + 1100 * Math.exp(-x / .06), 1.6) * .42 + Math.sin(f * x * TAU) * .34) * e * pump(t0 + x); }); }
      for (const s of b < 8 ? [2, 5, 8, 11, 14] : [0, 3, 6, 10, 13]) tri.forEach((n, k) => { const f = hz(n + (b % 4 === 3 && s > 8 ? 12 : 0)); put(o, at(b, s), sec(.4), (x, i) => { let y = 0; for (let h = 1; h < 6; h++) y += Math.sin(f * h * x * TAU) / h * Math.exp(-x * h * 5); return y * Math.exp(-x / .1) * Math.min(1, i / 50) * .085; }, k === 0 ? 1 : .6, k === 2 ? 1 : .6); }); });
  }
  const soft = (o, k) => { for (const c of o) for (let i = 0; i < c.length; i++) c[i] = Math.tanh(c[i] * k); return o; };
  const LOOP = Math.round(BAR * 16 * SR) / SR;
  Object.assign(make, {
    beat() { const o = buf(LOOP, 2); drums(o, rng(61)); harmony(o); return peak(soft(o, 1.15), .85); },
    tune() { const o = buf(LOOP, 2); TUNE.forEach((bar, b) => bar.forEach(([s, n, l], k) => { if (b < 8) { pluck(o, at(b, s), n, l, .5, .35 + (k % 2) * .3); pluck(o, at(b, s) + S16 * 3, n, l, .13, k % 2 ? .1 : .9); } else { brass(o, at(b, s), n - 12, l, .42); brass(o, at(b, s), n, l, .2); if (l > 3) brass(o, at(b, s), n - 5, l, .12); } })); return peak(soft(o, 1.1), .7); },
    // короткі фрази після раунду
    win() { const o = buf(2.6, 2); [[0, 67, 1.6], [2, 71, 1.6], [4, 74, 1.6], [6, 79, 5], [12, 78, 1.6], [14, 79, 7]].forEach(([s, n, l]) => { brass(o, s * S16, n, l, .4); brass(o, s * S16, n - 5, l, .22); brass(o, s * S16, n - 12, l, .25); }); return peak(soft(o, 1.1), .6); },
    lose() { const o = buf(1.9, 2); [[0, 67, 3], [4, 66, 3], [8, 64, 7]].forEach(([s, n, l]) => { pluck(o, s * S16, n, l, .5, .5); pluck(o, s * S16, n - 12, l, .4, .5); }); return peak(o, .42); },
  });
  const LIST = ['hit', 'soft', 'lob', 'smash', 'bounce', 'glass', 'mesh', 'net', 'whoosh', 'tick', 'up', 'down', 'good', 'clap', 'cheer', 'ooh', 'murmur', 'win', 'lose', 'beat', 'tune'];
  root.Synth = { SR, LIST, LOOP, make: (n) => make[n]() };
  if (typeof WorkerGlobalScope !== 'undefined') for (const n of LIST) { const d = make[n](); postMessage({ n, d, sr: SR }, d.map((c) => c.buffer)); }
})(typeof module === 'undefined' ? self : module.exports);
