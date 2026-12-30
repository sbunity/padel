// Програвач звуків: удари обчислює synth.js у фоні, музика й живі оплески лежать у snd/*.mp3
(function (root) {
  let cx = null, out, mus, fx, crowd, on = false, scene = 'menu', mix = { mus: 1, snd: 1 }; const B = {}, last = {}, live = new Set();
  const LOOP = 30, now = () => cx.currentTime, to = (p, v, t = .3) => { p.cancelScheduledValues(now()); p.setTargetAtTime(v, now(), t / 3); };
  const node = (v, d) => { const g = cx.createGain(); g.gain.value = v; g.connect(d); return g; };
  function start() {
    if (cx) return; const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {} // не перебиваємо музику, яку людина слухає сама
    cx = new AC(); const lim = cx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .16; lim.connect(cx.destination); out = node(1.1, lim); mus = node(0, out); fx = node(1, out); crowd = node(1, fx); levels();
    try { const w = new Worker('synth.js'); w.onmessage = ({ data: { n, d, sr } }) => { const b = cx.createBuffer(d.length, d[0].length, sr); d.forEach((c, i) => b.copyToChannel(c, i)); B[n] = b; }; w.onerror = () => {}; } catch {}
    for (const n of ['clap', 'cheer', 'crowd', 'music']) load(n);
  }
  async function load(n, left = 3) {
    try { const r = await fetch(`snd/${n}.mp3`); if (!r.ok) throw 0; const a = await r.arrayBuffer(); B[n] = await new Promise((y, f) => cx.decodeAudioData(a, y, f)); if (n === 'music') music(); } catch { if (left) setTimeout(() => load(n, left - 1), 3000); }
  }
  // у файлі петля на 30 с і ще трохи її початку, тому шва не чути
  function music() { const s = cx.createBufferSource(); s.buffer = B.music; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + LOOP; s.connect(mus); s.start(); on = true; }
  function levels() { if (cx) { to(mus.gain, mix.mus ** 2 * { menu: .7, wait: .5, rally: .36 }[scene], scene === 'menu' ? .15 : .6); to(fx.gain, mix.snd ** 2, .05); } }
  // v гучність, x бік (-1..1), r висота (1 звичайна), min найменша пауза між однаковими звуками
  function play(n, v = 1, x = 0, r = 1, d, min = .03) {
    if (!cx || !B[n] || !mix.snd || cx.state !== 'running') return; const t = now(); if (t - (last[n] || -9) < min) return; last[n] = t;
    const s = cx.createBufferSource(), g = node(v, d || fx); s.buffer = B[n]; s.playbackRate.value = r;
    if (x && cx.createStereoPanner) { const p = cx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); s.connect(p); p.connect(g); } else s.connect(g);
    s.start(); s.onended = () => { g.disconnect(); live.delete(g); }; return g;
  }
  const vary = () => .95 + Math.random() * .1, people = (n, v) => { const g = play(n, v, 0, .97 + Math.random() * .06, crowd, .5); if (g) live.add(g); };
  const quiet = (t) => { for (const g of live) to(g.gain, 0, t); live.clear(); }; // публіка вмовкає, коли знову грають
  const wake = () => { start(); if (cx && cx.state !== 'running' && !document.hidden) cx.resume().catch(() => {}); };
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) root.addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (cx) document.hidden ? cx.suspend().catch(() => {}) : cx.resume().catch(() => {}); });
  root.Sound = {
    play, /* гучність 0..1, на слух рівномірна */ set(m, s) { mix = { mus: m, snd: s }; levels(); }, scene(s) { if (s !== scene) { scene = s; if (cx && s === 'rally') quiet(1.2); levels(); } },
    // p: хто б'є (y 0..20, ближчий гучніший)
    hit(type, p) { const v = .5 + p.y / 40, x = p.x / 9; if (type === 'smash') { play('whoosh', v, x, 1.1); play('smash', v * 1.1, x, vary()); } else if (type === 'slice') { play('whoosh', v * .5, x, 1.5); play('soft', v, x, vary()); } else play({ soft: 'soft', lob: 'lob', glass: 'hit' }[type] || 'hit', v, x, vary() * (p.team ? .96 : 1)); },
    at(n, b, v = 1) { play(n, v * (.45 + b.y / 36), b.x / 7, vary()); },
    // k 0..1: наскільки гарне очко. Наше: крики; чуже: стримані оплески; дуже гарне: ще й уся зала
    cheer(k, ours) { quiet(.3); people(ours ? 'cheer' : 'clap', ours ? .45 + k * .4 : .4 + k * .3); if (k > .6) people('crowd', ours ? .5 : .35); },
    ooh(v = .7) { play('ooh', v, 0, vary(), crowd); }, claps(v = .5) { quiet(.3); people('clap', v); }, end(won) { quiet(.3); if (won) { people('cheer', .9); people('crowd', .6); } else people('clap', .6); },
    state: () => ({ ctx: cx && cx.state, got: Object.keys(B).length, on, scene, last, live: live.size }), ctx: () => cx, tap: () => out,
  };
})(window);
