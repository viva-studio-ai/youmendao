# 蓝门缺的角度，从同一角度的红门换颜色得来，不用重新渲染：python3 tools/画图/红门换蓝门.py 渲染文件夹
# 红、蓝两套画面的几何一样，只差门漆和天色。拿两边都有的角度（关着、半开、全开）学出颜色怎么换，再用到别的角度上。
import os, sys
import numpy as np
from PIL import Image, ImageFilter
D = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web/图')
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - .055)
def load(n): return lin(np.asarray(Image.open(f'{D}/{n}.png').convert('RGB'), float) / 255)
def paint(x):      # 有多少是红漆：红远多于绿和蓝。边缘是半红半墙，取中间值，换完才没有毛边
    r, g, b = x[..., 0], x[..., 1], x[..., 2]; m = np.clip((r / (g + b + 1e-4) - 1.15) / .9, 0, 1)
    return m * np.clip((r - .02) / .03, 0, 1)
def feat(x):       # 颜色的一次和二次项
    r, g, b = x[..., 0], x[..., 1], x[..., 2]; return np.stack([r, g, b, r * r, g * g, b * b, r * g, g * b, r * b, np.sqrt(np.clip(r, 0, 1)), np.sqrt(np.clip(g, 0, 1)), np.sqrt(np.clip(b, 0, 1)), np.ones_like(r)], -1)
def learn(pairs, want):
    A, B = [], []
    for a, b in pairs:
        x, y = load(a), load(b); m = paint(x); k = (m > .97) if want else (m < .03); A.append(feat(x)[k][::7]); B.append(y[k][::7])
    A, B = np.concatenate(A), np.concatenate(B); W = np.linalg.lstsq(A.T @ A + 1e-3 * np.eye(A.shape[1]), A.T @ B, rcond=None)[0]; return W
def turn(n, wd, ww):
    x = load(n); m = paint(x)[..., None]; f = feat(x); return np.clip(f @ wd * m + f @ ww * (1 - m), 0, 1)
def save(a, n): Image.fromarray((np.clip(srgb(a), 0, 1) * 255 + .5).astype('uint8')).save(f'{OUT}/{n}.webp', quality=80, method=5)
err = lambda a, b: np.abs(srgb(a) - srgb(b)).mean() * 255
if __name__ == '__main__':
    P = [('mj_038', 'ask_038'), ('mj_084', 'ask_084'), ('mj_000', 'ask_000')]
    wd, ww = learn(P, True), learn(P, False)
    for a, b in P + [('mjw_000', 'askw_000')]: e = turn(a, wd, ww); print(a, '换完跟真渲的平均差', round(err(e, load(b)), 2), '（满分 255）')
    if '--试' in sys.argv: sys.exit()
    for t in ('048', '058', '067', '075'): save(turn('mj_' + t, wd, ww), 'ask_' + t)
    for t in ('038', '054', '070', '084'): save(turn('mjw_' + t, wd, ww), 'askw_' + t)
    for t in ('038', '084'): Image.open(f'{D}/ask_{t}.png').convert('RGB').save(f'{OUT}/ask_{t}.webp', quality=80, method=5)
