# 渲染/*.png -> ../图/*.webp，并裁出门的小图
import os,glob
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
os.chdir(os.path.dirname(os.path.abspath(__file__))); os.makedirs('../../web/图',exist_ok=True)
def one(f):
    n=os.path.basename(f)[:-4]
    if n.startswith(('t_','字_','试_')): return
    o='../../web/图/'+n+'.webp'
    if n not in('ask_084','ask_038') and not(os.path.exists(o) and os.path.getmtime(o)>=os.path.getmtime(f)): Image.open(f).convert('RGB').save(o,quality=84 if n.startswith(('home','座位')) else 80,method=5)
def safe(f):
    try: one(f)
    except Exception as e: print('跳过',f,e)
with ThreadPoolExecutor(4) as p: list(p.map(safe,glob.glob('渲染/*.png')))
for a,b in(('mj_084','门-开'),('mj_038','门-半'),('mj_000','门-关'),('ask_084','蓝门-开'),('ask_038','蓝门-半'),('ask_000','蓝门-关')):
    f=f'渲染/{a}.png'
    if os.path.exists(f): Image.open(f).convert('RGB').crop((366,190,780,1030)).save(f'../../web/图/{b}.webp',quality=84,method=5)
print(sum(os.path.getsize(x) for x in glob.glob('../../web/图/*'))//1024,'KB')
