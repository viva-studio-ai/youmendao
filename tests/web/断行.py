# 拿真答案批量量断行：python3 tests/web/断行.py [--dist] [--列]。要装 playwright 和 jieba（MIT，只在这里当裁判，网页不用它）。
# 裁判跟网页自己的切词办法无关：把每一行真正断在哪里读出来，落在 jieba 的词中间、时间段中间，或者标点跑到行首，都算不对。
import asyncio, collections, logging, os, re, subprocess, sys
import jieba
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); AT = sys.argv.index('--dist') + 1 if '--dist' in sys.argv else 0; DIST = AT and (sys.argv[AT] if AT < len(sys.argv) and not sys.argv[AT].startswith('-') else 'dist')
jieba.setLogLevel(logging.ERROR)
for w in '赢面 不声不响 前几把 头几把 头几圈 一把接一把 手气 牌桌 上桌 那会儿 那段 这回 见好就收 不往 等不来 补不上 填不上 守不住 留不住 拿不准 说不准 抓不住'.split(): jieba.add_word(w)
TIME = r'(?:早上|中午|下午|晚上|半夜|凌晨)?\d+点(?:半|一刻|三刻)?'
SPAN = re.compile(f'{TIME}到{TIME}(?:那段)?|{TIME}(?:以前|以后|那段|起)?|\\d+月\\d+日 ?(?:周.)?|\\d+[ \u00a0]次')
READ = r'''() => { const out = []; for (const e of document.querySelectorAll('.view:not([hidden]) *')) {
  if (e.closest('svg,.sr,.page,button,.leaf,select,[aria-hidden=true],.verdict,.go') || !e.getClientRects().length || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || e.parentElement.closest('[data-seen]')) continue;
  e.dataset.seen = 1; const w = document.createTreeWalker(e, 4), lines = []; let top = null, n;
  while (n = w.nextNode()) for (let i = 0; i < n.data.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (!b.width) { if (lines.length) lines[lines.length - 1] += n.data[i]; continue; }
    const y = b.top + b.height / 2; if (top === null || Math.abs(y - top) > b.height * .6) { lines.push(''); top = y; } lines[lines.length - 1] += n.data[i]; }
  out.push([e.closest('[id]').id + ' ' + e.className, lines]); }
  document.querySelectorAll('[data-seen]').forEach(e => delete e.dataset.seen); return out; }'''
def judge(lines):
    text = ''.join(lines); cut = []; n = 0
    for l in lines[:-1]: n += len(l); cut.append(n)
    if not cut: return [], []
    whole = [(m.start(), m.end(), '时间段') for m in SPAN.finditer(text)]; at = 0
    for w in jieba.cut(text, HMM=False):
        if len(w) > 1 and re.search(r'[\u4e00-\u9fff]', w): whole.append((at, at + len(w), '词'))
        at += len(w)
    bad, mid = [], []
    for c in cut:
        show = text[max(0, c - 9):c] + ' / ' + text[c:c + 7]; why = {k for a, b, k in whole if a < c < b}
        if re.match(r'[，。、：；？！」』）》”’…]', text[c:]): why.add('标点在行首')
        if why: bad.append(('、'.join(sorted(why)), show))
        elif not re.search(r'[，。、：；？！」）\s]$', text[:c]): mid.append(show)
    return bad, mid
async def main():
    s = subprocess.Popen([sys.executable, '-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', ROOT] if DIST else ['node', f'{ROOT}/tools/预览.mjs', '0', '--jia-wen'] if not os.path.exists(f'{ROOT}/src/answer/wenshi.js') else ['node', f'{ROOT}/tools/预览.mjs', '0'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    U = re.search(r'http://[^\s)]+', s.stdout.readline())[0] + (DIST + '/' if DIST else 'web/'); up = './' if DIST else '../'; total = 0
    try:
        async with async_playwright() as p:
            bs = {k: await getattr(p, k).launch() for k in ('webkit', 'chromium')}
            async def run(k, part, width):
                g = await (await bs[k].new_context(viewport={'width': width, 'height': 844})).new_page(); await g.goto(U + '#mj'); await g.wait_for_function("document.querySelector('#from').options.length > 0")
                return k, width, await g.evaluate('''async ([part, up, read]) => { const at = p => import(new URL(p, document.baseURI)); const [A, T, P, M, F] = await Promise.all([at('答案.js'), at('时间.js'), at(up + 'src/pan/index.js'), at(up + 'src/answer/index.js'), at(up + 'src/answer/time.js')]), cs = await (await fetch(up + 'data/cities.json')).json(), out = [], READ = eval(read);
                  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'mj-answer'); const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r)));
                  for (let i = part; i < 600; i += 3) { const a = 300 + i * 7 % 48 * 30, L = [180, 240, 360, 480, 720][i % 5], c = cs[i * 17 % cs.length], q = { ...T.real(T.addDays('2026-12-29', i * 2), a, a + L), lng: c.lng, lat: c.lat, city: c.name };
                    A.draw({ ...q, answer: M.majiangAnswer(P.paiPan(q), q) }, F.fmtTime, false); document.querySelector('#a-book').open = true; if (i === part) { await document.fonts.ready; await frame(); await frame(); } document.querySelector('#a-book').ontoggle();
                    out.push(...READ().filter(x => x[1].length > 1)); }
                  // 问件事：缺了断语时用编造的几份，每种情况都画一遍
                  const [Z, R, W, C, H] = await Promise.all([at('问事.js'), at('三类.js'), at(up + 'src/answer/wenshi.js'), at('求助.js'), at('断行.js')]); document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'ask-answer'); let i = part;
                  for (let t = 0; t < 4; t++) for (const [kind, x] of Object.entries(R.KIND)) for (const stage in x.stage) { i += 3; const q = { date: T.addDays('2026-12-29', i * 5), minute: i * 97 % 1440, kind, stage, sex: [null, 'm', 'f'][i % 3], ref: [null, true, false][i % 3] };
                    const a = W.wen ? Object.values(W.wen)[i % 6] : W.wenshiAnswer(P.paiPan({ ...q, startMin: q.minute, endMin: q.minute + 1, lng: 113.6, lat: 22.3 })[0], q);
                    Z.drawAsk({ ...q, prov: ['广东', '香港'][i % 2], answer: a }, false, i % 2); document.querySelector('#w-book').open = true; document.querySelector('#w-book').ontoggle?.(); out.push(...READ().filter(x => x[1].length > 1)); }
                  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'stop'); for (const pr of ['广东', '香港', '澳门', '台湾']) { document.querySelector('#stop-calls').replaceChildren(...C.calls(pr).map(c => { const li = document.createElement('li'); li.append(H.make('p', '', c[1])); return li; })); H.settle(); out.push(...READ().filter(x => x[1].length > 1)); }
                  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'ask'); for (const k in R.KIND) { document.querySelector(`#form-ask [value=${k}]`).click(); H.settle(); out.push(...READ().filter(x => x[1].length > 1)); }
                  return out; }''', [part, up, READ])
            res = await asyncio.gather(*[run(k, part, w) for k in bs for part, w in ((0, 390), (1, 390), (2, 390), (0, 340), (1, 430))])
    finally: s.kill()
    seen = collections.Counter(); mids = collections.Counter()
    for k in ('webkit', 'chromium'):
        n = b = m = 0; kinds = collections.Counter()
        for kk, w, rows in res:
            if kk != k: continue
            for where, lines in rows:
                bad, mid = judge(lines); n += len(lines) - 1; b += len(bad); m += len(mid)
                for why, show in bad: kinds[why] += 1; seen[(why, show)] += 1
                for x in mid: mids[x] += 1
        total += b; print(f'{k}：1000 份真答案，换行 {n} 处，断错 {b} 处 {dict(kinds)}；断在一句中间但没拆词 {m} 处')
    if '--列' in sys.argv:
        for (why, show), c in seen.most_common(400): print(c, why, show)
        print('---- 断在一句中间的，不重样 %d 种' % len(mids)); [print(c, x) for x, c in mids.most_common(500)]
    sys.exit(bool(total))
asyncio.run(main())
