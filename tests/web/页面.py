# 真开浏览器走一遍：python3 tests/web/页面.py [chromium] [webkit] [--图 文件夹]
# 要装 playwright（Python 版）。默认两种浏览器同时跑，用编造的答案测各种版面；--真 用真答案，抽 20 个时段；--dist 测打包好的。
import asyncio, json, os, random, re, subprocess, sys
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SHOT = sys.argv[sys.argv.index('--图') + 1] if '--图' in sys.argv else None
AT = sys.argv.index('--dist') + 1 if '--dist' in sys.argv else 0; DIST = AT and (sys.argv[AT] if AT < len(sys.argv) and not sys.argv[AT].startswith('-') else 'dist')      # 测打包好的 dist/，用 Python 自带的静态服务开
REAL = DIST or '--真' in sys.argv
BASE = DIST + '/' if DIST else 'web/'
KINDS = [x for x in ('chromium', 'webkit') if x in sys.argv] or ['chromium', 'webkit']
YANG = ['go', 'half', 'no', 'eight', 'night', 'bare', 'longer', 'dong', 'nan', 'xinan', 'xi', 'xibei', 'bei', 'dongbei']
CHECK = r'''() => { const W = document.documentElement.clientWidth, bad = [], v = document.querySelector('.view:not([hidden])');
 if (document.documentElement.scrollWidth > W) bad.push('左右晃 ' + document.documentElement.scrollWidth);
 for (const e of v.querySelectorAll('*')) { const r = e.getBoundingClientRect(), s = getComputedStyle(e);
  if (!r.width || e.closest('[aria-hidden=true],.leaf,.beam,.feltlight,.sr,defs,option')) continue;
  const own = [...e.childNodes].filter(n => n.nodeType === 3 && n.data.trim()), svg = e.closest('svg'), name = e.textContent.trim().slice(0, 12);
  if (own.length) {
   const k = svg ? svg.getBoundingClientRect().width / svg.viewBox.baseVal.width : 1, fs = svg ? e.getComputedTextLength() / e.textContent.length * k : parseFloat(s.fontSize); if (fs < 16.9 && innerWidth >= 340) bad.push('字小 ' + fs.toFixed(1) + ' ' + name);
   const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); if (!e.closest('.page') && (q.left < 3 || q.right > W - 3)) bad.push('出边 ' + name + ' ' + [q.left | 0, q.right | 0]);
   if (!svg && !e.closest('.page,button,select') && !own.some(n => n.parentElement !== e)) { const all = [], w = document.createTreeWalker(e, 4); let n, top = null; while (n = w.nextNode()) for (let i = 0; i < n.data.length; i++) { const t = document.createRange(); t.setStart(n, i); t.setEnd(n, i + 1); const b = t.getBoundingClientRect(); if (b.width && (top === null || Math.abs(b.top + b.height / 2 - top) > b.height * .6)) { all.push(''); top = b.top + b.height / 2; } if (all.length) all[all.length - 1] += n.data[i]; }
    const text = all.join('\n'); if (/\n[，。、：；？！」』）》]/.test(text)) bad.push('标点在行首 ' + text); if (/点\n[半一三]|到\n(?:早|中|下|晚|半|凌|\d)|点(?:半|一刻|三刻)?\n到|\d\n[\s\u00a0]*[点月日次]|满\n/.test(text)) bad.push('时间断开 ' + text); }
   if (!svg && e.scrollWidth > e.clientWidth + 2 && s.display !== 'inline' && !e.matches('select,.page *')) bad.push('切字 ' + name);
 }
  if (e.matches('a,button,select,summary,input:not([type=radio])') && r.height < 44) bad.push('按钮小 ' + name + ' ' + (r.height | 0)); }
 return bad; }'''
PILE = r'''() => { const box = s => { const e = document.querySelector(s); if (!e || !e.offsetParent && !e.getClientRects().length) return null; const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
 const bad = [], parts = ['#a-when', '#a-head', '#a-sub', '#a-unproven', '#a-why h2', '#a-why p', '#w-when', '#w-head', '#w-twice', '#w-sub', '#w-unproven', '#w-notice', '#w-why h2', '#w-why p'].map(s => [s, box(s)]).filter(x => x[1] && x[1].height);
 parts.forEach(([a, p], i) => parts.slice(i + 1).forEach(([b, q]) => { if (p.bottom > q.top + 3 && p.left < q.right && q.left < p.right && q.bottom > p.top + 3) bad.push('叠字 ' + a + ' ' + b); }));
 for (const [v, w] of [['#a', '别照着下注'], ['#w', '当个参考']]) { if (document.querySelector(v === '#a' ? '#mj-answer' : '#ask-answer').hidden) continue; const e = document.querySelector(v + '-unproven'), q = box(v + '-unproven'), t = document.querySelector(v === '#a' ? '#mj-answer' : '#ask-answer').innerText; if (!q || !q.height || !e.textContent.includes('没验证过') || !e.textContent.includes(w) || q.bottom + scrollY > (innerWidth < 760 ? 844 : 900) || q.top < box(v + '-head').bottom - 4 || (t.match(/验证/g) || []).length !== 1) bad.push('第一屏没有那句没验证过，或者说了两遍 ' + (q && q.bottom)); }
 const L = [...document.querySelectorAll('.seat-pic:not(.small) text')].map(t => [t.textContent, t.getBoundingClientRect()]);
 L.forEach(([a, p], i) => L.slice(i + 1).forEach(([b, q]) => { if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - q.height * .35 && q.top < p.bottom - p.height * .35) bad.push('座位图叠字 ' + a + ' ' + b); }));
 document.querySelectorAll('.hoursband li').forEach(li => { const t = li.querySelector('.t').getBoundingClientRect(), s = li.querySelector('strong').getBoundingClientRect(); if (t.right > s.left && t.bottom > s.top + 6 && s.bottom > t.top) bad.push('时间段叠字 ' + li.textContent); });
 return bad; }'''
WEN = [] if os.path.exists(f'{ROOT}/src/answer/wenshi.js') else ['--jia-wen']      # 缺了问件事的断语时，用编造的
R = random.Random(7)      # 抽样固定，两次跑的是同一批
def draw():
    a = R.choice([540, 600, 780, 840, 1080, 1140, 1200, 1260, 1320, 1380]); return (f'2027-{R.randint(1, 12):02d}-{R.randint(1, 28):02d}', a, a + R.choice([120, 180, 240, 240, 300, 480, 600, 720]), R.choice(['杭州', '北京', '乌鲁木齐', '哈尔滨', '成都', '上海', '拉萨', '广州']))
PICKS = [draw() for _ in range(20)]
fails = []
def want(ok, what):
    if not ok: fails.append(what); print('  ✖', what)

async def go(kind, p, U, gl):
    b = await getattr(p, kind).launch(); sem = asyncio.Semaphore(5)
    async def page(w=390, h=844, q='', clock=None, zone='Asia/Shanghai', init=None, wen=''):
        c = await b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 760, is_mobile=w < 760, device_scale_factor=2 if SHOT and w < 760 else 1, timezone_id=zone, locale='zh-CN')
        g = await c.new_page(); g.tag = f'{kind} {w} {q}'
        g.on('pageerror', lambda e: want(False, f'{g.tag} 报错 {e}')); g.on('requestfailed', lambda r: want(re.search('cancel|ABORTED', str(r.failure), re.I), f'{g.tag} 没取到 {r.url[-30:]} {r.failure}'))      # 翻页时没加载完的会取消，不算；真缺文件会报 404; g.on('response', lambda r: want(r.status < 400, f'{g.tag} {r.status} {r.url[-30:]}'))
        g.on('request', lambda r: want(r.url.startswith((U, 'data:')), f'{g.tag} 连了外网 {r.url}'))
        if clock: await g.clock.install(time=clock)
        if init: await g.add_init_script(init)
        await g.goto(U + BASE + (f'?yang={q}' if q else f'?wen={wen}' if wen else '')); await g.wait_for_selector('#home:not([hidden])'); return g
    async def see(g, name):
        for x in await g.evaluate(CHECK): want(False, f'{g.tag} {name}：{x}')
        text = set(await g.evaluate("[...document.querySelectorAll('.view:not([hidden])')].map(v => v.innerText + [...v.querySelectorAll('svg text')].map(t => t.textContent).join('')).join('')")); lack = REAL and ''.join(sorted(c for c in text if c >= '\u2010' and c not in gl)); want(not lack, f'{g.tag} {name} 字体里没有：{lack}')
        if SHOT: await g.screenshot(path=f'{SHOT}/{kind}-{name}-{g.viewport_size["width"]}.png', full_page=True)
    async def form(g):
        await g.goto(g.url.split('#')[0] + '#mj'); await g.wait_for_function("document.querySelector('#from').options.length > 0")
    async def ask(g, city='杭州', quick=4):
        await form(g)
        if quick: await g.click(f'#quick button:nth-child({quick})')
        await g.fill('#city', city); await g.click('#city-list li >> nth=0'); await g.click('#mj .go'); await opened(g)
    async def opened(g): await g.wait_for_function("(e => e && !document.querySelector('#mj-answer').hidden && e.dataset.ready == 1)(document.querySelector('#mj-answer .scene'))"); await g.evaluate("document.querySelector('#a-seat').classList.add('seen')")
    async def answer(y, w):
        async with sem:
            g = await page(w, 844 if w < 760 else 900, y); await ask(g); await g.wait_for_timeout(1750 if SHOT else 150)
            await g.evaluate("document.getAnimations().forEach(a => { try { a.finish() } catch {} })"); await see(g, y)
            for x in await g.evaluate(PILE): want(False, f'{g.tag} {x}')
            if w == 390:
                h = await g.evaluate("document.querySelector('#mj-answer').getBoundingClientRect().height"); want(h <= 844 * 3, f'{g.tag} 超过 3 屏：{h / 844:.2f}')
                low = await g.evaluate("Math.max(...['#a-head', '#a-sub', '#a-why'].map(s => document.querySelector(s)).filter(e => !e.hidden).map(e => e.getBoundingClientRect().bottom))"); want(low <= 844, f'{g.tag} 第一屏放不下结论和为什么：{low}')
                print(f'  {kind} {y} {h / 844:.2f} 屏')
            if y == 'go' and not await g.evaluate("document.querySelector('#a-book').hidden"):
                await g.click('#a-book summary'); await g.wait_for_timeout(700); await see(g, y + '-出处')
            await g.context.close()
    async def pick(i, date, a, b, city):      # 真排盘、真答案
        async with sem:
            g = await page(); await form(g); await g.evaluate("d => { const e = document.querySelector('#date'); e.value = d; e.dispatchEvent(new Event('change')); }", date)
            await g.select_option('#from', str(a)); await g.select_option('#to', str(b)); await g.fill('#city', city); await g.click('#city-list li >> nth=0'); await g.click('#mj .go'); await opened(g)
            await g.wait_for_timeout(1750 if SHOT else 100); await g.evaluate("document.getAnimations().forEach(a => { try { a.finish() } catch {} })"); await see(g, f'真{i:02d}')
            for x in await g.evaluate(PILE): want(False, f'{g.tag} {date} {a} {x}')
            h = await g.evaluate("document.querySelector('#mj-answer').getBoundingClientRect().height") / 844; low = await g.evaluate("document.querySelector('#a-why').getBoundingClientRect().bottom")
            want(h <= 3, f'{g.tag} {date} {a}-{b} {city} 超过 3 屏：{h:.2f}'); want(low <= 844, f'{g.tag} {date} {a} 第一屏放不下为什么 {low}')
            await g.click('#a-book summary'); await g.evaluate("document.getAnimations().forEach(a => { try { a.finish() } catch {} })")
            cut = await g.evaluate("[...document.querySelectorAll('.page')].filter(p => { const r = document.createRange(); r.selectNodeContents(p); const q = r.getBoundingClientRect(), b = p.getBoundingClientRect(); return q.left < b.left || q.top < b.top || q.right > b.right || q.bottom > b.bottom || b.right > innerWidth }).length"); want(cut == 0, f'{g.tag} {date} 有 {cut} 张出处的字跑到纸外面')
            await see(g, f'真{i:02d}出处') if i == 0 else [want(False, f'{g.tag} {date} 出处：{x}') for x in await g.evaluate(CHECK)]
            print(f'  {kind} {i:02d} {date} {a // 60}点到{b // 60}点 {city} {h:.2f} 屏 ' + (await g.inner_text('#a-head')).replace('\n', '')); await g.context.close()
    async def bulk(part, width):      # 真答案成批画，不走点按，只量版面
        g = await page(width); await form(g)
        rows = await g.evaluate('''async ([part, check, pile, wide]) => { const at = p => import(new URL(p, document.baseURI)), up = document.querySelector('script[type=module]').src.includes('/web/') ? '../' : './';
          const [B, A, T, P, M, F] = await Promise.all([at('断行.js'), at('答案.js'), at('时间.js'), at(up + 'src/pan/index.js'), at(up + 'src/answer/index.js'), at(up + 'src/answer/time.js')]), cs = await (await fetch(up + 'data/cities.json')).json(), out = [];
          document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'mj-answer'); await document.fonts.ready;
          const CHECK = eval(check), PILE = eval(pile), css = document.createElement('style'); css.textContent = '*{animation:none!important}'; document.head.append(css);
          for (let i = part; i < 400; i += 4) { const a = 300 + i * 7 % 48 * 30, L = [180, 240, 360, 480, 720][i % 5], c = cs[i * 17 % cs.length], q = { ...T.real(T.addDays('2026-12-29', i * 2), a, a + L), lng: c.lng, lat: c.lat, city: c.name };
            A.draw({ ...q, answer: M.majiangAnswer(P.paiPan(q), q) }, F.fmtTime, wide); if (i === part) await document.fonts.ready;
            B.put(document.querySelector('#a-tally'), '满 30 次看说中几次，现在 **0** 次。'); document.querySelector('#mj-answer .dots').innerHTML = '<i></i>'.repeat(30);
            for (const f of document.querySelectorAll('#a-book figure')) if (!(f.querySelector('blockquote')?.textContent.length > 3 && f.querySelector('cite')?.textContent.length > 3) && (f.textContent.includes('当时没写明') || !/归纳|类推/.test(f.querySelector('figcaption').textContent))) out.push([q.date + ' 出处没写全 ' + f.textContent, 0, 0, ['出处没写全']]);
            const name = q.date + ' ' + a + '+' + L + ' ' + c.name, h = document.querySelector('#mj-answer').getBoundingClientRect().height / 844, low = document.querySelector('#a-why').getBoundingClientRect().bottom;
            out.push([name, h, low, [...CHECK(), ...PILE()]]); } return out; }''', [part, CHECK, PILE, width >= 960])
        for name, h, low, bad in rows:
            for x in bad: want(False, f'{g.tag} {name}：{x}')
            if width == 390: want(h <= 3, f'{g.tag} {name} 超过 3 屏：{h:.2f}'); want(low <= 844, f'{g.tag} {name} 第一屏放不下为什么：{low:.0f}')
        hs = sorted(r[1] for r in rows); print(f'  {kind} {width} 宽，成批 {len(rows)} 个：中间值 {hs[len(hs) // 2]:.2f} 屏，最长 {hs[-1]:.2f} 屏'); await g.context.close()
    async def walk():      # 从首页一路点到记录
        g = await page(clock='2027-01-02T12:10:00+08:00')
        await see(g, '首页'); want(not await g.is_visible('#pending'), '没起过课，首页不该催')
        await g.tap('.dl-mj'); await g.wait_for_selector('#mj:not([hidden])'); await g.wait_for_function("document.querySelector('#from').options.length > 0"); await g.wait_for_timeout(900)
        want(await g.is_checked('[value=today]'), '默认今天'); want(await g.input_value('#from') == '720', '默认从现在起'); await see(g, '填写')
        await g.tap('#mj .go'); want('城市' in await g.inner_text('#err-mj'), '没写城市要提醒')
        await g.fill('#city', '没有这地方'); await g.wait_for_timeout(300); want('没找到' in await g.inner_text('#city-list'), '找不到城市要说'); await g.tap('#mj .go'); want(await g.is_visible('#mj'), '城市不对不能往下走')
        await g.fill('#city', '江'); await g.wait_for_timeout(400); await see(g, '找城市'); await g.fill('#city', '杭州'); await g.tap('#city-list li >> nth=0')
        await g.select_option('#from', '1380'); want(await g.input_value('#to') == '1620', '改开始，结束跟着走'); want('凌晨3点' == await g.evaluate("document.querySelector('#to').selectedOptions[0].text"), '过半夜的说法')
        await g.tap('#quick button:nth-child(4)'); await g.tap('#mj .go'); await opened(g); want('1月2日 周六，下午1点到晚上9点，杭州' == (await g.inner_text('#a-when')).replace('\n', ''), '答案上写的时间不对 ' + await g.inner_text('#a-when'))
        q = await g.evaluate('globalThis.__asked'); 
        if q: want(q['input']['date'] == '2027-01-02' and q['input']['startMin'] == 780 and q['input']['endMin'] == 1260 and q['input']['lng'] > 113 and q['input']['lat'] > 22 and len(q['pan']) >= 4, '传给答案的东西不对')
        head = await g.inner_text('#a-head')
        await g.tap('#a-done'); await g.wait_for_selector('#done:not([hidden])'); want('还没开打' in await g.inner_text('.saved') and await g.is_disabled('.tiles button >> nth=0'), '没开打不能点结果'); await see(g, '没开打')
        await g.clock.set_fixed_time('2027-01-02T22:00:00+08:00'); await g.goto(g.url.split('#')[0] + '#home'); await g.reload(); await g.wait_for_selector('#pending:not([hidden])'); await see(g, '首页催一下')
        await g.tap('#pending'); await g.wait_for_selector('#done:not([hidden])'); await g.tap('.tiles button >> nth=0'); want('赢了，记下了' in await g.inner_text('.saved'), '点赢了'); await g.wait_for_timeout(500); await see(g, '点了赢')
        await g.tap('.saved button'); want(not await g.locator('.sel-on').count(), '重选要清掉'); await g.tap('.tiles button >> nth=1'); want('输了，记下了' in await g.inner_text('.saved'), '改成输了')
        await g.tap('.saved a'); await g.wait_for_selector('#log:not([hidden])'); want('输了' in await g.inner_text('#games'), '记录里要有'); want('满' in await g.inner_text('#score') and '说中' in await g.inner_text('#score') and '里说中' not in await g.inner_text('#score'), '不满 30 次只显示次数'); await see(g, '记录')
        await g.tap('.game'); await opened(g); want(head == await g.inner_text('#a-head'), '锁定的答案变了')
        await form(g); await g.evaluate("document.querySelector('[value=today]').click()"); await g.tap('#quick button:nth-child(4)'); await g.tap('#mj .go'); await opened(g); want(await g.evaluate("JSON.parse(localStorage.qike).list.length") == 1, '同一场只留一份')
        await g.goto(g.url.split('#')[0] + '#log'); await g.wait_for_selector('#log:not([hidden])')
        await g.tap('.wipe .ask'); await see(g, '清空前问'); await g.tap('.wipe .no'); want(await g.locator('#games .game').count() == 1, '先不清要留着'); await g.tap('.wipe .ask'); await g.tap('.wipe .yes'); want('还没有记录' in await g.inner_text('#games') and await g.evaluate("JSON.parse(localStorage.qike).list.length") == 0, '清空'); await see(g, '清空后')
        await g.context.close()
    async def locked():      # 手机不让存：照样能算，说清楚
        g = await page(clock='2027-01-02T12:10:00+08:00', init="Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('不让存', 'SecurityError'); } })")
        await ask(g); want('这部手机不让存，关掉就没了' in (await g.inner_text('#a-tally')).replace('\n', ''), '不让存要说一句'); await see(g, '不让存')
        await g.clock.set_fixed_time('2027-01-02T22:00:00+08:00'); await g.tap('#a-done'); await g.tap('.tiles button >> nth=0'); want('赢了，记下了' in await g.inner_text('.saved') and '不让存' in await g.inner_text('.saved'), '不让存也能点结果'); await g.tap('.saved a'); await g.wait_for_selector('#log:not([hidden])')
        want(await g.locator('#games .game').count() == 1 and '不让存' in await g.inner_text('#keep'), '不让存，记录在内存里'); await see(g, '不让存-记录'); await g.context.close()
    async def broken():      # 存的东西坏了一部分
        g = await page(clock='2027-01-02T12:10:00+08:00'); await ask(g)
        await g.evaluate("() => { const d = JSON.parse(localStorage.qike), r = d.list[0]; d.list = [null, 7, { ...r, id: 'ok1' }, { ...r, date: '2027-13-45', id: 'x' }, { ...r, id: 'ok2', startMin: 800, answer: { ...r.answer, seat: { sit: '<img>', face: 9 }, slots: null } }, { id: 'y' }]; localStorage.qike = JSON.stringify(d); }")
        await g.goto(g.url.split('#')[0] + '#log'); await g.reload(); await g.wait_for_selector('#games .game'); want(await g.locator('#games .game').count() == 2, '坏的跳过，好的照常'); await see(g, '有坏记录')
        await g.goto(g.url.split('#')[0] + '#mj-answer/ok2'); await opened(g); want(not await g.is_visible('#a-seat') and await g.is_visible('#a-why'), '坏了一块，只少那一块')
        for bad in ('null', '[]', '{坏', '{"v":1,"list":{}}', '{"v":1,"list":[null]}'):
            await g.evaluate("t => localStorage.qike = t", bad); await g.goto(g.url.split('#')[0] + '#log'); await g.reload(); await g.wait_for_selector('#games li'); want('还没有记录' in (await g.inner_text('#games')).replace('\n', ''), '全坏了也能打开 ' + bad)
        await g.context.close()
    async def spare():      # 提醒一次、存一份、读回来
        g = await page(clock='2027-02-01T12:00:00+08:00', init="window.__share = 0; Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true })"); await ask(g)
        make = '''n => { const d = JSON.parse(localStorage.qike), r = d.list[0]; d.list = Array.from({ length: n }, (_, i) => ({ ...r, id: 'g' + i, date: '2027-01-0' + (i + 1), at: Date.UTC(2026, 11, 1), result: ['win', 'lose', 'even'][i % 3] })); localStorage.qike = JSON.stringify(d); }'''
        async def log(): await g.goto(g.url.split('#')[0] + '#log'); await g.reload(); await g.wait_for_selector('#games li')
        await g.evaluate(make, 2); await log(); want(not await g.is_visible('#nudge'), '不满 3 场不提醒')
        await g.evaluate(make, 3); await log(); want(await g.is_visible('#nudge'), '满 3 场提醒'); await see(g, '提醒存一份')
        async with g.expect_download() as d: await g.tap('#save-out')
        f = await (await d.value).path(); name = (await d.value).suggested_filename; want(name.endswith('.json') and '2027-02-01' in name, '文件名 ' + name); str_ = open(f, encoding='utf8').read(); want(len(json.loads(str_)['list']) == 3, '存出来 3 场')
        want(not await g.is_visible('#nudge'), '存过就不再提醒'); await see(g, '存好了'); await log(); want(not await g.is_visible('#nudge'), '再打开也不提醒')
        async def read(t): await g.set_input_files('#spare-file', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': t.encode()}); await g.wait_for_function("document.querySelector('#said').textContent"); r = (await g.inner_text('#said')).replace('\n', ''); return r, await g.evaluate('JSON.parse(localStorage.qike).list.length')
        want(await read(str_) == ('这些都已经有了，没有多出来的。', 3), '再读一遍不重复')
        before = await g.evaluate('localStorage.qike')
        for t in ('不是文件', '{"app":"别的","v":1,"list":[]}', '[]', 'null', '{"app":"qike","v":1,"list":7}'): r = await read(t); want('读不了，原来的记录没动' in r[0] and await g.evaluate('localStorage.qike') == before, '坏文件不能伤记录 ' + t)
        await g.tap('.wipe .ask'); await g.tap('.wipe .yes'); d = json.loads(str_); d['list'].insert(1, None); r = await read(json.dumps(d)); want('多了 3 场' in r[0] and '1 条坏了' in r[0] and r[1] == 3, f'清空以后读回来 {r}'); want(not await g.is_visible('#nudge'), '刚读回来，不该又提醒存一份'); await see(g, '读回来')
        await g.context.close()
        g = await page(clock='2027-02-01T12:00:00+08:00', init="Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true }); Object.defineProperty(navigator, 'share', { value: async d => { window.__file = await d.files[0].text(); if (window.__no) throw new DOMException('', 'AbortError'); }, configurable: true })"); await ask(g); await log()
        if await g.evaluate("matchMedia('(pointer:coarse)').matches"):
            await g.evaluate('window.__no = 1'); await g.tap('#save-out'); await g.wait_for_function("document.querySelector('#said').textContent"); want('没存' in await g.inner_text('#said'), '取消分享要说没存')
            await g.evaluate('window.__no = 0'); await g.tap('#save-out'); await g.wait_for_function("document.querySelector('#said').textContent.includes('交给手机了')"); want(json.loads(await g.evaluate('window.__file'))['app'] == 'qike', '分享出去的文件不对')
        await g.context.close()
    async def thing(g, kind, stage, city='杭州', extra=None):      # 问一件事
        await g.goto(g.url.split('#')[0] + '#ask'); await g.wait_for_selector('#ask:not([hidden])')
        await g.click(f'.kinds label:has([value={kind}])'); await g.click(f'#w-stages label:has([value={stage}])')
        if extra: await g.click(f'#ask label:has([value={extra}])')
        await g.fill('#w-city', city); await g.click('#w-city-list li >> nth=0'); await g.click('#ask .go')
        await g.wait_for_function("document.querySelector('#ask-answer:not([hidden]) .scene')?.dataset.ready == 1")
    async def wen(y, w, kind='qing', stage='dating'):
        async with sem:
            g = await page(w, 844 if w < 760 else 900, wen=y); await thing(g, kind, stage); await g.evaluate("document.getAnimations().forEach(a => { try { a.finish() } catch {} })"); await see(g, f'问-{y}')
            for x in await g.evaluate(PILE): want(False, f'{g.tag} 问-{y} {x}')
            h = await g.evaluate("document.querySelector('#ask-answer').getBoundingClientRect().height") / 844; low = await g.evaluate("document.querySelector('#w-why').getBoundingClientRect().bottom")
            want('大事别只看这个' in await g.inner_text('#w-careful') and '12356' in await g.inner_text('#w-careful'), '每个答案底下都要有那句大事'); want('答案只看你点的「' in (await g.inner_text('#w-read')).replace('\n', ''), '要照实说答案只看什么')
            if w == 390: want(h <= 3, f'{g.tag} 问-{y} 超过 3 屏：{h:.2f}'); want(low <= 844, f'{g.tag} 问-{y} 第一屏放不下为什么：{low}'); print(f'  {g.tag.split()[0]} 问-{y} {h:.2f} 屏')
            if y == 'long': await g.click('#w-book summary'); await g.wait_for_timeout(700); await see(g, '问-出处')
            await g.context.close()
    async def bulkw(part, width):      # 问件事的真答案成批画，只量版面
        g = await page(width); await form(g)
        rows = await g.evaluate('''async ([part, check, pile, wide]) => { const at = p => import(new URL(p, document.baseURI)), up = document.querySelector('script[type=module]').src.includes('/web/') ? '../' : './';
          const [Z, R, T, P, W] = await Promise.all([at('问事.js'), at('三类.js'), at('时间.js'), at(up + 'src/pan/index.js'), at(up + 'src/answer/wenshi.js')]), out = [], all = Object.entries(R.KIND).flatMap(([k, x]) => Object.keys(x.stage).map(s => [k, s]));
          document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'ask-answer'); await document.fonts.ready; const CHECK = eval(check), PILE = eval(pile), css = document.createElement('style'); css.textContent = '*{animation:none!important}'; document.head.append(css);
          for (let i = part; i < 480; i += 4) { const [kind, stage] = all[(i / 4 | 0) % all.length], q = { kind, stage, sex: [null, 'm', 'f'][i % 3], ref: [null, true, false][i % 3], date: T.addDays('2026-12-29', i * 3), minute: i * 97 % 1440 }, a = W.wenshiAnswer(P.paiPan({ date: q.date, startMin: q.minute, endMin: q.minute + 1, lng: 120.2, lat: 30.3 })[0], q);
            Z.drawAsk({ ...q, prov: '浙江', answer: a }, wide, i % 5 === 0); document.querySelector('#w-tally').textContent = '占位'; document.querySelector('#ask-answer .dots').innerHTML = '<i></i>'.repeat(30); if (i === part) { await document.fonts.ready; await new Promise(r => setTimeout(r, 200)); }
            const h = document.querySelector('#ask-answer').getBoundingClientRect().height / 844, low = document.querySelector('#w-why').getBoundingClientRect().bottom, bad = [...CHECK(), ...PILE()];
            if (document.querySelector('#w-happen').hidden !== !a.happen.length) bad.push('会是什么情况该不该显示不对'); if (document.querySelector('#w-notice').hidden !== !a.notice) bad.push('要先说的话没显示'); if (a.notice && document.querySelector('#w-notice').getBoundingClientRect().top > document.querySelector('#w-why').getBoundingClientRect().top && !wide) bad.push('要先说的话该在为什么前面');
            for (const f of document.querySelectorAll('#w-book figure')) if (!(f.querySelector('blockquote')?.textContent.length > 3 && f.querySelector('cite')?.textContent.length > 3) && (f.textContent.includes('当时没写明') || !/归纳|类推/.test(f.querySelector('figcaption').textContent))) bad.push('出处没写全 ' + f.textContent.slice(0, 30));
            out.push([q.date + ' ' + kind + ' ' + stage + ' ' + q.minute, h, low, bad]); } return out; }''', [part, CHECK, PILE, width >= 960])
        for name, h, low, bad in rows:
            for x in bad: want(False, f'{g.tag} {name}：{x}')
            if width == 390: want(h <= 3, f'{g.tag} {name} 超过 3 屏：{h:.2f}'); want(low <= 844, f'{g.tag} {name} 第一屏放不下为什么：{low:.0f}')
        hs = sorted(r[1] for r in rows); print(f'  {kind} {width} 宽，问件事成批 {len(rows)} 个：中间值 {hs[len(hs) // 2]:.2f} 屏，最长 {hs[-1]:.2f} 屏，为什么最低到 {max(r[2] for r in rows):.0f}'); await g.context.close()
    async def wenwalk():      # 问件事从首页走到记录
        g = await page(clock='2027-01-02T12:10:00+08:00'); await g.tap('.dl-ask'); await g.wait_for_selector('#ask:not([hidden])'); await g.wait_for_timeout(700); want('正在做' not in await g.inner_text('#ask'), '问件事已经能问了'); await see(g, '问-空表'); t = (await g.inner_text('#ask')).replace('\n', ''); want(await g.locator('#ask textarea').count() == 0 and '读不懂' not in t, '写字的框要拿掉'); want(await g.is_visible('#ask .sos') and '想不开、有人伤害你，点这里' in t and '找医生、律师' in t, '没点类之前就要看得见求助和不答的那两句')
        await g.tap('#ask .go'); want('先点一样' in await g.inner_text('#err-ask'), '没选类要提醒')
        for k in ('cai', 'qing', 'gong'): await g.click(f'.kinds label:has([value={k}])'); await see(g, f'问-表-{k}'); h = await g.evaluate("document.querySelector('#ask').getBoundingClientRect().height") / 844; want(h <= 1.5, f'填写页超过一屏半：{h:.2f}')
        await g.tap('#ask .go'); want('点一个最像的' in await g.inner_text('#err-ask'), '没点情况要提醒')
        await g.click('.kinds label:has([value=cai])'); await g.click('#w-stages label:has([value=other])'); want('别照这个去投钱' in await g.inner_text('#w-invest'), '别的进账要提醒'); await see(g, '问-表-别的'); await g.tap('#ask .go'); want('哪个城市' in await g.inner_text('#err-ask'), '没写城市要提醒')
        await thing(g, 'gong', 'find', extra='yes'); a = await g.evaluate('globalThis.__wen')
        if a: want(a['input'] == {'kind': 'gong', 'stage': 'find', 'sex': None, 'ref': True, 'date': '2027-01-02', 'minute': 730} and a['pan']['startMin'] == 730 and len(a['pan']['sanChuan']) == 3, f"传给答案的不对 {a['input']}")
        head = await g.inner_text('#w-head'); want('中午12点10分问的' in await g.inner_text('#w-when'), '问的时间'); want(not await g.is_visible('#w-twice'), '第一次问不该说问过了')
        await g.clock.set_fixed_time('2027-01-02T20:30:00+08:00'); await thing(g, 'gong', 'find'); want(await g.is_visible('#w-twice') and '今天问过了' in await g.inner_text('#w-twice') and '中午12点10分' in await g.inner_text('#w-when') and head == await g.inner_text('#w-head'), '同一天同一种情况，要给回上次那份'); await see(g, '问过了')
        want(await g.evaluate("JSON.parse(localStorage.qike).asks.length") == 1, '问过了不该多记一条'); await thing(g, 'gong', 'up'); want(not await g.is_visible('#w-twice'), '换一种情况就是新的')
        await g.clock.set_fixed_time('2027-01-03T01:30:00+08:00'); await thing(g, 'gong', 'find'); want(await g.is_visible('#w-twice'), '半夜还算前一天'); await g.clock.set_fixed_time('2027-01-03T09:30:00+08:00'); await thing(g, 'gong', 'find'); want(not await g.is_visible('#w-twice'), '第二天是新的')
        await thing(g, 'cai', 'other'); want('别照这个去投钱' in await g.inner_text('#ask-answer'), '别的进账，答案里要提醒别投钱'); await thing(g, 'cai', 'biz'); want('投钱' not in await g.inner_text('#ask-answer'), '做生意不用提醒')
        n = await g.evaluate("JSON.parse(localStorage.qike).asks.length"); want(await g.evaluate("JSON.parse(localStorage.qike).asks.every(r => !('q' in r))"), '新记录里不该再有写的字')
        for city, nos in (('杭州', ('12356', '110', '120')), ('香港', ('18111', '999')), ('澳门', ('28525222', '999')), ('台北', ('1925', '110', '119'))):
            await g.goto(g.url.split('#')[0] + '#ask'); await g.click('.kinds label:has([value=qing])'); await g.fill('#w-city', city); await g.click('#w-city-list li >> nth=0'); await g.click('#ask .sos'); await g.wait_for_selector('#stop:not([hidden])')
            got = await g.evaluate("[...document.querySelectorAll('#stop a[href^=\"tel:\"]')].map(a => a.href.slice(4))"); want(tuple(got) == nos, f'{city} 的求助电话不对 {got}'); t = await g.inner_text('#stop'); want('认错' not in t and '认得' not in t, '求助页多说了没用的话'); await see(g, '求助-' + city)
        await g.tap('#stop .go'); await g.wait_for_selector('#ask:not([hidden])')
        await g.goto(g.url.split('#')[0] + '#home'); await g.wait_for_selector('#home:not([hidden])'); want(not await g.is_visible('#pending'), '刚问的不催'); await g.clock.set_fixed_time('2027-01-09T09:30:00+08:00'); await g.reload(); await g.wait_for_selector('#pending:not([hidden])'); want('有结果了吗' in (await g.inner_text('#pending')).replace('\n', ''), '过几天提一句'); await see(g, '首页催问事')
        await g.tap('#pending'); await g.wait_for_selector('#w-done:not([hidden])'); await see(g, '问-点结果'); await g.tap('#w-done .tiles button >> nth=0'); want('说中了，记下了' in await g.inner_text('#w-done .saved'), '说中了'); await g.wait_for_timeout(400); await see(g, '问-说中了'); await g.tap('#w-done .saved button'); await g.tap('#w-done .tiles button >> nth=2'); want('先放着' in await g.inner_text('#w-done .saved'), '还不知道')
        await g.tap('#w-done .saved a'); await g.wait_for_selector('#w-games .game'); want(await g.locator('#w-games .game').count() == n and '还不知道的 1 次' in await g.inner_text('#w-score'), '问事记录'); await see(g, '问-记录'); await g.tap('#tab-mj'); await g.wait_for_selector('#log-mj:not([hidden])'); want('还没有记录' in (await g.inner_text('#games')).replace('\n', ''), '两种记录分开'); await see(g, '问-记录-麻将空')
        await g.context.close()
    async def oldask():      # 以前写过字的记录：看得见、存得下、读得回来
        g = await page(clock='2027-03-01T12:00:00+08:00', init="Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true })"); await thing(g, 'cai', 'debt'); await g.evaluate("() => { const d = JSON.parse(localStorage.qike); d.asks[0].q = '那笔钱能不能要回来'; localStorage.qike = JSON.stringify(d); }"); h = g.url.split('#')[1]
        await g.goto(g.url.split('#')[0] + '#log/ask'); await g.reload(); await g.wait_for_selector('#w-games .game'); want('那笔钱能不能要回来' in (await g.inner_text('#w-games')).replace('\n', ''), '记录里要看得见以前写的字'); await see(g, '老记录')
        async with g.expect_download() as d: await g.tap('#save-out')
        saved = open(await (await d.value).path(), encoding='utf8').read(); want('那笔钱' in saved, '存出来要带着字'); await g.tap('.wipe .ask'); await g.tap('.wipe .yes'); await g.set_input_files('#spare-file', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': saved.encode()}); await g.wait_for_selector('#w-games .game'); want('那笔钱' in (await g.inner_text('#w-games')).replace('\n', ''), '读回来字还在')
        await g.goto(g.url.split('#')[0] + '#' + h); await g.wait_for_selector('#ask-answer:not([hidden])'); want('你写的是' not in await g.inner_text('#ask-answer') and '答案只看你点的' in await g.inner_text('#w-read'), '答案页不再说写的字'); await g.context.close()
    async def both():      # 老记录不丢、两种一起存一起读、满 30 次
        g = await page(clock='2027-03-01T12:00:00+08:00', init="Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true })"); await ask(g); await g.evaluate("() => { const d = JSON.parse(localStorage.qike); delete d.asks; localStorage.qike = JSON.stringify(d); }")
        old = await g.evaluate('localStorage.qike'); await g.reload(); await thing(g, 'qing', 'pre'); want(await g.evaluate("JSON.parse(localStorage.qike).list.length") == 1, '老的打麻将记录丢了')
        await g.evaluate('''() => { const d = JSON.parse(localStorage.qike), r = d.asks[0]; for (let i = 0; i < 40; i++) d.asks.push({ ...r, id: 'q' + i, date: '2027-0' + (1 + (i / 28 | 0)) + '-' + String(1 + i % 28).padStart(2, '0'), at: i, answer: { ...r.answer, verdict: i < 24 ? 'go' : i < 34 ? 'no' : 'half' }, result: i % 3 ? 'yes' : 'no' }); localStorage.qike = JSON.stringify(d); }''')
        await g.goto(g.url.split('#')[0] + '#log/ask'); await g.reload(); await g.wait_for_selector('#w-games .game'); t = re.sub(r'\s', '', await g.inner_text('#w-score')); want('34次里说中22次' in t and '一半一半的6次' in t and '求财0次' in t, '满 30 次 ' + t[:200]); await see(g, '问-满30次')
        async with g.expect_download() as d: await g.tap('#save-out')
        saved = open(await (await d.value).path(), encoding='utf8').read(); await g.tap('.wipe .ask'); want('打麻将 1 次' in await g.inner_text('#wipe') and '问事 41 次' in await g.inner_text('#wipe'), '清空前说清楚有几条'); await see(g, '问-清空前'); await g.tap('.wipe .yes')
        async def read(t): await g.set_input_files('#spare-file', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': t.encode()}); await g.wait_for_function("document.querySelector('#said').textContent"); return (await g.inner_text('#said')).replace('\n', '')
        r = await read(saved); want('多了 1 场' in r and '多了 41 件事' in r, '两种一起读回来 ' + r); r = await read(saved); want('都已经有了' in r, '再读不重复 ' + r)
        await g.tap('.wipe .ask'); await g.tap('.wipe .yes'); r = await read(json.dumps({'app': 'qike', 'v': 1, 'list': json.loads(old)['list']})); want('多了 1 场' in r, '以前存的文件也读得回来 ' + r); await g.context.close()
    async def full():      # 满 30 次
        g = await page(clock='2027-03-01T12:00:00+08:00'); await ask(g)
        await g.evaluate('''() => { const d = JSON.parse(localStorage.qike), r = d.list[0]; d.list = []; const p = (v, res, i) => d.list.push({ ...r, id: 'x' + i, date: '2027-01-' + String(1 + i % 28).padStart(2, '0'), startMin: 60 * (i / 28 | 0) + 780, at: Date.UTC(2026, 11, 1), answer: { ...r.answer, verdict: v }, result: res });
          let i = 0; for (; i < 14; i++) p('go', 'win', i); for (; i < 20; i++) p('go', 'lose', i); for (; i < 27; i++) p('no', 'lose', i); for (; i < 31; i++) p('no', 'win', i); p('half', 'win', 31); p('half', 'lose', 32); p('go', 'even', 33); p('go', null, 34); localStorage.qike = JSON.stringify(d); }''')
        await g.goto(g.url.split('#')[0] + '#log'); await g.reload(); await g.wait_for_selector('#games .game'); t = re.sub(r'\s', '', await g.inner_text('#score'))
        want('31次里说中21次' in t and '能对18次' in t and '一半一半的2次' in t and '打平1次' in t, '满 30 次的成绩不对 ' + t); await see(g, '满30次'); await g.context.close()
    async def soon():
        g = await page(zone='America/New_York', clock='2027-01-02T01:20:00+08:00'); await form(g); want(await g.input_value('#from') == '1500' and '1月1日' in await g.inner_text('#d0'), '国外时区、凌晨也按北京的前一天算'); await see(g, '凌晨填写')
        await ask(g, quick=1); want((await g.inner_text('#a-when')).startswith('1月2日'), '凌晨起课落到真的那一天'); await g.context.close()
    async def small(w, h, v):
        async with sem:
            g = await page(w, h); await form(g) if v == 'mj' else await g.goto(g.url.split('#')[0] + '#' + v); await g.wait_for_timeout(500); await see(g, v); await g.context.close()
    jobs = [walk(), wenwalk(), oldask(), both(), locked(), broken(), spare(), full(), soon()] + [wen(y, 390) for y in ('go', 'half', 'no', 'split', 'long', 'bare')] + [wen(y, w) for y, w in (('long', 340), ('split', 340), ('no', 430), ('go', 820), ('split', 1000), ('go', 1440), ('half', 1440), ('split', 1440), ('long', 1440), ('long', 1920), ('split', 700))] + ([pick(i, *x) for i, x in enumerate(PICKS)] + [bulk(k, 390) for k in range(4)] + [bulk(k, w) for k, w in ((0, 340), (1, 430), (2, 1000), (3, 1440))] + ([bulkw(k, w) for k, w in ((0, 390), (1, 390), (2, 390), (3, 390), (0, 340), (1, 430), (2, 700), (3, 1000), (0, 1440))] if not WEN else []) if REAL else [answer(y, 390) for y in YANG]) + [answer(y, w) for y, w in ([] if REAL else [('go', 340), ('eight', 340), ('longer', 340), ('night', 340), ('go', 430), ('half', 820), ('no', 1000), ('go', 1440), ('go', 1920), ('longer', 1920), ('go', 700), ('eight', 900), ('eight', 1440), ('night', 1440), ('half', 1440)])] + [small(w, h, v) for w, h, v in [(700, 900, 'home'), (900, 900, 'log'), (700, 900, 'ask'), (340, 640, 'home'), (340, 640, 'mj'), (1440, 900, 'home'), (1440, 900, 'mj'), (1440, 900, 'log'), (1440, 900, 'ask'), (820, 1100, 'mj')]]
    for i, r in enumerate(await asyncio.gather(*jobs, return_exceptions=True)):
        if isinstance(r, BaseException): want(False, f'{kind} 第 {i} 项没跑完：{type(r).__name__} {str(r)[:400]}')
    await b.close()

async def main():
    if SHOT: os.makedirs(SHOT, exist_ok=True)
    s = subprocess.Popen([sys.executable, '-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', ROOT] if DIST else ['node', f'{ROOT}/tools/预览.mjs', '0'] + (WEN if REAL else ['--jia']), stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    gl = set(subprocess.check_output(['node', '--input-type=module', '-e', "import{glyphs}from'./tools/字体/字体里的字.mjs';process.stdout.write([...glyphs('web/字体/正文.woff2')].join(''))"], cwd=ROOT, text=True))
    try:
        U = re.search(r'http://[^\s)]+', s.stdout.readline())[0]
        async with async_playwright() as p: await asyncio.gather(*[go(k, p, U, gl) for k in KINDS])
    finally: s.kill()
    print('有 %d 处不对' % len(fails) if fails else '全部通过'); sys.exit(bool(fails))
if __name__ == '__main__': asyncio.run(main())
