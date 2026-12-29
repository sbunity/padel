// Знімає 3D-гравців у спрайти для гри: аркуш на кожного (вигляд × форма). Кадри: 0-3 стійка, 4-27 біг (3 напрямки по 8), 28-35 удар, 36-43 смеш, 44-52 розворот до скла (стійка + удар), 53-60 удар зліва
import * as T from 'three';
import { makePlayer, runPose, idlePose, hitPose, apply } from './fig.js';
const W = 200, H = 246, COLS = 9, r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W * 2, H * 2); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.2;
const S = new T.Scene(); S.add(new T.HemisphereLight('#eef6ff', '#5a5250', 1.9)); const a = new T.DirectionalLight('#fff1dc', 2.7); a.position.set(-4, 6, 4); a.castShadow = true; S.add(a); const b = new T.DirectionalLight('#bfe0ff', 1.3); b.position.set(3, 4, -5); S.add(b); r.shadowMap.enabled = true; a.shadow.mapSize.set(1024, 1024); Object.assign(a.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -1 }); a.shadow.normalBias = .02;
// нахил камери як у грі, але трохи положистіший: інакше видно лише маківки. 1 м = 88 пікселів аркуша, ступні за 26 пікселів від низу
const PX = 88, TILT = 27 * Math.PI / 180, cam = new T.OrthographicCamera(-W / 2 / PX, W / 2 / PX, 0, 0, .1, 40); const up = Math.cos(TILT); cam.top = (H - 26) / PX; cam.bottom = -26 / PX; cam.position.set(0, Math.sin(TILT) * 10, Math.cos(TILT) * 10); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
window.sheet = (i, kit) => {
  const J = makePlayer(i, kit), base = kit === 'us' ? 0 : Math.PI, F = []; S.add(J.root); J.root.scale.y = 1 / up; // повертаємо зріст, який з'їдає нахил
  for (let k = 0; k < 4; k++) F.push([idlePose(k / 4 * 6.283), base]); for (const y of [0, -.95, .95]) for (let k = 0; k < 8; k++) F.push([runPose(k / 8 * 6.283), base + y]);
  for (const n of ['swing', 'smash']) for (let k = 0; k < 8; k++) F.push([hitPose(n, .12 + k / 7 * .82), base]); F.push([idlePose(0), base + Math.PI]); for (let k = 0; k < 8; k++) F.push([hitPose('swing', .12 + k / 7 * .82), base + Math.PI]);
  for (let k = 0; k < 8; k++) F.push([hitPose('bh', .12 + k / 7 * .82), base]);
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W * COLS; c.height = H * Math.ceil(F.length / COLS); g.imageSmoothingQuality = 'high';
  F.forEach(([p, y], n) => { apply(J, p); J.root.position.y *= 1 / up; J.root.rotation.y = y; r.render(S, cam); g.drawImage(r.domElement, n % COLS * W, Math.floor(n / COLS) * H, W, H); }); S.remove(J.root); return c.toDataURL('image/png');
};
