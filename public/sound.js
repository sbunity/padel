// Програвач звуків: просить synth.js усе порахувати у фоні, далі змішує удари, публіку й музику
(function (root) {
  let cx = null, out, mus, fx, crowd, lead, hum, worker = null, on = false, scene = 'menu', heat = 0, mix = { mus: 3, snd: 3 }; const B = {}, last = {};
  const LEVEL = [0, .38, 1], now = () => cx.currentTime, to = (p, v, t = .3) => { p.cancelScheduledValues(now()); p.setTargetAtTime(v, now(), t / 3); };
  const node = (v, d) => { const g = cx.createGain(); g.gain.value = v; g.connect(d); return g; };
  function start() {
    if (cx) return; const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {} // не перебиваємо музику, яку людина слухає сама
    cx = new AC(); const lim = cx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .16; lim.connect(cx.destination); out = node(1.1, lim); mus = node(0, out); lead = node(1, mus); fx = node(1, out); crowd = node(1, fx); hum = node(0, crowd); levels();
    try { worker = new Worker('synth.js'); worker.onmessage = (e) => got(e.data); worker.onerror = () => {}; } catch {}
  }
  function got({ n, d, sr }) { const b = cx.createBuffer(d.length, d[0].length, sr); d.forEach((c, i) => b.copyToChannel(c, i)); B[n] = b; if (n === 'murmur') loop(b, hum); if (B.beat && B.tune && !on) { on = true; const t = now() + .1; loop(B.beat, mus, t); loop(B.tune, lead, t); worker.terminate(); worker = null; } }
  function loop(b, d, t = 0) { const s = cx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(d); s.start(t); }
  // музика: у меню на повну, у грі тихіше, під час розіграшу без мелодії, щоб чути м'яч
  function levels() { if (!cx) return; const g = { menu: .34, wait: .34, rally: .23, off: 0 }[scene]; to(mus.gain, LEVEL[mix.mus - 1] * g, .5); to(lead.gain, scene === 'rally' ? .25 : 1, .6); to(fx.gain, LEVEL[mix.snd - 1], .05); to(hum.gain, scene === 'menu' ? 0 : scene === 'rally' ? .06 + heat * .07 : .09, .7); }
  // v гучність, x бік (-1..1), r висота (1 звичайна), min найменша пауза між однаковими звуками
  function play(n, v = 1, x = 0, r = 1, d, min = .03) { if (!cx || !B[n] || mix.snd < 2 || cx.state !== 'running') return; const t = now(); if (t - (last[n] || 0) < min) return; last[n] = t; const s = cx.createBufferSource(), g = node(v, d || fx); s.buffer = B[n]; s.playbackRate.value = r; if (x && cx.createStereoPanner) { const p = cx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); s.connect(p); p.connect(g); } else s.connect(g); s.start(); s.onended = () => g.disconnect(); }
  const vary = () => .95 + Math.random() * .1;
  const wake = () => { start(); if (cx && cx.state !== 'running' && !document.hidden) cx.resume().catch(() => {}); };
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) root.addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (cx) document.hidden ? cx.suspend().catch(() => {}) : cx.resume().catch(() => {}); });
  root.Sound = {
    play, set(m, s) { mix = { mus: m, snd: s }; levels(); },
    scene(s) { if (s !== scene) { scene = s; if (s !== 'rally') heat = 0; levels(); } },
    // p: хто б'є (y 0..20, ближчий гучніший)
    hit(type, p) { const v = .5 + p.y / 40, x = p.x / 9; if (type === 'smash') { play('whoosh', v, x, 1.1); play('smash', v * 1.1, x, vary()); } else play({ soft: 'soft', lob: 'lob', glass: 'hit' }[type] || 'hit', v, x, vary() * (p.team ? .96 : 1)); },
    at(n, b, v = 1) { play(n, v * (.45 + b.y / 36), b.x / 7, vary()); },
    rally(h) { const k = Math.min(1, Math.max(0, h - 4) / 10); if (Math.abs(k - heat) > .05) { heat = k; levels(); } }, // що довший розіграш, то більше гудить зала
    // k 0..1: наскільки гарне очко
    cheer(k, ours) { const v = (.45 + k * .55) * (ours ? 1 : .72); play('cheer', v, 0, .97 + Math.random() * .06, crowd); play('clap', v * .8, 0, vary(), crowd); },
    ooh(v = .7) { play('ooh', v, 0, vary(), crowd); }, claps(v = .5) { play('clap', v, 0, vary(), crowd); },
    state: () => ({ ctx: cx && cx.state, got: Object.keys(B).length, on, scene, heat, last }), ctx: () => cx, tap: () => out,
  };
})(window);
