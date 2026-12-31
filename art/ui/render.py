# Картинки меню (public/ui): та сама 3D-зала, інші камери. Запуск: python3 art/ui/render.py <тека node_modules з three та esbuild>
# Камера court.webp і m0-m7.webp збігається з pq() у public/index.html: міняти лише разом.
import base64, http.server, functools, io, os, shutil, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright
from PIL import Image, ImageFilter
import numpy as np
root = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../..'); NM = os.path.abspath(sys.argv[1]); out = root + '/public/ui/'; os.makedirs(out, exist_ok=True)
D = tempfile.mkdtemp(); [shutil.copy(f'{root}/art/3d/{f}', D) for f in ('view.js', 'fig.js', 'quality.js', 'sprites.js')]; shutil.copy(root + '/art/ui/scene.js', D); shutil.copy(root + '/public/court.js', D)
v = open(D + '/view.js').read(); assert 'return { style, plates' in v; open(D + '/view.js', 'w').write(v.replace('return { style, plates', 'return { S, cam, r, walls, shade, style, plates'))
subprocess.run([NM + '/.bin/esbuild', D + '/scene.js', '--bundle', '--outfile=' + D + '/out.js', '--alias:three=' + NM + '/three', '--log-level=error'], check=True)
open(D + '/i.html', 'w').write('<body style="margin:0"><div id=g></div><script src="court.js"></script><script src="out.js"></script>')
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=D); H.log_message = lambda *a: None
sv = http.server.ThreadingHTTPServer(('127.0.0.1', 8798), H); threading.Thread(target=sv.serve_forever, daemon=True).start()
build = dict(w=1170, h=1290, court='0.0.0.1', cam=[0, 10.5, 16.5], at=[0, 0, .6], fov=40)
JOBS = {'a1': {'w': 780, 'h': 1688, 'cam': [1.6, 1.55, 9.2], 'at': [-0.4, 2.35, -6], 'fov': 64}, 'duo': {'w': 1000, 'h': 620, 'cam': [-5.2, 4.6, 13], 'at': [0.3, 0.4, 0.6], 'fov': 42, 'men': [{'id': 0, 'x': 2, 'y': 14.5}, {'id': 1, 'x': -2.2, 'y': 13}, {'id': 2, 'team': 1, 'x': -2.2, 'y': 5}, {'id': 4, 'team': 1, 'x': 2.4, 'y': 6}]}, 'cup3': {'w': 1000, 'h': 620, 'cam': [0, 15, 15], 'at': [0, 0, 1], 'fov': 42, 'court': '3.2.1.1', 'men': [{'id': 0, 'x': 2.2, 'y': 15}, {'id': 1, 'x': -2.4, 'y': 13}, {'id': 2, 'team': 1, 'x': -2.2, 'y': 4}, {'id': 4, 'team': 1, 'x': 2.4, 'y': 6}]}, 'h2': {'w': 780, 'h': 1688, 'cam': [-6.5, 7.5, 16], 'at': [0.6, 1.4, -1], 'fov': 58}}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--enable-unsafe-swiftshader']); c = b.new_page(); c.goto('http://127.0.0.1:8798/i.html')
    shot = lambda o: Image.open(io.BytesIO(base64.b64decode(c.evaluate('(o)=>new Promise(q=>requestAnimationFrame(()=>q(window.arena(o))))', o).split(',')[1]))).convert('RGB')
    save = lambda im, n, size: im.resize(size, Image.LANCZOS).save(out + n, quality=82, method=6)
    save(shot(JOBS['h2']), 'home.webp', (780, 1688)); save(shot(JOBS['duo']), 'duo.webp', (800, 496)); save(shot(JOBS['cup3']), 'cup.webp', (800, 496))
    shot(JOBS['a1']).resize((195, 422)).filter(ImageFilter.GaussianBlur(4)).save(out + 'bg.webp', quality=80, method=6)
    base = shot({**build, 'men': []}); save(base, 'court.webp', base.size); base = np.asarray(base).astype(int)
    for i in range(8):  # гравець окремо від корту, щоб кола лягали під ним
        im = shot({**build, 'men': [{'id': i, 'x': -2.2, 'y': 14.6}]}); a = np.asarray(im).astype(int); blue = (a[..., 2] > a[..., 0] * 1.55) & (a[..., 2] > 45)
        m = Image.fromarray(((np.abs(a - base).max(2) > 14) & ~blue).astype('uint8') * 255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
        im.putalpha(m); im.crop((282, 700, 396, 906)).save(out + f'm{i}.webp', quality=90, method=6)
