# svg -> webp: потрібні node, playwright і Pillow
import subprocess, os
from playwright.sync_api import sync_playwright
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); pages = {k: subprocess.check_output(['node', here + '/arena.js', k]).decode() for k in ('blue',)}  # покриття поверх фону малює public/look.js
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); c = b.new_page(viewport={'width': 670, 'height': 1080}, device_scale_factor=2.5)
    for k, svg in pages.items():
        c.set_content('<style>body{margin:0}svg{display:block}</style>' + svg); c.screenshot(path='/tmp/arena.png')
        Image.open('/tmp/arena.png').convert('RGB').save(here + f'/../public/arena-{k}.webp', quality=80, method=6)
