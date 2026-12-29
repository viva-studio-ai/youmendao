# 宽度 320 到 1920 每 40 一档，量每页两块内容之间空了多少，超过 120 就报错：python3 tests/web/空隙.py [--dist 文件夹] [--图 文件夹]
# 只看真有字或图的地方：上一块最低的那一行，到下一块最高的那一行。底下按钮那条绿墙、蓝墙本来就沉在屏幕底，不算。
import asyncio, os, re, subprocess, sys
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); AT = sys.argv.index('--dist') + 1 if '--dist' in sys.argv else 0
DIST = AT and (sys.argv[AT] if AT < len(sys.argv) and not sys.argv[AT].startswith('-') else 'dist'); SHOT = sys.argv[sys.argv.index('--图') + 1] if '--图' in sys.argv else None
WEN = [] if os.path.exists(f'{ROOT}/src/answer/wenshi.js') else ['--jia-wen']; MOST = 120; WIDTHS = range(320, 1921, 40); LOOK = (390, 560, 600, 760, 920, 1000, 1440, 1920)
GAP = r'''() => { const v = document.querySelector('.view:not([hidden])'), all = [], bad = [];
 for (const e of v.querySelectorAll('*')) { if (e.closest('.leaf,.beam,.feltlight,.probe,.go-wrap,canvas,option,details:not([open]) .pages') || !e.getClientRects().length) continue;
  let r; if (e.matches('img,select,input:not([type=radio]):not([type=date]),textarea,button,.go,.dots,.bar,.panes,.rail,.shot,.tiles span,.kinds span,.days span,.chips span,.hoursband li,.lit,.slope')) r = e.getBoundingClientRect();
  else if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); }
  if (r && r.width > 1 && r.height > 1) all.push([r.top + scrollY, r.bottom + scrollY, (e.textContent.trim() || e.className || e.tagName).toString().slice(0, 10)]); }
 const s = v.querySelector('.scene'); if (s) { const k = s.getBoundingClientRect(), w = s.clientWidth; if (v.id === 'home') return []; const wide = innerWidth >= 960; all.push([k.top + scrollY, k.top + scrollY + (wide ? w * .407 - Math.max(0, w * .5694 - 900) * .3 : w * 1.205), '门的画面']); }      // 门画到墙脚为止，底下是写字的地
 all.sort((a, b) => a[0] - b[0]); let low = all[0]; for (const x of all.slice(1)) { if (x[0] - low[1] > MOST_) bad.push(`${low[2]} 和 ${x[2]} 之间空了 ${Math.round(x[0] - low[1])}`); if (x[1] > low[1]) low = x; }
 if (document.documentElement.scrollWidth > innerWidth) bad.push('左右晃'); const end = v.getBoundingClientRect().bottom + scrollY - low[1]; if (!v.querySelector('.go-wrap,.felt') && end > 260 && document.documentElement.scrollHeight > innerHeight + 5) bad.push('最底下空了 ' + Math.round(end)); return bad; }'''.replace('MOST_', str(MOST))
async def main():
    fails = []; s = subprocess.Popen([sys.executable, '-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', ROOT] if DIST else ['node', f'{ROOT}/tools/预览.mjs', '0'] + WEN, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    if SHOT: os.makedirs(SHOT, exist_ok=True)
    U = re.search(r'http://[^\s)]+', s.stdout.readline())[0] + (DIST + '/' if DIST else 'web/')
    try:
        async with async_playwright() as p:
            async def run(kind, part):
                b = await getattr(p, kind).launch(); g = await (await b.new_context(viewport={'width': 390, 'height': 900}, locale='zh-CN')).new_page(); await g.clock.install(time='2027-01-02T12:10:00+08:00'); await g.goto(U + '#mj'); await g.wait_for_function("document.querySelector('#from').options.length > 0")
                await g.click('#quick button:nth-child(4)'); await g.fill('#city', '杭州'); await g.click('#city-list li >> nth=0'); await g.click('#mj .go'); await g.wait_for_selector('#mj-answer:not([hidden])'); mj = g.url.split('#')[1]
                await g.goto(U + '#ask'); await g.click('.kinds label:has([value=qing])'); await g.click('#w-stages label:has([value=split])'); await g.click('#ask .go'); await g.wait_for_selector('#ask-answer:not([hidden])'); ask = g.url.split('#')[1]
                await g.evaluate("() => { const d = JSON.parse(localStorage.qike); for (let i = 0; i < 3; i++) { d.list.push({ ...d.list[0], id: 'm' + i, date: '2026-12-1' + i, at: 1, result: 'win' }); d.asks.push({ ...d.asks[0], id: 'a' + i, date: '2026-12-1' + i, at: 1, result: 'yes' }); } localStorage.qike = JSON.stringify(d); }"); await g.reload()
                pages = [('首页', 'home'), ('麻将填写', 'mj'), ('麻将答案', mj), ('麻将结果', mj.replace('mj-answer', 'done')), ('麻将记录', 'log/mj'), ('问事填写', 'ask'), ('问事答案', ask), ('问事结果', ask.replace('ask-answer', 'w-done')), ('问事记录', 'log/ask')]
                for i, w in enumerate(WIDTHS):
                    if i % 2 != part: continue
                    await g.set_viewport_size({'width': w, 'height': 900})
                    for name, h in pages:
                        await g.goto(U + '#' + h); await g.wait_for_timeout(60)
                        if name == '问事填写': await g.click('.kinds label:has([value=qing])')
                        await g.evaluate("document.getAnimations().forEach(a => { try { a.finish() } catch {} })"); await g.wait_for_timeout(30)
                        for x in await g.evaluate(GAP): fails.append(f'{kind} {w} 宽 {name}：{x}')
                if SHOT and kind == 'webkit' and part == 0:
                    for w in LOOK:
                        await g.set_viewport_size({'width': w, 'height': 900})
                        for name, h in pages: await g.goto(U + '#home'); await g.goto(U + '#' + h); await g.wait_for_timeout(200); await g.clock.run_for(3000); await g.evaluate("document.getAnimations().forEach(a => { try { a.finish() } catch {} })"); await g.wait_for_timeout(60); await g.screenshot(path=f'{SHOT}/{name}-{w}.png', full_page=True)
                await b.close()
            await asyncio.gather(*[run(k, n) for k in ('chromium', 'webkit') for n in (0, 1)])
    finally: s.kill()
    print('\n'.join('  ✖ ' + x for x in fails)); print(f'空隙：有 {len(fails)} 处不对' if fails else '空隙：全部通过'); sys.exit(bool(fails))
asyncio.run(main())
