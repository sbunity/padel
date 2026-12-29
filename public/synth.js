// Удари, скло, сітка, кнопки й «о-ох», обчислені з нуля. Музика й живі оплески лежать у snd/.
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
    // голоси: кожен кричить на своїй висоті крізь форманти рота
    voices(dur, n, seed, o1, o2, f0, glide, env) { const o = buf(dur, 2), r = rng(seed), len = o[0].length; for (let k = 0; k < n; k++) { const f = f0[0] + Math.pow(r(), 1.4) * (f0[1] - f0[0]), st = r() * .22, a = svf(), b = svf(), c = svf(), v = .5 + r() * .5, pan = r(), L = Math.sqrt(1 - pan) * v, Q = Math.sqrt(pan) * v, vib = 4 + r() * 3, dep = .008 + r() * .02, sh = .92 + r() * .18, hold = .65 + r() * .35; let ph = r(); for (let i = sec(st); i < len; i++) { const t = i / SR - st, u = t / ((dur - st) * hold); if (u >= 1) break; const F = f * (1 + glide(u) + Math.sin(t * vib * TAU) * dep), d = F / SR; ph += d; if (ph >= 1) ph -= 1; const src = saw(ph, d) * .75 + (r() * 2 - 1) * .3, m = Math.min(1, u * 2.2), F1 = (o1[0] + (o1[1] - o1[0]) * m) * sh, F2 = (o2[0] + (o2[1] - o2[0]) * m) * sh, x = (a(src, F1, 5, 'bp') + b(src, F2, 7, 'bp') * .6 + c(src, 2900 * sh, 7, 'bp') * .22) * env(u); o[0][i] += x * L; o[1][i] += x * Q; } } return o; },
    ooh() { return peak(make.voices(1.25, 26, 41, [460, 340], [820, 720], [120, 290], (u) => .1 - .3 * u, (u) => Math.min(1, u * 7) * Math.pow(1 - u, 1.2)), .5); },
  };

  const LIST = ['hit', 'soft', 'lob', 'smash', 'bounce', 'glass', 'mesh', 'net', 'whoosh', 'tick', 'up', 'down', 'good', 'ooh'];
  root.Synth = { SR, LIST, make: (n) => make[n]() };
  if (typeof WorkerGlobalScope !== 'undefined') { for (const n of LIST) { const d = make[n](); postMessage({ n, d, sr: SR }, d.map((c) => c.buffer)); } close(); }
})(typeof module === 'undefined' ? self : module.exports);
