// Вигляд: камера, персонажі, живі частини корту. Нерухома зала лежить у arena.webp (малює art/arena.js тією ж камерою)
(function (root) {
  const F = 815, TH = 48 * Math.PI / 180, H = 24, D = 14, CY = 428, c = Math.cos(TH), s = Math.sin(TH), Z20 = D * c + H * s, ZB = 1.7, ZS = 1.35; // камера дивиться згори й «сплющує» висоту, тож повертаємо її: стінам ZS, м'ячу разом із гравцями ZB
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
  function frame(h, p, v, vx, vy, them) {
    const hit = p.swing > 0 || h.pre > 0; let n;
    if (h.turned) n = hit ? 45 + Math.min(7, p.swing > 0 ? 3 + Math.floor((1 - p.swing) * 5) : Math.floor(h.pre * 3)) : 44;
    else if (hit) n = (p.kind === 'smash' ? 36 : p.kind === 'bh' ? 53 : 28) + Math.min(7, p.swing > 0 ? 3 + Math.floor((1 - p.swing) * 5) : Math.floor(h.pre * 3));
    else if (v > .5) { const side = Math.abs(vx) > Math.abs(vy) * .6, k = ((Math.floor(h.ph / 6.283 * 8) % 8) + 8) % 8; n = 4 + (side ? (vx > 0) !== them ? 8 : 16 : 0) + k; }
    else n = Math.floor(h.ph / 6.283 * 4 % 4);
    if (n !== h.n0) { h.n0 = n; h.sp.setAttribute('viewBox', box(n)); }
  }

  // ---------- живі частини корту ----------
  const bg = '<image href="arena.webp" x="-140" y="-80" width="670" height="1080" style="pointer-events:none"/>';
  const net = `<path d="${pg([-5, 10], [5, 10], [5, 10, .9], [-5, 10, .9])}" fill="#0a1418" fill-opacity=".45"/><path d="${grid((u, z) => [u, 10, z], -5, 5, .9, .3)}" stroke="#c4d2d8" stroke-width=".55" opacity=".4"/><path d="${ln([-5, 10, .92], [5, 10, .92])}" stroke="#f2f6f7" stroke-width="3.600"/><path d="${ln([0, 10], [0, 10, .9])}" stroke="#f2f6f7" stroke-width="2.200"/><path d="${ln([-5, 10], [-5, 10, 1.05]) + ln([5, 10], [5, 10, 1.05])}" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/>`;
  const near = `<path d="${pg([-5, 20], [5, 20], [5, 20, G], [-5, 20, G])}" fill="#cfe6f0" fill-opacity=".09"/><path d="${pg([-4.7, 20], [-3.3, 20], [-1.9, 20, G], [-3.3, 20, G]) + pg([-2.8, 20], [-2.5, 20], [-1.1, 20, G], [-1.4, 20, G]) + pg([2.2, 20], [3.1, 20], [4.5, 20, G], [3.6, 20, G])}" fill="#fff" opacity=".085"/><path d="${[-3, -1, 1, 3].map((x) => ln([x, 20], [x, 20, G])).join('')}" stroke="${HI}" stroke-width="1.100" opacity=".4"/><path id="glow" d="${pg([-5, 20], [5, 20], [5, 20, G], [-5, 20, G])}" fill="#fff" opacity="0"/><path d="${ln([-5, 20, G], [5, 20, G])}" stroke="${HI}" stroke-width="1.700" opacity=".9"/><path d="${ln([-5, 20], [5, 20]) + ln([-5, 20], [-5, 20, M]) + ln([5, 20], [5, 20, M])}" stroke="${OUT}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  // сітка обабіч спалахує й тремтить, коли в неї влучили
  const fence = [-5, 5].map((x) => `<path d="${grid((u, z) => [x, u + 0, z], 4, 16, M, .6)}"/>`).join('');
  const board = (t) => { const q = at(0, -1.2, .28 * ZS), y = r(q.y); return `<g font-family="Oswald,Arial Narrow,sans-serif" font-weight="600" fill="#dfe8ea" text-anchor="middle" style="pointer-events:none"><g font-size="9.500" letter-spacing="1"><text x="${r(q.x - 70)}" y="${y}">AMERICANO</text><text id="led" x="${r(q.x)}" y="${y}">${t}</text><text x="${r(q.x + 70)}" y="${y}">ПАДЕЛ</text></g></g>`; };
  root.Look = { pr, inv, HW, body, frame, load, bg, net, near, fence, board, SCALE: .63 };
})(typeof window !== 'undefined' ? window : globalThis);
