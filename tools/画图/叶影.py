# 把叶影预先糊好存成一张透明图，网页只移动它，不实时算模糊
import re,os,asyncio
from playwright.async_api import async_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)))
G=open('叶影.svg').read()
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(); g=await b.new_page(viewport={'width':880,'height':680})
        await g.set_content(f'<body style="margin:0;background:transparent"><div style="width:800px;height:600px;margin:40px;filter:blur(10px);opacity:.17">{G}</div>')
        await g.screenshot(path='/tmp/cc_leaf.png',omit_background=True); await b.close()
asyncio.run(m())
from PIL import Image
Image.open('/tmp/cc_leaf.png').save('../../web/图/叶影.webp',quality=70,method=6); print(os.path.getsize('../../web/图/叶影.webp')//1024,'KB')
