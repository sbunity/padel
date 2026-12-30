// 3D-гравець: гладкі форми на суглобах. Метри, зріст 1.8. Дивиться вздовж -z (до сітки, якщо стоїть унизу)
import * as T from 'three';
export const LOOK = [
  { skin: '#dba27c', hair: '#2a1a13' }, { skin: '#cf9367', hair: '#7d4522', w: 1 }, { skin: '#a56a45', hair: '#15100e', beard: 1 }, { skin: '#dda680', hair: '#6d4a2c', band: 1 },
  { skin: '#e6b795', hair: '#a8431f', w: 1, band: 1 }, { skin: '#b57d56', hair: '#1b1411', beard: 1, band: 1 }, { skin: '#d99e78', hair: '#3a2214', w: 1 }, { skin: '#e2b08c', hair: '#cfa24e' }];
export const KIT = { us: { shirt: '#d8482f', trim: '#ffe9d2', shorts: '#1b2329', shoe: '#f4f4f0', sole: '#d8482f', racket: '#f2b233', ink: '#fff7ea' }, them: { shirt: '#eef1f1', trim: '#2f8fa8', shorts: '#234257', shoe: '#f4f4f0', sole: '#2f8fa8', racket: '#38a7c2', ink: '#1f3c4e' } };
const V = (x, y) => new T.Vector2(x, y);
export function makePlayer(i, kit, num = i + 1) {
  const L = LOOK[i], K = KIT[kit], w = L.w, mat = (c, r = .75, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const skin = mat(L.skin, .62), shirt = mat(K.shirt, .85), shorts = mat(K.shorts, .9), trim = mat(K.trim, .8), hair = mat(L.hair, .7), shoe = mat(K.shoe, .55), sole = mat(K.sole, .6), dark = mat('#1b1513', .5), sock = mat('#f3f3ee', .95);
  const add = (p, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  const grp = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; }, ball = (r) => new T.SphereGeometry(r, 24, 18), lathe = (pts) => new T.LatheGeometry(new T.SplineCurve(pts.map(([r, y]) => V(r, y))).getPoints(26), 28);
  const root = new T.Group(), hips = grp(root, 0, .93), J = { root, hips };
  // таз і тулуб
  add(hips, ball(.155), shorts, 0, .0, 0, w ? 1.02 : 1.05, .78, .8);
  const spine = J.spine = grp(hips, 0, .07), W = w ? .9 : 1;
  add(spine, lathe([[.0, -.06], [.13, -.055], [.142 * (w ? .97 : 1), 0], [.133 * W, .1], [.15 * W, .22], [.172 * W, .33], [.165 * W, .41], [.1, .475], [.0, .49]]), shirt, 0, 0, 0, 1.06, 1, .7);
  if (w) for (const s of [-1, 1]) add(spine, ball(.066), shirt, s * .055, .29, -.052, 1.05, 1, .8);
  else for (const s of [-1, 1]) add(spine, ball(.1), shirt, s * .062, .33, -.028, 1.02, .8, .72);
  add(spine, new T.TorusGeometry(.066, .012, 10, 28), trim, 0, .468, -.004, 1.08, .92, 1).rotation.x = Math.PI / 2 - .12;
  // номер на спині й спереду
  if (typeof document !== 'undefined') for (const f of [1, -1]) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.font = '700 108px Oswald, Arial Narrow, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = K.ink; g.fillText(num, 64, 70); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const s = f > 0 ? 1 : .62, geo = new T.CylinderGeometry(.185 * W, .165 * W, .2 * s, 20, 1, true, -.62 * s, 1.24 * s); const o = new T.Mesh(geo, new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 })); o.position.set(0, f > 0 ? .27 : .3, f > 0 ? .0 : -.035); o.scale.set(1.06, 1, .73); if (f < 0) o.rotation.y = Math.PI; o.renderOrder = 1; spine.add(o); }
  // шия й голова
  add(spine, new T.CylinderGeometry(.05, .062, .13, 18), skin, 0, .515, 0); const head = J.head = grp(spine, 0, .575);
  add(head, ball(.108), skin, 0, .1, .004, .92, 1.08, 1); add(head, ball(.078), skin, 0, .028, -.03, .9, .72, .86); for (const s of [-1, 1]) add(head, ball(.024), skin, s * .101, .075, .01, .5, 1.05, .8);
  add(head, ball(.017), skin, 0, .07, -.108, .85, 1.1, 1.1); for (const s of [-1, 1]) { add(head, ball(.0135), mat('#ffffff', .3), s * .038, .098, -.094, 1.15, .8, .6); add(head, ball(.0085), dark, s * .037, .098, -.1015, 1, 1, .6); add(head, new T.CapsuleGeometry(.0055, .026, 4, 8), hair, s * .038, .127, -.096).rotation.z = Math.PI / 2 + s * .14; }
  add(head, new T.CapsuleGeometry(.0045, .026, 4, 8), mat('#8f4a3c', .6), 0, .03, -.094).rotation.z = Math.PI / 2;
  const cap = add(head, new T.SphereGeometry(.117, 28, 18, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, .108, .012, .95, 1.03, 1.02); cap.rotation.x = .42; add(head, ball(.112), hair, 0, .095, .03, .93, .98, .88);
  if (!w) add(head, ball(.07), hair, 0, .19, -.045, 1.15, .5, .8); else { add(head, ball(.075), hair, 0, .185, -.03, 1.3, .5, .95); const tail = J.tail = grp(head, 0, .15, .115); add(tail, ball(.03), trim, 0, 0, 0); add(tail, lathe([[0, .01], [.034, -.02], [.047, -.1], [.034, -.2], [0, -.27]]), hair, 0, 0, .02); }
  if (L.beard) { add(head, new T.SphereGeometry(.083, 24, 16, 0, Math.PI * 2, Math.PI * .42, Math.PI * .58), hair, 0, .036, -.028, .93, .84, .93); add(head, new T.CapsuleGeometry(.007, .034, 4, 8), hair, 0, .047, -.105).rotation.z = Math.PI / 2; }
  if (L.band) { const b = add(head, new T.CylinderGeometry(.117, .115, .032, 28, 1, true), trim, 0, .148, .006, .93, 1, 1.02); b.rotation.x = .12; b.material.side = T.DoubleSide; }
  // руки: плече, лікоть, кисть
  const taper = (a, b, l) => { const g = new T.CylinderGeometry(a, b, l, 18); g.translate(0, -l / 2, 0); return g; }, aw = w ? .82 : 1;
  for (const s of [-1, 1]) {
    const sh = grp(spine, s * .188 * W, .4, 0), el = grp(sh, 0, -.275, 0), wr = grp(el, 0, -.245, 0); J[s > 0 ? 'sR' : 'sL'] = sh; J[s > 0 ? 'eR' : 'eL'] = el; J[s > 0 ? 'wR' : 'wL'] = wr;
    add(sh, ball(.067 * aw), shirt, 0, 0, 0, 1, 1, 1.04); add(spine, ball(.088 * aw), shirt, s * .135 * W, .385, 0, 1.15, .74, .9); add(sh, taper(.066 * aw, .062 * aw, .14), shirt); add(sh, new T.CylinderGeometry(.0635 * aw, .0635 * aw, .014, 18), trim, 0, -.137, 0); add(sh, taper(.05 * aw, .041 * aw, .275), skin); add(sh, ball(.052 * aw), skin, 0, -.17, -.006, 1, 1.35, 1);
    add(el, ball(.0412 * aw), skin); add(el, lathe([[.0, .02], [.04 * aw, 0], [.046 * aw, -.06], [.036 * aw, -.15], [.026 * aw, -.24], [0, -.25]]), skin); if (s > 0 || L.band) add(el, new T.CylinderGeometry(.034 * aw, .032 * aw, .055, 18), trim, 0, -.195, 0);
    add(wr, ball(.036), skin, 0, -.035, 0, .82, 1.15, 1); add(wr, new T.CapsuleGeometry(.0125, .035, 5, 10), skin, -s * .026, -.03, -.022).rotation.x = .5; for (let k = 0; k < 4; k++) add(wr, new T.CapsuleGeometry(.0115, .022, 5, 10), skin, s * .012, -.056 + Math.abs(k - 1.5) * .003, -.027 + k * .018);
  }
  // ракетка для паделу
  { const r = J.racket = grp(J.wR, 0, -.045, -.0), sp = new T.Shape(); sp.moveTo(-.022, 0); sp.bezierCurveTo(-.05, .045, -.125, .07, -.128, .17); sp.bezierCurveTo(-.13, .275, -.07, .315, 0, .315); sp.bezierCurveTo(.07, .315, .13, .275, .128, .17); sp.bezierCurveTo(.125, .07, .05, .045, .022, 0); sp.closePath();
    for (let y = 0; y < 5; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x * .034, (y - 2) * .034) < .078) { const h = new T.Path(); h.absarc(x * .034, .17 + (y - 2) * .034, .0085, 0, 7, false); sp.holes.push(h); }
    const face = new T.ExtrudeGeometry(sp, { depth: .024, bevelEnabled: true, bevelSize: .007, bevelThickness: .006, bevelSegments: 3, curveSegments: 10 }); face.translate(0, .1, -.012); add(r, face, mat(K.racket, .4)); add(r, new T.CylinderGeometry(.0165, .0185, .15, 16), dark, 0, .035, 0); const rim = new T.TorusGeometry(.13, .009, 8, 40); add(r, rim, dark, 0, .285, 0, 1, 1.13, 1.6); r.rotation.x = -Math.PI / 2 - .5; }
  // ноги
  const lw = w ? .93 : 1;
  for (const s of [-1, 1]) {
    const hp = grp(hips, s * .088, -.03, 0), kn = grp(hp, 0, -.42, 0), an = grp(kn, 0, -.4, 0); J[s > 0 ? 'hR' : 'hL'] = hp; J[s > 0 ? 'kR' : 'kL'] = kn; J[s > 0 ? 'aR' : 'aL'] = an;
    add(hp, lathe([[0, .05], [.082 * lw, .02], [.086 * lw, -.08], [.07 * lw, -.25], [.052 * lw, -.41], [0, -.43]]), skin); add(hp, ball(.099), shorts, 0, .0, 0, 1, .95, 1); const sl = w ? .2 : .27; add(hp, new T.CylinderGeometry(.097, .108, sl, 24, 1, true), shorts, 0, -sl / 2 + .02, 0); add(hp, new T.CylinderGeometry(.109, .109, .013, 24, 1, true), trim, 0, -sl + .028, 0); hp.children.forEach((o) => (o.material === shorts ? (o.material.side = T.DoubleSide) : 0));
    add(kn, ball(.0505 * lw), skin, 0, 0, -.004, 1, 1.25, 1.04); add(kn, lathe([[0, .02], [.05 * lw, 0], [.052 * lw, -.06], [.06 * lw, -.13], [.045 * lw, -.25], [.032, -.37], [0, -.4]]), skin, 0, 0, .008, 1, 1, 1.08); add(kn, new T.CylinderGeometry(.043, .038, .13, 18), sock, 0, -.315, .006); add(kn, new T.CylinderGeometry(.0445, .0435, .014, 18), trim, 0, -.262, .006);
    add(an, ball(.047), shoe, 0, -.035, .018, .95, 1, 1.1); add(an, ball(.05), shoe, 0, -.052, -.085, .92, .74, 1.9); add(an, new T.CapsuleGeometry(.047, .165, 6, 16), sole, 0, -.083, -.055, 1, 1, .36).rotation.x = Math.PI / 2; add(an, new T.BoxGeometry(.045, .008, .06), trim, 0, -.012, -.075).rotation.x = .28;
  }
  J.root.userData = J; return J;
}
// ---------- рухи: кути суглобів, між ними плавно ----------
const D = Math.PI / 180, Z = { y: 0, sp: [0, 0, 0], hd: [0, 0, 0], sR: [0, 0, 0], eR: [0, 0, 0], wR: [0, 0, 0], sL: [0, 0, 0], eL: [0, 0, 0], hR: [0, 0, 0], kR: [0, 0, 0], hL: [0, 0, 0], kL: [0, 0, 0], yaw: 0 };
export const P = {
  ready: { y: -.075, sp: [-16, 0, 0], hd: [10, 0, 0], sR: [28, 0, 16], eR: [78, 0, 0], wR: [0, -20, -14], sL: [34, 0, -14], eL: [82, 0, 26], hR: [30, 0, 9], kR: [-48, 0, 0], hL: [30, 0, -9], kL: [-48, 0, 0] },
  back: { y: -.09, sp: [-8, -52, 0], hd: [4, 40, 0], sR: [-34, 0, 58], eR: [58, 0, 0], wR: [-10, 0, 0], sL: [58, 0, -18], eL: [34, 0, 0], hR: [22, -24, 14], kR: [-44, 0, 0], hL: [36, -12, -12], kL: [-44, 0, 0] },
  hit: { y: -.06, sp: [-14, 12, 0], hd: [6, -8, 0], sR: [62, 0, 34], eR: [22, 0, 0], wR: [-14, 0, 0], sL: [18, 0, -34], eL: [52, 0, 0], hR: [8, -8, 10], kR: [-34, 0, 0], hL: [42, 0, -8], kL: [-40, 0, 0] },
  thru: { y: -.05, sp: [-10, 46, 0], hd: [4, -34, 0], sR: [112, 0, -34], eR: [74, 0, 0], wR: [0, 0, 0], sL: [-8, 0, -30], eL: [46, 0, 0], hR: [-6, 0, 10], kR: [-46, 0, 0], hL: [34, 0, -6], kL: [-30, 0, 0] },
  bback: { y: -.09, sp: [-12, 54, 0], hd: [6, -42, 0], sR: [44, 0, -50], eR: [58, 0, 0], wR: [-10, 0, 0], sL: [40, 0, -4], eL: [84, 0, 20], hR: [36, 14, 12], kR: [-46, 0, 0], hL: [20, 22, -12], kL: [-42, 0, 0] },
  bhit: { y: -.06, sp: [-14, 14, 0], hd: [8, -10, 0], sR: [64, 0, -6], eR: [18, 0, 0], wR: [-12, 0, 0], sL: [-14, 0, -26], eL: [48, 0, 0], hR: [42, 0, 8], kR: [-42, 0, 0], hL: [6, 0, -10], kL: [-32, 0, 0] },
  bthru: { y: -.05, sp: [-8, -24, 0], hd: [4, 18, 0], sR: [82, 0, 66], eR: [22, 0, 0], wR: [0, 0, 0], sL: [-26, 0, -34], eL: [40, 0, 0], hR: [34, 0, 6], kR: [-30, 0, 0], hL: [-6, 0, -10], kL: [-44, 0, 0] },
  up: { y: -.03, sp: [12, -36, 0], hd: [22, 26, 0], sR: [70, 0, 92], eR: [104, 0, 0], wR: [-24, 0, 0], sL: [152, 0, -12], eL: [12, 0, 0], hR: [6, -18, 10], kR: [-34, 0, 0], hL: [26, 0, -8], kL: [-24, 0, 0] },
  top: { y: .05, sp: [-6, 8, -6], hd: [14, -4, 0], sR: [168, 0, 12], eR: [12, 0, 0], wR: [-6, 0, 0], sL: [50, 0, -26], eL: [70, 0, 0], hR: [-12, 0, 6], kR: [-20, 0, 0], hL: [22, 0, -8], kL: [-14, 0, 0] },
  down: { y: -.07, sp: [-34, 34, 0], hd: [14, -24, 0], sR: [64, 0, -30], eR: [34, 0, 0], wR: [-20, 0, 0], sL: [6, 0, -34], eL: [62, 0, 0], hR: [-10, 0, 8], kR: [-40, 0, 0], hL: [44, 0, -6], kL: [-46, 0, 0] } };
const SEQ = { bh: [[0, 'ready'], [.26, 'bback'], [.5, 'bhit'], [.72, 'bthru'], [1, 'ready']], swing: [[0, 'ready'], [.26, 'back'], [.5, 'hit'], [.72, 'thru'], [1, 'ready']], smash: [[0, 'ready'], [.28, 'up'], [.5, 'top'], [.7, 'down'], [1, 'ready']] };
const mixp = (a, b, k) => { const o = {}; for (const n in Z) { const A = a[n] ?? Z[n], B = b[n] ?? Z[n]; o[n] = Array.isArray(A) ? A.map((v, i) => v + (B[i] - v) * k) : A + (B - A) * k; } return o; }, ease = (k) => k * k * (3 - 2 * k);
export function runPose(ph, v = 1) { const S = Math.sin(ph), c = Math.cos(ph), leg = (q) => { const s = Math.sin(q), kn = Math.max(0, Math.cos(q)); return [[s * 46 + 12, 0, 0], [-18 - kn * 78 - Math.max(0, s) * 26, 0, 0]]; }, R = leg(ph), L = leg(ph + Math.PI); return mixp(P.ready, { y: -.045 + Math.abs(c) * .045, sp: [-19, S * 13, 0], hd: [12, -S * 11, 0], sR: [22 - S * 40, 0, 15], eR: [84, 0, 0], wR: [0, -14, -10], sL: [16 + S * 46, 0, -10], eL: [88, 0, 14], hR: [R[0][0], 0, 3], kR: R[1], hL: [L[0][0], 0, -3], kL: L[1] }, v); }
export function idlePose(t) { const s = Math.sin(t); return mixp(P.ready, { ...P.ready, y: -.09, sp: [-18, 0, 0], eR: [82, 0, 0], eL: [86, 0, 26], kR: [-53, 0, 0], kL: [-53, 0, 0], hR: [33, 0, 9], hL: [33, 0, -9] }, s * .5 + .5); }
export function hitPose(name, u) { const q = SEQ[name]; let i = 0; while (i < q.length - 2 && u > q[i + 1][0]) i++; return mixp(P[q[i][1]], P[q[i + 1][1]], ease(Math.min(1, Math.max(0, (u - q[i][0]) / (q[i + 1][0] - q[i][0]))))); }
export const blend = mixp;
export function apply(J, p) {
  const set = (g, a) => g && g.rotation.set(a[0] * D, a[1] * D, a[2] * D, 'YXZ');
  J.hips.position.y = .93 + p.y; set(J.spine, p.sp); set(J.head, p.hd); set(J.sR, p.sR); set(J.eR, p.eR); set(J.wR, p.wR); set(J.sL, p.sL); set(J.eL, p.eL); set(J.hR, p.hR); set(J.kR, p.kR); set(J.hL, p.hL); set(J.kL, p.kL);
  // стопи паралельно підлозі, найнижча торкається землі
  J.aR.rotation.x = -(p.hR[0] + p.kR[0]) * D * .85; J.aL.rotation.x = -(p.hL[0] + p.kL[0]) * D * .85; if (J.tail) J.tail.rotation.x = -.25 - p.sp[0] * D * .8;
  const low = Math.min(...['R', 'L'].map((s) => { const h = p['h' + s][0] * D, k = h + p['k' + s][0] * D; return -.03 - .42 * Math.cos(h) - .4 * Math.cos(k); })); J.root.position.y = Math.max(0, -(J.hips.position.y + low - .094)) + (p.y > 0 ? 0 : -Math.max(0, J.hips.position.y + low - .094));
}
// ---------- емоції між розіграшами: [секунда, поза] ----------
const S1 = { hR: [16, 0, 9], kR: [-24, 0, 0], hL: [16, 0, -9], kL: [-24, 0, 0] }; // стоїть майже рівно
const E = {
  crouch: { ...P.ready, y: -.16, sp: [-34, 0, 0], hd: [6, 0, 0], sR: [30, 0, 30], eR: [96, 0, 0], sL: [24, 0, -30], eL: [118, 0, 0], hR: [52, 0, 10], kR: [-92, 0, 0], hL: [52, 0, -10], kL: [-92, 0, 0] },
  leap: { y: .3, sp: [12, 0, 0], hd: [20, 0, 0], sR: [172, 0, 24], eR: [14, 0, 0], sL: [112, 0, -36], eL: [100, 0, 0], hR: [6, 0, 12], kR: [-52, 0, 0], hL: [34, 0, -12], kL: [-78, 0, 0] },
  fistA: { ...S1, y: -.03, sp: [6, 10, 0], hd: [10, 0, 0], sR: [24, 0, 40], eR: [70, 0, 0], sL: [88, 0, -34], eL: [122, 0, 0] },
  fistB: { ...S1, y: -.12, sp: [-24, -8, 0], hd: [4, 0, 0], sR: [10, 0, 46], eR: [84, 0, 0], sL: [18, 0, -34], eL: [118, 0, 0], hR: [40, 0, 11], kR: [-66, 0, 0], hL: [40, 0, -11], kL: [-66, 0, 0] },
  heart: { ...S1, y: -.02, sp: [4, 0, 0], hd: [10, 0, 0], sR: [6, 0, 142], eR: [0, 0, 78], sL: [6, 0, -142], eL: [0, 0, -78] },
  heartB: { ...S1, y: -.02, sp: [4, 0, 9], hd: [10, 0, 8], sR: [6, 0, 146], eR: [0, 0, 74], sL: [6, 0, -138], eL: [0, 0, -82] },
  clapO: { ...S1, y: -.03, sp: [-6, 0, 0], hd: [4, 0, 0], sR: [74, 0, 6], eR: [52, 0, -34], wR: [0, 0, 0], sL: [74, 0, -52], eL: [44, 0, 20] },
  clapC: { ...S1, y: -.05, sp: [-10, 0, 0], hd: [10, 0, 0], sR: [70, 0, 2], eR: [54, 0, -38], wR: [0, 0, 0], sL: [70, 0, -2], eL: [50, 0, 36] },
  over: { y: .02, sp: [22, 0, 0], hd: [8, 0, 0], sR: [196, 0, 14], eR: [48, 0, 0], sL: [184, 0, -14], eL: [54, 0, 0], hR: [8, 0, 10], kR: [-20, 0, 0], hL: [14, 0, -10], kL: [-24, 0, 0] },
  slam: { y: -.22, sp: [-62, 0, 0], hd: [18, 0, 0], sR: [62, 0, 4], eR: [6, 0, 0], sL: [54, 0, -8], eL: [14, 0, 0], hR: [58, 0, 12], kR: [-86, 0, 0], hL: [54, 0, -12], kL: [-84, 0, 0] },
  after: { ...S1, y: -.06, sp: [-26, 0, 0], hd: [-12, 0, 0], sR: [56, 0, 12], eR: [42, 0, 0], sL: [8, 0, -22], eL: [28, 0, 0], hR: [26, 0, 10], kR: [-40, 0, 0], hL: [26, 0, -10], kL: [-40, 0, 0] },
  windup: { y: -.08, sp: [16, -48, 0], hd: [8, 36, 0], sR: [120, 0, 74], eR: [78, 0, 0], sL: [86, 0, -20], eL: [14, 0, 0], hR: [-10, -20, 12], kR: [-40, 0, 0], hL: [46, 0, -8], kL: [-34, 0, 0] },
  fling: { y: -.08, sp: [-36, 36, 0], hd: [18, -26, 0], sR: [92, 0, -14], eR: [6, 0, 0], sL: [-20, 0, -40], eL: [36, 0, 0], hR: [-22, 0, 10], kR: [-34, 0, 0], hL: [58, 0, -8], kL: [-58, 0, 0] },
  head: { ...S1, y: -.04, sp: [8, 0, 0], hd: [-6, 0, 0], sR: [120, 0, 62], eR: [128, 0, -30], sL: [120, 0, -62], eL: [128, 0, 30] },
  what: { ...S1, y: -.04, sp: [6, 0, 0], hd: [10, 0, 0], sR: [34, 0, 66], eR: [52, 0, 26], sL: [34, 0, -66], eL: [52, 0, -26] },
  hipsA: { ...S1, y: 0, sp: [4, 0, 4], hd: [-2, 24, 0], sR: [-4, 0, 50], eR: [6, 0, -96], wR: [0, -90, 0], sL: [-4, 0, -50], eL: [6, 0, 96], hR: [4, 0, 12], kR: [-8, 0, 0], hL: [6, 0, -14], kL: [-14, 0, 0] },
  hipsB: { ...S1, y: 0, sp: [4, 0, 4], hd: [-10, -24, 0], sR: [-4, 0, 50], eR: [6, 0, -96], wR: [0, -90, 0], sL: [-4, 0, -50], eL: [6, 0, 96], hR: [4, 0, 12], kR: [-8, 0, 0], hL: [6, 0, -14], kL: [-14, 0, 0] } };
// turn: куди повернутись (0 до сітки, 1 обличчям до камери, 'mate' до напарника)
export const EMO = {
  vamos: { turn: .8, end: 1.9, k: [[0, 'crouch'], [.16, 'crouch'], [.36, 'leap'], [.52, 'leap'], [.72, 'fistB'], [.9, 'fistA'], [1.06, 'fistB'], [1.24, 'fistA'], [1.4, 'fistB'], [1.9, 'fistB']] },
  heart: { turn: 'mate', end: 1.9, k: [[0, 'clapC'], [.3, 'heart'], [.7, 'heartB'], [1.1, 'heart'], [1.5, 'heartB'], [1.9, 'heart']] },
  clap: { turn: 0, end: 1.8, k: [[0, 'clapO'], [.2, 'clapO'], ...[0, 1, 2, 3, 4].flatMap((i) => [[.32 + i * .28, 'clapC'], [.46 + i * .28, 'clapO']]), [1.8, 'clapO']] },
  slam: { turn: .6, end: 1.9, k: [[0, 'over'], [.34, 'over'], [.5, 'slam'], [.66, 'slam'], [1.12, 'after'], [1.9, 'after']] },
  net: { turn: 0, end: 2.4, k: [[0, 'windup'], [.34, 'windup'], [.5, 'fling'], [.8, 'fling'], [1.15, 'head'], [2.1, 'head'], [2.4, 'after']] },
  hips: { turn: .8, end: 2.1, k: [[0, 'what'], [.2, 'what'], [.62, 'what'], [.86, 'hipsA'], [1.12, 'hipsB'], [1.38, 'hipsA'], [1.64, 'hipsB'], [2.1, 'hipsA']] } };
export function emoPose(name, t) { const q = EMO[name].k; let i = 0; while (i < q.length - 2 && t > q[i + 1][0]) i++; return mixp(E[q[i][1]], E[q[i + 1][1]], ease(Math.min(1, Math.max(0, (t - q[i][0]) / (q[i + 1][0] - q[i][0]))))); }
