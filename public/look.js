// Вигляд: камера, персонажі, живі частини корту. Нерухома зала лежить у arena-blue.webp (малює art/arena.js тією ж камерою)
(function (root) {
  const F = 815, TH = 48 * Math.PI / 180, H = 24, D = 14, CY = 428, c = Math.cos(TH), s = Math.sin(TH), Z20 = D * c + H * s, ZB = 1.7, ZS = 1.1; // камера дивиться згори й «сплющує» висоту, тож повертаємо її: стінам ZS, м'ячу разом із гравцями ZB
  const G = 3, M = 4, HW = 5 * F / Z20, OUT = '#0a1013', HI = '#c6dbe4';
  const at = (x, y, z) => { const q = 20 - y + D, zc = q * c + (H - z) * s; return { x: 195 + F * x / zc, y: CY + F * ((H - z) * c - q * s) / zc, k: Z20 / zc }; };
  const pr = (x, y, z = 0) => at(x, y, z * ZB);
  const inv = (sx, sy) => { const t = (sy - CY) / F, q = H * (c - t * s) / (s + t * c), zc = q * c + H * s; return { x: (sx - 195) * zc / F, y: 20 + D - q }; };
  const r = (v) => Math.round(v * 10) / 10, pt = (a) => { const q = at(a[0], a[1], (a[2] || 0) * ZS); return r(q.x) + ' ' + r(q.y); }, pg = (...a) => 'M' + a.map(pt).join('L') + 'Z', ln = (a, b) => `M${pt(a)}L${pt(b)}`;
  const grid = (fn, u0, u1, z1, d) => { let o = ''; for (let u = u0; u <= u1 + 1e-6; u += d) o += ln(fn(u, 0), fn(u, z1)); for (let z = 0; z <= z1 + 1e-6; z += d) o += ln(fn(u0, z), fn(u1, z)); return o; };

  // ---------- гравці: кадри, зняті з 3D-фігурок (art/3d) ----------
  const FW = 200, FH = 246, COLS = 9, U = .584, SHEET = [FW * COLS, FH * 7]; // U: піксель аркуша в одиницях гравця
  const src = (i, team) => `men/${team}${i}.webp`, load = (i, team) => { const k = src(i, team); if (!load[k]) { load[k] = new Image(); load[k].src = k; } };
  const box = (n) => `${n % COLS * FW} ${Math.floor(n / COLS) * FH} ${FW} ${FH}`;
  // спрайт: ступні в точці 0,0
  const body = (i, team, n = 0) => `<svg class="sp" x="${-FW / 2 * U}" y="${-(FH - 26) * U}" width="${FW * U}" height="${FH * U}" viewBox="${box(n)}"><image href="${src(i, team)}" width="${SHEET[0]}" height="${SHEET[1]}"/></svg>`;
  // який кадр показати: sw 1..0 після удару, pre 0..1 замах до нього
  // стійка, біг прямо чи вбік: перемикаємо із запасом, щоб на межі гравець не смикався між позами
  function frame(h, p, v, vx, vy, them) {
    const hit = p.swing > 0 || h.pre > 0, beat = () => Math.min(7, p.swing > 0 ? 3 + Math.floor((1 - p.swing) * 5) : Math.floor(h.pre * 3));
    if (h.turned) return hit ? 45 + beat() : 44; if (hit) return (p.kind === 'smash' ? 36 : p.kind === 'bh' ? 53 : 28) + beat();
    const now = performance.now(), ax = Math.abs(vx), ay = Math.abs(vy), was = h.mode || 0, run = v > (was ? .35 : .8), side = ax > ay * (was > 1 ? .45 : .8), mode = !run ? 0 : side ? ((vx > 0) !== them ? 2 : 3) : 1;
    if (mode !== was && now - (h.since || 0) > 140) { h.mode = mode; h.since = now; }
    return h.mode ? h.mode * 8 - 4 + ((Math.floor(h.ph / 6.283 * 8) % 8) + 8) % 8 : Math.floor(h.ph / 6.283 * 4 % 4);
  }
  // Гравці й м'яч живуть на двох власних шарах: один за сіткою, другий перед нею. Корт під ними не перемальовується
  const VB = [17, 138, 356, 466], TOP = 90, SHADE = typeof Path2D === 'undefined' ? null : [new Path2D('M-14 1Q4 -5 40 10Q48 16 36 16Q4 13 -14 4Z'), new Path2D('M-17 1.5a17 4 0 1 0 34 0a17 4 0 1 0 -34 0')];
  function layer(cv) {
    const g = cv.getContext('2d'); let k = 1, ox = 0, oy = 0, w = 0, h = 0;
    return {
      size(bw, bh) { const d = Math.min(2, root.devicePixelRatio || 1), s = Math.min(bw / VB[2], bh / VB[3]); w = Math.round(bw * d); h = Math.round((bh + TOP * 2) * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } k = s * d; ox = (bw - VB[2] * s) / 2 * d - VB[0] * k; oy = ((bh - VB[3] * s) / 2 + TOP) * d - VB[1] * k; g.imageSmoothingQuality = 'high'; },
      clear() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); },
      man(i, team, n, x, y, sx, sy) {
        g.setTransform(k * sx, 0, 0, k * sy, ox + x * k, oy + y * k); g.fillStyle = 'rgba(5,13,18,.3)'; g.fill(SHADE[0]); g.fillStyle = 'rgba(5,13,18,.45)'; g.fill(SHADE[1]);
        const im = load[src(i, team)]; if (im && im.complete && im.naturalWidth) g.drawImage(im, n % COLS * FW, Math.floor(n / COLS) * FH, FW, FH, -FW / 2 * U, -(FH - 26) * U, FW * U, FH * U);
      },
      ball(x, y, r, trail, smash, slice) {
        g.setTransform(k, 0, 0, k, ox, oy); if (trail.length > 1) { g.beginPath(); trail.forEach((t, i) => (i ? g.lineTo(t[0], t[1]) : g.moveTo(t[0], t[1]))); g.lineCap = g.lineJoin = 'round'; g.lineWidth = smash ? 9 : 5; g.globalAlpha = slice ? .8 : .45; g.strokeStyle = smash ? '#ea7352' : slice ? '#ffffff' : '#d9f24b'; g.stroke(); }
        g.globalAlpha = .2; g.fillStyle = '#e4fb55'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#dcf53f'; g.strokeStyle = '#1b260a'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
      }
    };
  }

  // ---------- живі частини корту ----------
  // c: оформлення корту з Courts.look
  let uid = 0; const seed = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const floor = (c) => { const id = 'k' + ++uid, all = pg([-5, 0], [5, 0], [5, 20], [-5, 20]), q = seed(7), a = at(0, 11, 0); let t = '';
    if (c.tex === 'glow') t = `<path d="${all}" fill="url(#${id}g)"/>`;
    if (c.tex === 'sand') for (let i = 0; i < 46; i++) { const p = at(-4.8 + q() * 9.6, .3 + q() * 19.4, 0); t += `<ellipse cx="${r(p.x)}" cy="${r(p.y)}" rx="${r((5 + q() * 14) * p.k)}" ry="${r((2 + q() * 5) * p.k)}" fill="#f0dfb8" opacity=".045"/>`; }
    if (c.tex === 'turf') t = `<path d="${all}" fill="url(#${id}t)"/>`;
    const [w, l] = { white: [2.2, '#fff'], bold: [3.4, '#fff'], cream: [3, '#fff0d2'] }[c.lines];
    return `<g style="pointer-events:none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".1"/><stop offset=".55" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".04"/></linearGradient><radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="${r(a.x)}" cy="${r(a.y)}" r="230"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient><pattern id="${id}t" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M.5 0v1.300" stroke="#fff" stroke-width=".5" opacity=".16"/><path d="M2 1.500v1.300" stroke="#000" stroke-width=".5" opacity=".2"/></pattern></defs><path d="${all}" fill="${c.seen}"/><path d="${all}" fill="url(#${id})"/>${t}<path d="${pg([-5, 0], [-4.200, 0], [-4.450, 20], [-5, 20]) + pg([-5, 0], [5, 0], [5, .8], [-5, .8])}" fill="#04101a" opacity=".22"/><path d="${ln([-5, 3], [5, 3]) + ln([-5, 17], [5, 17]) + ln([0, 3], [0, 17])}" stroke="${l}" stroke-width="${w}"/></g>`; };
  const bg = (c) => '<image href="arena-blue.webp" x="-140" y="-80" width="670" height="1080" style="pointer-events:none"/>' + floor(c);
  const NET = { black: ['#070b0e', .62, '#fff', '#fff', OUT], white: ['#fff', .2, '#fff', '#fff', '#e9eef0'], solid: ['#080e12', .88, '#9fb0b8', '#fff', OUT], lime: ['#070b0e', .7, '#d9f24b', '#d9f24b', '#d9f24b'], brand: ['#26160f', .78, '#caa98a', '#fff0d8', '#d9a441'], orange: ['#070b0e', .55, '#fff', '#ff8a4a', '#ff8a4a'] };
  const net = (c) => { const [f, o, m, t, p] = NET[c.net]; return `<path d="${pg([-5, 10], [5, 10], [5, 10, .9], [-5, 10, .9])}" fill="${f}" fill-opacity="${o}"/><path d="${grid((u, z) => [u, 10, z], -5, 5, .9, .3)}" stroke="${m}" stroke-width=".6" opacity=".45"/><path d="${ln([-5, 10, .95], [5, 10, .95])}" stroke="${t}" stroke-width="5.400"/>${c.net === 'brand' ? [-3.3, 0, 3.3].map((x) => { const q = at(x, 10, .95 * ZS); return `<text x="${r(q.x)}" y="${r(q.y + 1.5)}" text-anchor="middle" font-family="Oswald,Arial Narrow,sans-serif" font-weight="600" font-size="4.400" fill="#3a2015">КАПУЧИНО ПАДЕЛ</text>`; }).join('') : ''}<path d="${ln([0, 10], [0, 10, .9])}" stroke="${t}" stroke-width="2.600"/><path d="${ln([-5, 10], [-5, 10, 1.1]) + ln([5, 10], [5, 10, 1.1])}" stroke="${p}" stroke-width="4" stroke-linecap="round"/>`; };
  const near = `<path d="${pg([-5, 20], [5, 20], [5, 20, G], [-5, 20, G])}" fill="#cfe6f0" fill-opacity=".09"/><path d="${pg([-4.7, 20], [-3.3, 20], [-1.9, 20, G], [-3.3, 20, G]) + pg([-2.8, 20], [-2.5, 20], [-1.1, 20, G], [-1.4, 20, G]) + pg([2.2, 20], [3.1, 20], [4.5, 20, G], [3.6, 20, G])}" fill="#fff" opacity=".085"/><path d="${[-3, -1, 1, 3].map((x) => ln([x, 20], [x, 20, G])).join('')}" stroke="${HI}" stroke-width="1.100" opacity=".4"/><path id="glow" d="${pg([-5, 20], [5, 20], [5, 20, G], [-5, 20, G])}" fill="#fff" opacity="0"/><path d="${ln([-5, 20, G], [5, 20, G])}" stroke="${HI}" stroke-width="1.700" opacity=".9"/><path d="${ln([-5, 20], [5, 20]) + ln([-5, 20], [-5, 20, M]) + ln([5, 20], [5, 20, M])}" stroke="${OUT}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  // сітка обабіч спалахує й тремтить, коли в неї влучили
  const fence = [-5, 5].map((x) => `<path d="${grid((u, z) => [x, u + 0, z], 4, 16, M, .6)}"/>`).join('');
  const board = (t) => { const q = at(0, -1.2, .28 * ZS), y = r(q.y); return `<g font-family="Oswald,Arial Narrow,sans-serif" font-weight="600" fill="#dfe8ea" text-anchor="middle" style="pointer-events:none"><g font-size="9.500" letter-spacing="1"><text x="${r(q.x - 70)}" y="${y}">КАПУЧИНО</text><text id="led" x="${r(q.x)}" y="${y}">${t}</text><text x="${r(q.x + 70)}" y="${y}">ПАДЕЛ</text></g></g>`; };
  root.Look = { pr, inv, HW, body, frame, layer, load, bg, net, near, fence, board, SCALE: .63 };
})(typeof window !== 'undefined' ? window : globalThis);
