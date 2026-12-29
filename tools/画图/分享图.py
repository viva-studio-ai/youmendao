# 出分享图和图标：python3 tools/画图/分享图.py。用的是已经画好的首页那张画、滑油字和 web/icon.svg，要装 playwright。
# 出来三张：web/share.jpg（1200×630）、web/icon-32.png、web/apple-touch-icon.png（180）
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
WEB = Path(os.path.abspath(__file__)).parents[2] / 'web'
CARD = '''<!doctype html><meta charset="utf-8"><style>@font-face{font-family:L;src:url(字体/标题.woff2)}@font-face{font-family:N;src:url(字体/正文.woff2);font-weight:400 800}
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:url(图/homew_28_28.webp) 0 0/1440px auto;background-position:0 -150px;color:#12382d}
div{position:absolute;left:64px;top:52px}b{display:block;font:400 118px/1 L;color:#b63a26;letter-spacing:.04em}p{margin:22px 0 0;font:600 32px/1.5 N}</style><div><b>有门道</b><p>去不去，行不行<br>推门看看</p></div>'''
with sync_playwright() as p:
    b = p.chromium.launch(); page = WEB / '.分享图.html'; page.write_text(CARD, encoding='utf-8')
    try:
        g = b.new_page(viewport={'width': 1200, 'height': 630}); g.goto(page.as_uri()); g.evaluate('document.fonts.ready'); g.wait_for_timeout(500); g.screenshot(path=WEB / 'share.jpg', type='jpeg', quality=88)
    finally: page.unlink()
    for n, name in ((32, 'icon-32.png'), (180, 'apple-touch-icon.png')):
        g = b.new_page(viewport={'width': n, 'height': n}); g.goto((WEB / 'icon.svg').as_uri()); g.screenshot(path=WEB / name)
    b.close()
