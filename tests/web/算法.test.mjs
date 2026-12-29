import test from 'node:test';
import assert from 'node:assert/strict';
import { chunks, headline, lines } from '../../web/断行.js';
import { missing } from '../../tools/断词/生成词表.mjs';
import { nowAt, real, rangeText, slotTexts, spoken, stamp, addDays, weekText } from '../../web/时间.js';
import { findCity, exactCity } from '../../web/接口.js';
import * as book from '../../web/记录.js';
import { calls, careful } from '../../web/求助.js';
import { wen } from '../假数据/wenshi.js';
import { fmtTime } from '../假数据/time.js';
import { samples } from '../假数据/answer.js';

const wide = c => [...c.replaceAll('**', '')].reduce((n, x) => n + (/[\x20-\x7e\u00a0]/.test(x) ? .55 : 1), 0), cutAt = (t, room) => lines(t, room, wide, 1);
test('断行：时间段整个不拆，词不拆，标点不到行首，字一个不丢', () => {
  assert.deepEqual(cutAt('3点一刻到5点一刻赢面最大，打完就走。', 12.4), ['3点一刻到5点一刻', '赢面最大，打完就走。']);
  assert.deepEqual(cutAt('7点半那段赢得不声不响，散场一数才知道。', 16.4), ['7点半那段赢得不声不响，', '散场一数才知道。']);
  assert.deepEqual(cutAt('5点一刻以后前几把顺，后面要看紧。', 16.4), ['5点一刻以后前几把顺，', '后面要看紧。']);
  assert.deepEqual(cutAt('现在 1 次，满 30 次给你看说中几次。', 15.6), ['现在 1 次，', '满 30 次给你看说中几次。']);
  assert.deepEqual(cutAt('1月2日 周六，下午1点到晚上9点，杭州', 17), ['1月2日 周六，', '下午1点到晚上9点，杭州']);
  for (const a of Object.values(samples)) for (const t of [a.headline, a.sub, a.why, ...a.happen]) for (const room of [8, 11, 13, 16, 20]) {
    const l = cutAt(t, room); assert.equal(l.join(''), t); assert.ok(l.every(x => !/^[，。、：；？！」』）》]/.test(x)), l.join('|')); assert.ok(l.every(x => wide(x) <= room + 1), l.join('|'));
  }
});
test('答案里的长句都手工标过哪里能断', () => assert.equal(missing().join('、'), '', '在 tools/断词/断句.txt 里补上，再跑 node tools/断词/生成词表.mjs'));
test('大标题放得进墙上那一块，放不下的挪到下面，一个字不丢', () => {
  const room = { w: 43.5, h: 39.5, max: 22.5, min: 13, small: 10.7, smallMin: 8.7 };
  for (const t of ['能去', '别去，这场难赢', '一半一半，见好就收', '今天不合适', '要去可以，赢了钱就赶紧走，别等到后半夜。']) {
    const f = headline(t, room), all = [...f.big, ...f.small].join('') + f.left;
    assert.equal(all, t.replace(/。$/, '')); assert.equal([...headline(t, { ...room, bare: true }).big].join(''), headline(t, { ...room, bare: true }).big.join('').replace(/，$/, '')); assert.ok(f.big.length * f.bigSize * 1.08 + f.small.length * f.smallSize * 1.14 <= room.h + .01, t);
  }
});
test('时间说法', () => {
  assert.equal(rangeText(780, 1260, fmtTime), '下午1点到晚上9点');
  assert.equal(rangeText(1140, 1260, fmtTime), '晚上7点到9点');
  assert.equal(rangeText(1260, 1500, fmtTime), '晚上9点到凌晨1点');
  assert.equal(spoken(1440, fmtTime), '半夜12点'); assert.equal(spoken(720, fmtTime), '中午12点'); assert.equal(spoken(1920, fmtTime), '早上8点');
  assert.deepEqual(slotTexts([{ startMin: 750, endMin: 855 }, { startMin: 855, endMin: 1140 }, { startMin: 1140, endMin: 1485 }, { startMin: 1485, endMin: 1560 }], fmtTime), ['中午12点半到2点一刻', '2点一刻到7点', '晚上7点到12点三刻', '半夜12点三刻到2点']);
});
test('不管手机在哪个时区，都按北京时间；凌晨还算前一天', () => {
  assert.deepEqual(nowAt(Date.UTC(2027, 0, 2, 7, 20)), { date: '2027-01-02', min: 920, late: false });
  assert.deepEqual(nowAt(Date.UTC(2027, 0, 2, 17, 10)), { date: '2027-01-02', min: 1510, late: true });
  assert.deepEqual(real('2026-12-31', 1500, 1620), { date: '2027-01-01', startMin: 60, endMin: 180 });
  assert.deepEqual(real('2027-01-02', 1260, 1500), { date: '2027-01-02', startMin: 1260, endMin: 1500 });
  assert.equal(stamp('2027-01-02', 1500), Date.UTC(2027, 0, 2, 17)); assert.equal(addDays('2028-02-28', 1), '2028-02-29'); assert.equal(weekText('2027-01-02'), '周六');
});
test('找城市', async () => {
  const list = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../../data/cities.json', import.meta.url)));
  assert.equal(findCity(list, '杭')[0].name, '杭州'); assert.equal(exactCity(list, '杭州市').name, '杭州'); assert.equal(exactCity(list, '浙江杭州').name, '杭州'); assert.equal(findCity(list, '浙江省杭州市')[0]?.name, '杭州');
  assert.equal(exactCity(list, '杭'), null); assert.deepEqual(findCity(list, 'zzz'), []); assert.ok(findCity(list, '浙江').length > 10);
  for (const c of list) assert.ok(c.lng > 73 && c.lng < 136 && c.lat > 3 && c.lat < 54, c.name);
});

const box = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, removeItem: k => { delete m[k]; } }; };
const Q = (i, h = 13) => ({ date: addDays('2027-01-01', i), startMin: h * 60, endMin: h * 60 + 240, city: '杭州', prov: '浙江', lng: 120.2, lat: 30.3 });
const early = q => stamp(q.date, q.startMin) - 3600e3;
test('起课时锁定答案，之后只能改结果', () => {
  const b = box(), s = book.open(b), a = structuredClone(samples.go), { record, saved } = s.add(Q(0), a, early(Q(0)));
  assert.ok(saved); a.headline = '改了'; assert.equal(record.answer.headline, samples.go.headline);
  s.mark(record.id, 'win'); s.mark(record.id, 'lose'); s.mark(record.id, null); s.mark(record.id, 'even');
  const again = book.open(b); assert.equal(again.list.length, 1); assert.equal(again.list[0].result, 'even'); assert.equal(again.list[0].answer.headline, samples.go.headline);
  assert.equal(again.same(Q(0)).id, record.id); assert.equal(again.same(Q(1)), undefined); assert.deepEqual(again.city, { name: '杭州', prov: '浙江' });
  again.clear(); assert.equal(book.open(b).list.length, 0);
});
test('数说中几次：平局、一半一半、打完才算的都不混进来', () => {
  const s = book.open(box()); let i = 0;
  const put = (v, r, late) => { const q = Q(i++); const x = s.add(q, samples[v], late ? stamp(q.date, q.endMin) + 1 : early(q)); s.mark(x.record.id, r); };
  for (let k = 0; k < 12; k++) put('go', 'win'); for (let k = 0; k < 5; k++) put('go', 'lose'); for (let k = 0; k < 9; k++) put('no', 'lose'); for (let k = 0; k < 3; k++) put('no', 'win');
  put('go', 'even'); put('half', 'win'); put('half', 'lose'); put('half', 'even'); put('go', 'win', true); put('go', null);
  const r = book.score(s.list);
  assert.deepEqual(r, { n: 29, hit: 21, same: 15, even: 1, late: 1, half: { n: 3, win: 1, lose: 1, even: 1 }, side: '赢' });
});
test('读回来：合并不重复，答案用先起的，结果以这部手机为准，坏的跳过', () => {
  const s = book.open(box()), a = s.add(Q(0), samples.go, early(Q(0))).record, b = s.add(Q(1), samples.no, early(Q(1))).record; s.mark(a.id, 'win');
  const file = JSON.parse(s.pack()); file.list[0].result = 'lose'; file.list[1].result = 'even'; file.list.push({ ...file.list[0], date: '2027-03-01' }, null, { ...file.list[0], id: '../x' });
  file.list[1].at -= 5e6; file.list[1].answer.headline = '更早起的那份，算它';
  assert.deepEqual(s.unpack(JSON.stringify(file)), { added: 1, filled: 1, bad: 2, asks: 0, asksFilled: 0, saved: true });
  assert.equal(s.list.length, 3); assert.equal(s.find(a.id).result, 'win'); assert.equal(s.find(b.id).result, 'even'); assert.equal(s.find(b.id).answer.headline, '更早起的那份，算它'); assert.equal(new Set(s.list.map(r => r.id)).size, 3);
  assert.deepEqual(s.unpack(JSON.stringify(file)), { added: 0, filled: 0, bad: 2, asks: 0, asksFilled: 0, saved: true });
  const was = s.pack(0); for (const t of ['', 'null', '{}', '[]', '{"app":"qike","v":2,"list":[]}', '{"app":"qike","v":1}']) assert.throws(() => s.unpack(t)); assert.equal(s.pack(0), was);
});
test('真答案存进去再读出来，一处不差', async () => {
  const { paiPan } = await import('../../src/pan/index.js'), { majiangAnswer } = await import('../../src/answer/index.js');
  for (let i = 0; i < 300; i++) { const q = { ...Q(i, i % 24), endMin: i % 24 * 60 + 180 + i % 5 * 120 }, r = { id: 'a' + i, at: 1, ...q, answer: majiangAnswer(paiPan(q), q), result: null }; for (const s of r.answer.sources) { s.book ??= ''; s.quote ??= ''; } assert.deepEqual(book.sound(JSON.parse(JSON.stringify(r))), JSON.parse(JSON.stringify(r)), q.date); }
});
test('一条坏了不连累别的，原样的旧数据另留一份', () => {
  const b = box(), s = book.open(b); s.add(Q(0), samples.go); s.add(Q(1), samples.go); const d = JSON.parse(b.getItem('qike')); d.list.splice(1, 0, null, { id: 'x' }, 'x', { ...d.list[0], at: 'x' }); const raw = JSON.stringify(d); b.setItem('qike', raw);
  assert.equal(book.open(b).list.length, 2); assert.equal(b.getItem('qike-spare'), raw);
});
test('提醒存一份：点过结果的满 3 场，只提醒一次', () => {
  const b = box(), s = book.open(b); for (let i = 0; i < 3; i++) { assert.equal(s.remind, false); s.mark(s.add(Q(i), samples.go).record.id, 'win'); }
  assert.equal(s.remind, true); s.told(); assert.equal(book.open(b).remind, false);
});
test('手机不让存、存的东西坏了，都不崩', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'); Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('不让读'); } });
  try { const s = book.open(); const { record, saved } = s.add(Q(0), samples.go); assert.equal(saved, false); assert.equal(s.safe, false); s.mark(record.id, 'win'); assert.equal(s.find(record.id).result, 'win'); } finally { had ? Object.defineProperty(globalThis, 'localStorage', had) : delete globalThis.localStorage; }
  assert.equal(book.open({ getItem: () => '{坏', setItem() { throw new Error('满了'); } }).add(Q(0), samples.no).saved, false);
  assert.equal(book.open(null).list.length, 0);
});

test('求助电话按地方来，每个答案底下那句也是', () => {
  const nos = p => calls(p).map(c => c[0]).join(); assert.equal(nos('浙江'), '12356,110,120'); assert.equal(nos(undefined), '12356,110,120'); assert.equal(nos('香港'), '18111,999'); assert.equal(nos('澳门'), '28525222,999'); assert.equal(nos('台湾'), '1925,110,119');
  for (const p of ['浙江', '香港', '澳门', '台湾', '']) { assert.match(careful(p), /^大事别只看这个。看病找医生，打官司找律师。/); assert.ok(careful(p).includes(calls(p)[0][0])); }
});
const W = (day, minute, kind = 'qing', stage = 'dating') => ({ date: addDays('2027-01-01', day), minute, kind, stage, sex: null, ref: null, city: '杭州', prov: '浙江', lng: 120.2, lat: 30.3 });
test('问件事：同一天同一种情况只算一次，凌晨算前一天', () => {
  const s = book.open(box()); s.addAsk(W(0, 730), wen.no, 1);
  assert.ok(s.sameAsk(W(0, 1300))); assert.ok(s.sameAsk(W(1, 100))); assert.equal(s.sameAsk(W(1, 400)), undefined); assert.equal(s.sameAsk(W(0, 730, 'qing', 'pre')), undefined); assert.equal(s.sameAsk(W(0, 730, 'gong', 'up')), undefined);
});
test('问件事：存进去读出来一处不差，坏的跳过，跟打麻将分开', () => {
  const b = box(), s = book.open(b); s.add(Q(0), samples.go); for (const [i, a] of Object.values(wen).entries()) s.addAsk({ ...W(i, 600), q: '写一句' }, a, i + 1);
  assert.deepEqual(JSON.parse(JSON.stringify(book.open(b).asks)), JSON.parse(JSON.stringify(s.asks))); assert.equal(book.open(b).list.length, 1);
  const d = JSON.parse(b.getItem('qike')); d.asks.splice(2, 0, null, { ...d.asks[0], id: 'k1', kind: 'toString' }, { ...d.asks[0], id: 'k2', stage: 'find' }, { ...d.asks[0], id: 'k3', minute: 1440 }); b.setItem('qike', JSON.stringify(d));
  assert.equal(book.open(b).asks.length, Object.keys(wen).length); d.asks = 7; b.setItem('qike', JSON.stringify(d)); assert.equal(book.open(b).list.length, 1);
});
test('问件事：读回来合并，老文件没有这一块也行', () => {
  const s = book.open(box()), a = s.addAsk(W(0, 730), wen.no, 5).record; s.markAsk(a.id, 'unknown'); const file = JSON.parse(s.pack()); file.asks[0].result = 'yes'; file.asks[0].at = 3; file.asks[0].minute = 700; file.asks.push({ ...file.asks[0], date: '2027-02-01' }, 'x');
  const r = s.unpack(JSON.stringify(file)); assert.deepEqual([r.asks, r.asksFilled, r.bad, r.added], [1, 1, 1, 0]); assert.equal(s.asks.length, 2); assert.equal(s.findAsk(a.id).result, 'yes'); assert.equal(s.findAsk(a.id).minute, 700);
  delete file.asks; assert.deepEqual([s.unpack(JSON.stringify(file)).asks, s.asks.length], [0, 2]);
});
test('问件事：三类各算各的，一半一半和还不知道不混进来', () => {
  const s = book.open(box()); let i = 0; const put = (v, r, k = 'qing', st = 'pre') => { const x = s.addAsk(W(i++, 600, k, st), wen[v], i); s.markAsk(x.record.id, r); };
  for (let k = 0; k < 20; k++) put('go', k < 12 ? 'yes' : 'no'); for (let k = 0; k < 10; k++) put('no', k < 7 ? 'yes' : 'no'); put('half', 'yes'); put('half', 'no'); put('go', 'unknown'); put('go', 'yes', 'cai', 'biz');
  const r = book.scoreAsk(s.asks); assert.deepEqual(r.qing, { n: 30, hit: 19, same: 15, unknown: 1, half: { n: 2, hit: 1 }, side: '合适' }); assert.equal(r.cai.n, 1); assert.equal(r.gong.n, 0);
});

test('不用老 iPhone 不认的写法：正则里的往回看', async () => { const { readdirSync, readFileSync } = await import('node:fs'); for (const d of ['web', 'src/answer', 'src/pan']) for (const f of readdirSync(new URL(`../../${d}/`, import.meta.url)).filter(f => f.endsWith('.js'))) assert.ok(!/\(\?<[=!]/.test(readFileSync(new URL(`../../${d}/${f}`, import.meta.url), 'utf8')), `${d}/${f}`); });
test('以前写过字的记录：照样读得出、存得下、读得回来，合并也不丢字', () => {
  const b = box(), s = book.open(b), old = s.addAsk({ ...W(0, 600), q: '谈了两年，能不能成' }, wen.no, 5).record; s.addAsk(W(1, 600), wen.go, 6);
  const again = book.open(b); assert.equal(again.findAsk(old.id).q, '谈了两年，能不能成'); assert.ok(!('q' in again.asks[1])); const file = again.pack();
  const other = book.open(box()); other.unpack(file); assert.equal(other.asks[0].q, '谈了两年，能不能成');
  const third = book.open(box()); third.addAsk(W(0, 700), wen.no, 1); third.unpack(file); assert.equal(third.asks[0].minute, 700); assert.equal(third.asks[0].q, '谈了两年，能不能成');      // 答案用先起的那份，字留着
});
