# 只留网页会出现的字，缩小字体。改了页面文字、答案或城市以后重跑：python3 tools/字体/裁字体.py
# 后面可以跟别的文件（从仓库根目录算），里面的字也一起收
# 要先装 fonttools 和 brotli（都是 MIT），并把三个原字体放进 tools/字体/原件/（Google Fonts 公开仓库里下载，许可证在 web/字体/）
import io, json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../web/字体')
JOBS = [('标题', 'wdxllubrifontsc_WDXLLubrifontSC-Regular.ttf', {}), ('正文', 'notosanssc_NotoSansSC[wght].ttf', {'wght': (400, 800)}), ('古书', 'notoserifsc_NotoSerifSC[wght].ttf', {'wght': 600})]
def cut(job):
    (name, src, ax), chars = job
    f = TTFont(os.path.join(HERE, '原件', src)); lack = [c for c in chars if ord(c) not in f.getBestCmap()]
    o = subset.Options(); o.layout_features = ['kern', 'liga', 'locl', 'ccmp', 'vert', 'vrt2', 'palt'] ; o.name_IDs = ['*']
    s = subset.Subsetter(o); s.populate(text=chars); s.subset(f)
    if ax: b = io.BytesIO(); f.save(b); b.seek(0); f = instancer.instantiateVariableFont(TTFont(b), ax)
    f.flavor = 'woff2'; dst = f'{OUT}/{name}.woff2'; f.save(dst)
    return f'{name} {len(chars)} 字 {os.path.getsize(dst) // 1024} KB' + (f'，原字体里就没有：{"".join(lack)}' if lack else '')
if __name__ == '__main__':
    need = json.loads(subprocess.check_output(['node', f'{HERE}/用到的字.mjs', *sys.argv[1:]]))
    with ProcessPoolExecutor(3) as p:
        for line in p.map(cut, [(j, need[j[0]]) for j in JOBS]): print(line)
