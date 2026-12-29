// 跑法：node --test tests/answer/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { majiangAnswer, decide } from '../../src/answer/index.js';
import { judge, yueZhi } from '../../src/answer/panduan.js';
import { fmtTime } from '../../src/answer/time.js';
import { paiPan } from '../../src/pan/index.js';
import { BANNED } from './词表.mjs';

const CITY = JSON.parse(readFileSync(new URL('../../data/cities.json', import.meta.url), 'utf8'));
const OPP = { 东: '西', 西: '东', 南: '北', 北: '南', 东南: '西北', 西北: '东南', 东北: '西南', 西南: '东北' };
/** 每条出处要么有书名加原文，要么写明没有出处；「会是什么情况」每一句都找得到来历 */
function sourced(a) {
  for (const s of a.sources) {
    for (const k of ['book', 'quote', 'forWhat']) assert.equal(typeof s[k], 'string', `出处缺 ${k}：${JSON.stringify(s)}`);
    assert.ok(s.forWhat.trim());
    if (s.book === '没有出处') { assert.equal(s.quote, ''); assert.match(s.forWhat, /归纳/); }
    else { assert.ok(BOOKS.includes(s.book), `不认识的书名：${s.book}`); assert.ok(s.quote.trim().length >= 2, `没有原文：${s.forWhat}`); }
  }
  for (const h of a.happen) { const when = a.slots.length > 1 ? h.split('，')[0] : '这一场'; assert.ok(a.sources.some(s => s.forWhat.startsWith(when + '会是什么情况')), `「${h}」在出处里找不到`); }
}
const BOOKS = ['六壬直指御定', '六壬银河櫂', '六壬大全', '六壬指南', '奇门遁甲秘笈大全'];
const KEYS = ['verdict', 'headline', 'sub', 'why', 'slots', 'happen', 'seat', 'wear', 'fallback', 'sources'];

// 编造的盘：只给要紧的几样，其余取不会触发别的规则的值
const c = (zhi, liuQin = '父母', kong = false, tianJiang = '太常') => ({ zhi, liuQin, kong, tianJiang });
const seg = (startMin, endMin, riGanZhi, ju, more = {}) => ({ startMin, endMin, shiZhi: '午', riGanZhi, ju, zhouYe: '昼', siKe: [], xunKong: ['戌', '亥'],
  sanChuan: [c('子'), c('丑'), c('卯')], gu: ['辰', '巳'], xu: ['戌', '亥'], ...more });

function check(a, from, to) {
  assert.deepEqual(Object.keys(a), KEYS);
  const word = { go: '能去，', half: '一半一半，', no: '不合适，' }[a.verdict];
  assert.ok(a.headline.startsWith(word), a.headline);
  // 时间条：首尾照用户选的，中间在一刻钟上，不断不叠，相邻的结论不同
  assert.equal(a.slots[0].startMin, from); assert.equal(a.slots.at(-1).endMin, to);
  a.slots.forEach((s, i) => {
    assert.ok(s.endMin > s.startMin);
    if (a.slots.length > 1) assert.ok(s.endMin - s.startMin >= 30, `${s.startMin} 到 ${s.endMin} 不到半小时`);
    if (i) { assert.equal(s.startMin, a.slots[i - 1].endMin); assert.equal(s.startMin % 15, 0); assert.notEqual(s.level, a.slots[i - 1].level); }
    assert.ok({ good: ['最好', '能打'], mixed: ['有赢有输'], bad: ['别打'] }[s.level].includes(s.label));
  });
  // 结论和时间条不打架
  const has = lv => a.slots.some(s => s.level === lv);
  if (a.verdict === 'go') assert.ok(has('good'));
  if (a.verdict === 'no') assert.ok(has('bad'));
  if (has('good')) assert.doesNotMatch(a.sub, /只好一点|好一点|松一点|好些/, a.sub);
  const RANK = { bad: 0, mixed: 1, good: 2 }, top = Math.max(...a.slots.map(s => RANK[s.level]));
  if (a.slots.length > 1 && a.slots.filter(s => RANK[s.level] === top).length > 1) assert.doesNotMatch(a.sub, /以后才|以后再|过了就收|到点就走|打完就走|别的时候|以前打|前面别当真/, a.sub);
  if (a.verdict !== 'go' && !has('good')) assert.doesNotMatch(a.headline + a.sub, /好时候|是好的|才好。|赢面/, a.sub);
  // 句子里的每个时间，都得是时间条的起止点；只有座位那句可以另报换座时间
  const times = new Set(a.slots.flatMap(s => [fmtTime(s.startMin), fmtTime(s.endMin)])), swap = (a.seat?.then ?? []).map(t => fmtTime(t.startMin));
  const inText = t => t.match(/\d+点(一刻|半|三刻)?/g) ?? [];
  for (const l of [a.headline, a.sub, a.why, ...a.happen, a.fallback.title, a.fallback.text, ...a.sources.map(s => s.forWhat)]) for (const t of inText(l)) assert.ok(times.has(t), `「${l}」里的 ${t} 时间条上没有`);
  for (const t of inText(a.seat?.note ?? '')) assert.ok(swap.includes(t), a.seat.note);
  // 句子：不缺、不重、没有漏填的空、不长、没有术语
  const lines = [a.headline, a.sub, a.why, ...a.happen, a.fallback.title, a.fallback.text];
  if (a.seat) lines.push(a.seat.note, ...(a.seat.square ? [a.seat.square] : [])); if (a.wear) lines.push(a.wear.note);
  for (const l of lines) {
    assert.ok(l && !/undefined|null|NaN|\{|\}|，，|。。|，。|。，|^[，。]|\d{3}/.test(l), l);
    assert.doesNotMatch(l, BANNED);
  }
  for (const l of [a.sub, a.why, ...a.happen, a.fallback.text]) assert.ok(l.endsWith('。'), l);
  assert.ok(a.headline.length <= 14, a.headline); assert.ok(a.sub.length <= 28, a.sub); assert.ok(a.why.length <= 80, a.why);
  assert.ok(a.happen.length >= 1 && a.happen.length <= 2 && new Set(a.happen).size === a.happen.length);
  a.happen.forEach(h => assert.ok(h.length <= 32, h)); assert.ok(a.fallback.text.length <= 70, a.fallback.text);
  const says = a.why.split('。').filter(Boolean); assert.equal(new Set(says).size, says.length);
  // 坐和穿
  if (a.seat) {
    assert.equal(OPP[a.seat.sit], a.seat.face);
    if (a.seat.then) { assert.equal(a.seat.then.length, 1); const t = a.seat.then[0]; assert.equal(OPP[t.sit], t.face); assert.notEqual(t.sit, a.seat.sit); assert.ok(t.startMin > from && t.startMin < to); }
  }
  assert.ok(a.wear.colors.length && a.wear.colors.every(x => ['黑', '深蓝', '红', '白', '金', '黄', '棕', '绿'].includes(x)));
  // 出处：说了是古书的就得有原文，没有的写明没有
  sourced(a);
  assert.ok(a.sources.some(s => s.forWhat.includes('坐哪里')) === !!a.seat);
}

test('钟点写法', () => {
  const want = { 0: '12点', 180: '3点', 195: '3点一刻', 210: '3点半', 225: '3点三刻', 720: '12点', 947: '3点三刻', 1080: '6点', 1440: '12点', 1530: '1点半' };
  for (const [m, t] of Object.entries(want)) assert.equal(fmtTime(+m), t);
});

test('合成一句的几条线', () => {
  const s = (...xs) => { let t = 0; return xs.map(([level, n]) => ({ level, startMin: t, endMin: t += n })); };
  assert.equal(decide(s(['good', 60])), 'go');
  assert.equal(decide(s(['mixed', 60])), 'half');
  assert.equal(decide(s(['bad', 60])), 'no');
  assert.equal(decide(s(['bad', 150], ['mixed', 120], ['good', 210])), 'go');     // 样稿那一场
  assert.equal(decide(s(['good', 40], ['bad', 60])), 'half');
  assert.equal(decide(s(['good', 20], ['bad', 80])), 'no');
  assert.equal(decide(s(['good', 30], ['bad', 70])), 'half');
  assert.equal(decide(s(['mixed', 60], ['bad', 60])), 'no');
});

test('编造的盘：前坏后好，说晚点去', () => {
  const a = majiangAnswer([seg(780, 900, '辛巳', 1), seg(900, 1080, '辛巳', 9)], { date: '2027-01-02' });
  check(a, 780, 1080);
  assert.equal(a.verdict, 'go'); assert.deepEqual(a.slots.map(s => s.label), ['别打', '最好']);
  assert.match(a.sub, /3点/); assert.match(a.fallback.title, /早去/); assert.deepEqual(a.wear.colors, ['黑', '深蓝']);
});

test('不到 20 分钟的小段并进旁边，结论不同按较差的算', () => {
  const bad = seg(0, 0, '辛巳', 1), good = seg(0, 0, '辛巳', 9);
  const at = (s, startMin, endMin) => ({ ...s, startMin, endMin });
  assert.deepEqual(majiangAnswer([at(good, 780, 900), at(bad, 900, 919)]).slots.map(s => s.level), ['bad']);
  assert.deepEqual(majiangAnswer([at(bad, 780, 900), at(good, 900, 919)]).slots.map(s => s.level), ['bad']);
  assert.deepEqual(majiangAnswer([at(good, 780, 900), at(bad, 900, 930)]).slots.map(s => [s.startMin, s.endMin]), [[780, 900], [900, 930]]);
  assert.deepEqual(majiangAnswer([at(good, 780, 787), at(bad, 787, 907), at(good, 907, 1000)]).slots.map(s => [s.endMin, s.level]), [[900, 'bad'], [1000, 'good']]);
  assert.equal(majiangAnswer([at(good, 780, 785)]).slots.length, 1);
});

test('凑到一刻钟以后，不到半小时的段也并掉，两头一样，并完再算整场', () => {
  const bad = seg(0, 0, '辛巳', 1), mixed = seg(0, 0, '辛巳', 8), good = seg(0, 0, '辛巳', 9);
  const at = (s, startMin, endMin) => ({ ...s, startMin, endMin });
  const run = (...xs) => { const a = majiangAnswer(xs); check(a, xs[0].startMin, xs.at(-1).endMin); return [a.verdict, ...a.slots.map(s => [s.startMin, s.endMin, s.level])]; };
  assert.deepEqual(run(at(good, 780, 802), at(bad, 802, 960)), ['no', [780, 960, 'bad']]);                             // 开头一刻钟的「最好」
  assert.deepEqual(run(at(good, 780, 960), at(bad, 960, 985)), ['no', [780, 985, 'bad']]);                             // 末尾，较差的盖过去
  assert.deepEqual(run(at(bad, 780, 900), at(good, 900, 922), at(mixed, 922, 1080)), ['half', [780, 900, 'bad'], [900, 1080, 'mixed']]);   // 中间，并进更长的那段
  assert.deepEqual(run(at(bad, 780, 900), at(mixed, 900, 922), at(bad, 922, 1080)), ['no', [780, 1080, 'bad']]);        // 并完两边连成一段
  assert.deepEqual(run(at(good, 780, 803), at(bad, 803, 960)), ['no', [780, 810, 'good'], [810, 960, 'bad']]);           // 凑完正好半小时，留着
});
test('咸宁那场：开头一刻钟的好时候不单列', () => {
  const c = CITY.find(x => x.name === '咸宁'), d = { date: '2027-06-10', startMin: 1140, endMin: 1500, lng: c.lng, lat: c.lat };
  const a = majiangAnswer(paiPan(d), d); check(a, 1140, 1500);
  assert.ok(a.slots[0].endMin >= 1170); assert.notEqual(a.slots[0].label, '最好');
});

test('相反的依据：两头都降为有赢有输，并附上那一条', () => {
  const empty = [c('寅', '妻财', true), c('丑'), c('子', '子孙')];
  let j = judge(seg(780, 900, '辛巳', 9, { sanChuan: empty }));
  assert.equal(j.level, 'mixed'); assert.equal(j.was, 'good'); assert.match(j.other.quote, /落空亡/);
  j = judge(seg(780, 900, '辛巳', 1, { sanChuan: [c('寅', '妻财'), c('丑'), c('亥', '子孙')] }));      // 末传生初传的财
  assert.equal(j.level, 'mixed'); assert.equal(j.was, 'bad'); assert.equal(j.other.book, '六壬大全');
  const a = majiangAnswer([seg(780, 900, '辛巳', 9, { sanChuan: empty })]);
  check(a, 780, 900); assert.equal(a.verdict, 'half'); assert.match(a.why, /^(能赢，也容易落空|有得赢，可不太牢靠)/); assert.ok(a.sources.some(s => /相反/.test(s.forWhat)));
});

test('书里没写的、对不上的，照实说', () => {
  const none = majiangAnswer([seg(780, 900, '甲子', 2)]); check(none, 780, 900);
  assert.equal(none.verdict, 'half'); assert.match(none.why, /准话|看不出/); assert.ok(none.sources.some(s => s.book === '没有出处' && /甲子日第2局/.test(s.forWhat)));
  const odd = majiangAnswer([seg(780, 900, '辛卯', 3)]); check(odd, 780, 900);
  assert.equal(odd.verdict, 'half'); assert.ok(odd.sources.some(s => /对不上/.test(s.forWhat)));
  assert.throws(() => majiangAnswer([seg(780, 900, '甲丑', 2)])); assert.throws(() => majiangAnswer([]));
});

test('看昼夜、月份、属相的断语', () => {
  const lv = (gz, ju, zhouYe, input) => judge(seg(780, 900, gz, ju, { zhouYe }), input).level;
  assert.equal(lv('戊辰', 1, '昼'), 'mixed'); assert.equal(lv('戊辰', 1, '夜'), 'bad');
  assert.equal(lv('戊辰', 5, '昼', { date: '2027-03-20' }), 'good'); assert.equal(lv('戊辰', 5, '昼', { date: '2027-11-20' }), 'bad'); assert.equal(lv('戊辰', 5, '昼'), 'mixed');
  assert.equal(yueZhi('2027-02-03'), '丑'); assert.equal(yueZhi('2027-02-05'), '寅'); assert.equal(yueZhi('2027-12-20'), '子'); assert.equal(yueZhi('2027-01-03'), '子');
  assert.equal(lv('壬戌', 4, '昼'), 'good');
  assert.equal(judge(seg(0, 60, '丁未', 7), { year: '1974' }).level, 'good'); assert.equal(judge(seg(0, 60, '丁未', 7), { year: '1970' }).level, 'mixed'); assert.equal(judge(seg(0, 60, '丁未', 7), { year: '' }).level, 'mixed');
});

test('换座位最多一次，小段不换；座位给不出就是 null', () => {
  const south = { gu: ['午', '未'], xu: ['子', '丑'] };
  const a = majiangAnswer([seg(780, 900, '辛巳', 9), seg(900, 1080, '辛巳', 10, south)]);
  assert.equal(a.seat.sit, '东南'); assert.deepEqual(a.seat.then, [{ startMin: 900, sit: '南', face: '北' }]); assert.match(a.seat.note, /3点以后换到南边/);
  assert.equal(majiangAnswer([seg(780, 900, '辛巳', 9), seg(900, 915, '辛巳', 10, south)]).seat.then, undefined);
  const n = majiangAnswer([seg(780, 900, '辛巳', 9, { gu: [] })]); assert.equal(n.seat, null); check(n, 780, 900);
});

// 真算盘随便抽
function* draw(n, seed) {
  const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const date = new Date(Date.UTC(2020, 0, 1) + Math.floor(rnd() * 7300) * 864e5).toISOString().slice(0, 10), city = CITY[Math.floor(rnd() * CITY.length)];
    const startMin = 480 + Math.floor(rnd() * 34) * 30, endMin = Math.min(1560, startMin + 60 + Math.floor(rnd() * 16) * 30);
    const input = { date, startMin, endMin, lng: city.lng, lat: city.lat, city: city.name, year: rnd() < 0.5 ? '' : String(1940 + Math.floor(rnd() * 65)) };
    yield [paiPan(input), input];
  }
}
test('真盘随便抽 500 个时段：不缺项、不打架、没术语；同样的输入同样的话', t => {
  const n = {}, heads = new Set(), whys = new Set();
  for (const [pan, input] of draw(500, 20261229)) {
    const before = JSON.stringify(pan), a = majiangAnswer(pan, input);
    try { check(a, input.startMin, input.endMin); } catch (e) { e.message = `${JSON.stringify(input)}\n${JSON.stringify(a, null, 1)}\n${e.message}`; throw e; }
    assert.equal(JSON.stringify(pan), before); assert.deepEqual(majiangAnswer(pan, input), a);
    n[a.verdict] = (n[a.verdict] ?? 0) + 1; heads.add(a.headline); whys.add(a.why);
  }
  t.diagnostic(`能去 ${n.go}，一半一半 ${n.half}，不合适 ${n.no}；大字 ${heads.size} 种，为什么 ${whys.size} 种`);
  for (const k of ['go', 'half', 'no']) assert.ok(n[k] / 500 < 0.9 && n[k] / 500 > 0.1, `${k} ${n[k]}`);
  assert.ok(heads.size >= 25); assert.ok(whys.size >= 380);
});
test('一段里包着两个时辰：只报这一段的起止，说书里讲得准的、时间长的那条', () => {
  const a = majiangAnswer([seg(780, 810, '辛巳', 6), seg(810, 930, '辛巳', 7), seg(930, 1050, '辛巳', 8), seg(1050, 1260, '辛巳', 9)]);
  check(a, 780, 1260);
  assert.match(a.why, /^3点半以前，(输的比赢的多，算下来亏|赢的填不上亏掉的)。5点半以后，/); assert.doesNotMatch(JSON.stringify(a), /1点半/);
});
test('跨度到 12 小时，钟点前面补早晚', () => {
  const [d, input] = [{ date: '2027-03-06', startMin: 480, endMin: 1560, lng: 113.58, lat: 22.27 }];
  const a = majiangAnswer(paiPan(d), d); check(a, 480, 1560);
  for (const m of (a.sub + a.why).matchAll(/(.{2})\d+点/g)) assert.match(m[1], /早上|中午|下午|晚上|凌晨|^.$/);
});

test('斜方向叫角、正方向叫边；斜方向补一句正着摆坐哪边，并标明没有出处', () => {
  const say = gu => { const a = majiangAnswer([seg(780, 900, '辛巳', 9, { gu })]); return [a, [a.seat.note, a.fallback.text, a.seat.square].join('')]; };
  for (const [gu, d, two] of [[['辰', '巳'], '东南', '坐东边或南边都行'], [['戌', '亥'], '西北', '坐西边或北边都行']]) {
    const [a, all] = say(gu); assert.equal(a.seat.sit, d); assert.ok(a.seat.square.includes(two)); assert.ok(!all.includes(d + '边'));
    assert.ok(a.sources.some(s => s.book === '没有出处' && s.forWhat.includes('正着摆')));
  }
  const [b, all] = say(['寅', '卯']); assert.equal(b.seat.square, undefined); assert.ok(!all.includes('东角')); assert.ok(!b.sources.some(s => s.forWhat.includes('正着摆')));
  const m = majiangAnswer([seg(780, 900, '辛巳', 9, { gu: ['午', '未'] }), seg(900, 1020, '辛巳', 9, { gu: ['辰', '巳'] })]);
  assert.match(m.seat.note, /3点以后换到东南角/); assert.match(m.seat.square, /换过去坐东边或南边都行/);
});

test('随机 500 场，出处逐条查：有书名加原文，或者写明没有出处', t => {
  const n = { 有原文: 0, 没有出处: 0, 暗里帮: 0, 平常话: 0 };
  for (const [pan, input] of draw(500, 675)) {
    const a = majiangAnswer(pan, input); sourced(a);
    for (const s of a.sources) { n[s.quote ? '有原文' : '没有出处']++; if (/会是什么情况/.test(s.forWhat)) { if (s.quote.includes('暗有人以财相助')) n.暗里帮++; if (!s.quote) n.平常话++; } }
  }
  t.diagnostic(JSON.stringify(n)); for (const k in n) assert.ok(n[k], `没抽到「${k}」这一类，等于没查`);
});
test('「有人放你一把」列得出《六壬大全》原文', () => {
  const input = { date: '2027-01-07', startMin: 360, endMin: 660, lng: 113.6, lat: 22.3 }, a = majiangAnswer(paiPan(input), input), s = a.sources.find(x => x.forWhat.startsWith('7点半以后会是什么情况'));
  assert.ok(a.happen.some(h => h.includes('放你一把'))); assert.equal(s.book, '六壬大全'); assert.match(s.quote, /必暗有人以财相助也/);
});
