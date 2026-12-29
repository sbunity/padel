# Картинка для головного екрана: кадр тієї ж 3D-зали. Запуск: python3 art/3d/home.py (потрібні Chrome, playwright, Pillow)
import os, io, threading, functools, http.server
from playwright.sync_api import sync_playwright
from PIL import Image
pub = os.path.dirname(os.path.abspath(__file__)) + '/../../public'
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=pub); H.log_message = lambda *a: None
sv = http.server.ThreadingHTTPServer(('127.0.0.1', 8798), H); threading.Thread(target=sv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    c = b.new_page(viewport={'width': 640, 'height': 568}, device_scale_factor=2); c.goto('http://127.0.0.1:8798/icon.svg'); c.goto('http://127.0.0.1:8798/3d.html'); c.wait_for_timeout(1500); c.set_content('<body style="margin:0;overflow:hidden"><div id="g"></div></body>'); c.add_script_tag(path=pub + '/3d.js')
    c.evaluate('''() => { const v = View3D.create(document.getElementById('g'), { phi: 1.12 }); v.style({ hex: '#1c56a0', tex: 'sand', net: 'black', lines: 'bold' }); v.resize(640, 568, { left: 20, right: 620, top: 190, bottom: 720 }); v.squad([[0, 0], [1, 0], [2, 1], [4, 1]]);
      const a = (x, y, o = {}) => ({ x, y, v: 0, vx: 0, vy: 0, ph: 1, pre: 0, swing: 0, kind: 'swing', rot: 0, ...o }); const s = { men: [a(2.2, 13.2, { swing: .8 }), a(-2.6, 12.6, { v: 4, vx: 3, vy: -2, ph: 2 }), a(-2.3, 5.4), a(2.5, 6.6, { v: 4, vx: -3, vy: 2, ph: 4 })], ball: { x: 1.2, y: 10.6, z: 1.9 }, fly: false, smash: false, rattle: 0, shake: 0 }; for (let i = 0; i < 60; i++) v.update(.05, s); v.marks({}); v.render(0); }''')
    Image.open(io.BytesIO(c.screenshot())).convert('RGB').resize((960, 852), Image.LANCZOS).save(pub + '/home.webp', quality=84, method=6)
