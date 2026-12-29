# 手机把字放大以后还好不好用：python3 tests/web/放大.py [--dist] [--图 文件夹]
# 三种放大：chromium 用 text-size-adjust 真放大文字（微信调字号就是这个办法）；webkit 把样式表里每个字号都乘上去；
# 浏览器整页放大等于屏幕变窄，390 宽放大 130%、150% 就是 300 和 260。
import asyncio, os, re, subprocess, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from 页面 import CHECK, ROOT
AT = sys.argv.index('--dist') + 1 if '--dist' in sys.argv else 0; DIST = AT and (sys.argv[AT] if AT < len(sys.argv) and not sys.argv[AT].startswith('-') else 'dist'); SHOT = sys.argv[sys.argv.index('--图') + 1] if '--图' in sys.argv else None
GROW = '''k => { const cut = v => { let d = 0, i = 0; const p = []; let w = ''; for (const c of v) { if (c === '(') d++; if (c === ')') d--; if (!d && (c === ' ' || c === '/')) { p.push(w); w = ''; if (c === '/') p.push('/'); } else w += c; } p.push(w); return p.filter(Boolean).find(x => /^(calc|min|max|clamp)\\(|^[\\d.]+px$/.test(x)); };
 const go = rules => { for (const r of rules) { if (r.cssRules?.length && !r.selectorText) go(r.cssRules); if (!r.style) continue; const s = r.style, m = r.cssText.match(/[{;]\\s*font:\\s*([^;}]+)/), f = s.fontSize || (m && cut(m[1])); if (f && f !== 'inherit') s.setProperty('font-size', `calc((${f}) * ${k})`, s.getPropertyPriority('font-size')); } };
 for (const s of document.styleSheets) go(s.cssRules); }'''
OVER = r'''() => { const bad = [], v = document.querySelector('.view:not([hidden])'), all = [];
 for (const e of v.querySelectorAll('*')) { if (e.closest('svg,.page,[aria-hidden=true],select,.city ul,.leaf,.sr,details:not([open]) .pages') || !e.getClientRects().length || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue;
  const r = document.createRange(); r.selectNodeContents(e); const h = parseFloat(getComputedStyle(e).fontSize), b = r.getBoundingClientRect(), trim = Math.max(0, (b.height % 1e4 - h) * .1); all.push([e, b, trim]); }
 if (!document.querySelector('#city-list:not([hidden])')) all.forEach(([a, p, s], i) => all.slice(i + 1).forEach(([b, q, t]) => { if (a.contains(b) || b.contains(a)) return; const x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 3 && y > 5 + s + t) bad.push('叠字 ' + a.textContent.trim().slice(0, 10) + ' × ' + b.textContent.trim().slice(0, 10) + ' ' + Math.round(x) + ',' + Math.round(y)); }));
 v.querySelectorAll('button:not(.tiles *),a.go,.res,.days span,.chips span,.tabs a,.calls a,.sel select,.kinds span,.tiles span,.city li').forEach(e => { if (!e.getClientRects().length) return; const b = e.getBoundingClientRect(); if (e.tagName === 'SELECT') { const c = document.createElement('canvas').getContext('2d'), s = getComputedStyle(e); c.font = s.font; const w = c.measureText(e.selectedOptions[0]?.text ?? '').width; if (w > e.clientWidth - parseFloat(s.paddingLeft) - 22) bad.push('选框装不下 ' + e.selectedOptions[0].text); return; }
  const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); if (q.width && (q.left < b.left - 1 || q.right > b.right + 1 || q.top < b.top - 3 || q.bottom > b.bottom + 3)) bad.push('字出按钮 ' + e.textContent.trim().slice(0, 8)); });
 const W = document.documentElement.clientWidth; if (v.id === 'home' && W < 900) v.querySelectorAll('.door-link span').forEach(e => { if (e.getBoundingClientRect().bottom + scrollY > W * .632) bad.push('字压到门上 ' + e.textContent); });
 v.querySelectorAll('.seat-pic:not(.small) svg').forEach(s => { const b = s.getBoundingClientRect(); s.querySelectorAll('text').forEach(t => { const q = t.getBoundingClientRect(); if (q.left < b.left - 1 || q.right > b.right + 1) bad.push('座位图的字出边 ' + t.textContent); }); });
 return bad; }'''
fails = []
def want(ok, what):
    if not ok: fails.append(what)
async def main():
    if SHOT: os.makedirs(SHOT, exist_ok=True)
    s = subprocess.Popen([sys.executable, '-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', ROOT] if DIST else ['node', f'{ROOT}/tools/预览.mjs', '0', '--jia-wen'] if not os.path.exists(f'{ROOT}/src/answer/wenshi.js') else ['node', f'{ROOT}/tools/预览.mjs', '0'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    U = re.search(r'http://[^\s)]+', s.stdout.readline())[0] + (DIST + '/' if DIST else 'web/')
    try:
        async with async_playwright() as p:
            bs = {k: await getattr(p, k).launch() for k in ('chromium', 'webkit')}; sem = asyncio.Semaphore(8)
            async def run(kind, w, k):
                async with sem:
                    tag = f'{kind} {w}宽 {int(k * 100)}%'; c = await bs[kind].new_context(viewport={'width': w, 'height': 844 if w > 320 else 640}, has_touch=True, is_mobile=True, device_scale_factor=2 if SHOT else 1, locale='zh-CN', timezone_id='Asia/Shanghai'); g = await c.new_page()
                    g.on('pageerror', lambda e: want(False, f'{tag} 报错 {e}')); await g.clock.install(time='2027-01-02T12:10:00+08:00')
                    async def grow():
                        if k == 1: return
                        if kind == 'chromium': await g.add_style_tag(content=f'html{{text-size-adjust:{int(k * 100)}%!important;-webkit-text-size-adjust:{int(k * 100)}%!important}}')
                        else: await g.evaluate(GROW, k)
                        await g.wait_for_function("k => Math.abs(parseFloat(document.documentElement.style.getPropertyValue('--k') || 1) - k) < .03", arg=k)
                    live = set()
                    g.on('request', lambda r: live.add(r)); g.on('requestfinished', lambda r: live.discard(r)); g.on('requestfailed', lambda r: live.discard(r))
                    async def go(h):
                        await g.goto(U + '#' + h)
                        for _ in range(200):      # 图片还在加载时刷新，测试用的 webkit 偶尔会一直转圈，空网页也一样，所以等加载完再刷
                            await g.wait_for_timeout(40)
                            if not live: break
                        await g.reload(); await g.wait_for_timeout(250); await grow(); await g.wait_for_timeout(250); await g.evaluate("document.getAnimations().forEach(a => { try { a.finish() } catch {} })")
                    async def see(n):
                        for x in await g.evaluate(CHECK) + await g.evaluate(OVER): want(False, f'{tag} {n}：{x}')
                        if SHOT: await g.screenshot(path=f'{SHOT}/{kind}-{w}-{int(k * 100)}-{n}.png', full_page=True)
                    await go('home'); await see('首页'); await go('ask'); await see('问-空表'); await g.click('.kinds label:has([value=qing])'); await see('问-感情'); await go('stop'); await see('求助页'); await go('ask'); await g.click('.kinds label:has([value=cai])'); await g.click('#w-stages label:has([value=other])'); await see('问-别的进账'); await go('mj'); await see('填写')
                    await g.fill('#city', '江'); await g.wait_for_timeout(400); await see('找城市')
                    for i, (d, a, b, ct) in enumerate((('2027-01-02', 780, 1260, '杭州'), ('2027-01-09', 1140, 1500, '杭州'), ('2027-05-20', 840, 1080, '杭州'), ('2027-12-12', 840, 1560, '佳木斯'), ('2027-08-07', 1260, 1620, '乌鲁木齐'), ('2027-02-14', 540, 1260, '北京'))):
                        await g.goto(U + '#mj'); await g.wait_for_function("document.querySelector('#from').options.length > 0"); await g.evaluate("d => { const e = document.querySelector('#date'); e.value = d; e.dispatchEvent(new Event('change')) }", d)
                        await g.select_option('#from', str(a)); await g.select_option('#to', str(b)); await g.fill('#city', ct); await g.click('#city-list li >> nth=0'); await g.click('#mj .go'); await g.wait_for_selector('#mj-answer:not([hidden])'); await go(g.url.split('#')[1]); await see(f'答案{i}')
                        if i in (0, 4): await g.click('#a-book summary'); await g.wait_for_timeout(700); await see(f'出处{i}')
                    for y, k_, st, ct in (('long', 'gong', 'up', '乌鲁木齐'), ('split', 'qing', 'split', '杭州'), ('go', 'cai', 'other', '佳木斯'), ('no', 'qing', 'marry', '香港')):
                        await g.goto(U + f'?wen={y}#ask'); await g.wait_for_timeout(250); await grow(); await g.click(f'.kinds label:has([value={k_}])'); await g.click(f'#w-stages label:has([value={st}])'); await g.fill('#w-city', ct); await g.click('#w-city-list li >> nth=0'); await g.click('#ask .go'); await g.wait_for_selector('#ask-answer:not([hidden])'); await g.wait_for_timeout(250); await g.evaluate("document.getAnimations().forEach(a => { try { a.finish() } catch {} })"); await see(f'问-{y}')
                    await g.click('#w-done-link'); await g.wait_for_timeout(150); await see('问-点结果'); await g.click('#w-done .tiles button >> nth=1'); await g.wait_for_timeout(150); await see('问-没说中'); await g.click('#w-done .saved a'); await g.wait_for_timeout(200); await see('问-记录')
                    await go('home')
                    ids = await g.evaluate("JSON.parse(localStorage.qike).list.map(r => r.id)"); await go('done/' + ids[-1]); await see('没开打')
                    await g.clock.set_fixed_time('2027-12-30T22:00:00+08:00'); await go('home'); await see('首页催一下'); await go('done/' + ids[0]); await g.tap('.tiles button >> nth=0'); await g.wait_for_timeout(100); await see('赢了')
                    await g.evaluate("() => { const d = JSON.parse(localStorage.qike); d.list.slice(0, 4).forEach((r, i) => r.result = ['win', 'lose', 'even', 'win'][i]); localStorage.qike = JSON.stringify(d); }"); await go('log'); await see('记录')
                    await g.tap('.wipe .ask'); await see('清空前问')
                    await g.evaluate("() => { const d = JSON.parse(localStorage.qike), r = d.list[0]; for (let i = 0; i < 40; i++) d.list.push({ ...r, id: 'z' + i, at: 1, date: '2027-0' + (2 + i / 20 | 0) + '-' + String(1 + i % 20).padStart(2, '0'), result: i % 3 ? 'win' : 'lose', answer: { ...r.answer, verdict: ['go', 'no', 'go', 'half'][i % 4] } }); localStorage.qike = JSON.stringify(d); }"); await go('log'); await see('满30次')
                    await c.close()
            jobs = [run(b, w, k) for b in bs for w, k in ((390, 1.3), (390, 1.5), (360, 1.3), (360, 1.5), (300, 1), (260, 1), (320, 1))]
            for r in await asyncio.gather(*jobs, return_exceptions=True):
                if isinstance(r, BaseException): want(False, f'没跑完 {type(r).__name__} {str(r)[:300]}')
    finally: s.kill()
    print('\n'.join('  ✖ ' + x for x in dict.fromkeys(fails))); print(f'放大：有 {len(fails)} 处不对' if fails else '放大：全部通过'); sys.exit(bool(fails))
if __name__ == '__main__': asyncio.run(main())
