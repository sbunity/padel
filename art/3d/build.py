# 3D-сторінка й спрайти гравців. Потрібні: npm i three esbuild (шлях у NM), playwright, Pillow
import subprocess, os, io, base64
from playwright.sync_api import sync_playwright
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); pub = here + '/../../public'; NM = os.environ.get('NM', '/tmp/t3/node_modules')
def pack(src, out): subprocess.check_call([NM + '/.bin/esbuild', here + '/' + src, '--bundle', '--minify', '--outfile=' + out, '--alias:three=' + NM + '/three', '--log-level=warning'])
pack('scene.js', pub + '/3d.js'); pack('sprites.js', '/tmp/sprites.js'); os.makedirs(pub + '/men', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_page()
    c.goto('about:blank'); c.set_content('<body></body>'); c.add_script_tag(path='/tmp/sprites.js')
    for kit in ('us', 'them'):
        for i in range(8):
            im = Image.open(io.BytesIO(base64.b64decode(c.evaluate('([i,k])=>sheet(i,k)', [i, kit]).split(',')[1]))); im.save(f'{pub}/men/{kit}{i}.webp', quality=82, method=6)
