// 跑法：node --test tests/answer/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import DATA from '../../src/answer/zhiduan.js';
import * as H from '../../src/answer/hua.js';
import { majiangAnswer } from '../../src/answer/index.js';
import { paiPan } from '../../src/pan/index.js';
import { lineTone, toneLevel, clashes } from './口气.mjs';

const KIND = { none: '赢不到', lose: '留不住', risk: '惹事' };

test('句子库里每一句都认得出口气，而且跟它该在的地方一致', () => {
  const wrong = [], look = (text, want) => {
    const t = text.replace(/。$/, ''), tone = lineTone(t);
    if (!tone || toneLevel(tone) !== (KIND[want] ? 'bad' : want) || (KIND[want] && tone !== KIND[want])) wrong.push(`${want}：${t}（听着像${tone}）`);
  };
  for (const d of DATA.duan) for (const c of d.cases ?? [d]) for (const s of c.say) look(s, c.kind ?? c.level);
  for (const row of Object.values(H.HAPPEN)) for (const k in row) for (const s of row[k]) look(s, k);
  for (const k in H.BY_TAG) for (const xs of Object.values(H.BY_TAG[k])) for (const s of xs) look(s, k);
  for (const k in H.PLAIN) for (const s of H.PLAIN[k]) look(s, k);
  for (const s of Object.values(H.TORN).flat()) look(s, 'mixed');
  for (const [k, want] of [['go', 'good'], ['half', 'mixed'], ['none', 'none'], ['lose', 'lose'], ['risk', 'risk']]) for (const s of H.SUB.flat[k]) look(s, want);
  assert.deepEqual(wrong, []);
});

// 没验证过的话，说好也要留余地
const FULL = /赢得到|就能赢|也能赢|都行|包赢|稳赢|赢得稳|赢面(很|最)大|越打越|能赢不少|(^|，)有人给你送|(^|，)能赢，/;
test('说能赢的句子都留着余地，不说死', () => {
  const good = [...DATA.duan.flatMap(d => (d.cases ?? [d]).filter(c => c.level === 'good').flatMap(c => c.say)), ...Object.values(H.HAPPEN).flatMap(r => r.good ?? []), ...Object.values(H.BY_TAG.good).flat(), ...H.PLAIN.good, ...H.SUB.flat.go, ...H.TAIL.go.flat, ...Object.values(H.SUB.good).flatMap(o => Object.values(o).flat())];
  assert.ok(good.length > 150); assert.deepEqual([...new Set(good)].filter(t => FULL.test(t)), []);
  for (const t of ['照平常的打法就能赢', '几点上桌都行', '赢面很大', '赢得到，别太急']) assert.match(t, FULL);
});

// 带多少钱跟能不能赢没有关系，不许连在一起说。「带多少钱先定好，输完就走」是劝人别输过头，只有这一句可以提带钱
const STAKE = /[少多不]带|带(?!着)[^，。]{0,3}(钱|本)|带(多|少|大)|空手|白手|本钱[^，。]{0,3}带|押|加注/;
test('不拿带多少钱说输赢；提本钱的，只能是说会输的', () => {
  const all = [], walk = o => typeof o === 'string' ? all.push(o) : o && typeof o === 'object' && Object.values(o).forEach(walk);
  walk({ ...H }); assert.ok(all.includes(H.LIMIT[0])); const stay = H.LIMIT[0];
  for (const d of DATA.duan) for (const c of d.cases ?? [d]) for (const t of c.say) { all.push(t); if (/本钱/.test(t)) assert.equal(c.level, 'bad', t); }
  assert.deepEqual(all.filter(t => t !== stay && STAKE.test(t)), []); assert.deepEqual(all.filter(t => /本钱/.test(t) && !DATA.duan.some(d => (d.cases ?? [d]).some(c => c.say.includes(t)))), []);
  for (let i = 0; i < 1500; i++) {
    const date = `2027-${String(1 + i % 12).padStart(2, '0')}-${String(1 + i * 5 % 28).padStart(2, '0')}`, startMin = 480 + i * 7 % 16 * 60, a = majiangAnswer(paiPan({ date, startMin, endMin: startMin + 60 + i % 9 * 60, lng: 104 }), { date });
    for (const t of [a.headline, a.sub, a.why, ...a.happen, a.fallback.title, a.fallback.text]) assert.doesNotMatch(t.replaceAll(stay, ''), STAKE);
  }
  for (const t of ['少带本钱才有得赢', '本钱带多了赚头薄', '带钱不多，反而打得顺', '多带点钱能赢']) assert.match(t, STAKE);
});

test('查得出打架：旧版被指出来的几场', () => {
  const s = (startMin, endMin, level, label) => ({ startMin, endMin, level, label });
  const say = (a, want) => assert.ok(clashes(a).some(x => x.startsWith(want)), `${want}\n${clashes(a).join('\n')}`);
  const mid = [s(660, 720, 'bad', '别打'), s(720, 960, 'mixed', '有赢有输'), s(960, 990, 'bad', '别打')], stop = { text: '坐北边。带多少钱先定好，输完就走。' };
  say({ verdict: 'half', slots: mid, sub: '12点到4点好一点，别的时候手紧些。', why: '', happen: [], fallback: stop }, '别打的时段说小点打');
  say({ verdict: 'half', slots: mid, sub: '12点到4点能小打，别的时候歇着。', why: '', happen: ['12点那段没什么大进大出。'], fallback: stop }, '时间没头没尾');
  say({ verdict: 'half', slots: mid, sub: '12点到4点能小打，别的时候歇着。', why: '12点以前，能赢到手。', happen: [], fallback: stop }, '标别打，话像能赢');
  const flat = [s(840, 1110, 'bad', '别打')];
  say({ verdict: 'no', slots: flat, sub: '这几个钟头，钱不往你这边来。', why: '赢了还得还回去。', happen: ['看着能赢的牌，总差一口气。'], fallback: { text: '坐东南角。赢了就收好，别再送回去。' } }, '不合适却像能赢');
  say({ verdict: 'no', slots: flat, sub: '这几个钟头，钱不往你这边来。', why: '赢了还得还回去。', happen: [], fallback: stop }, '同一段两种说法');
  const frag = [s(810, 930, 'mixed', '有赢有输'), s(930, 1050, 'bad', '别打'), s(1050, 1080, 'mixed', '有赢有输')];
  const two = { verdict: 'no', slots: frag, sub: '大半时候别打，能小打的都是零碎几段。', why: '3点半到5点半，你来我往，两边都没占到便宜。', happen: [], fallback: stop };
  say(two, '标别打，话像平手'); say(two, '说零碎，可有一段够一小时');
  say({ verdict: 'go', slots: [s(1080, 1125, 'mixed', '有赢有输'), s(1125, 1230, 'good', '最好')], sub: '前面小点打，6点三刻以后才是时候。', why: '', happen: [], fallback: { text: '照样坐北边。6点三刻以前小赢就收。' } }, '后面还有好时候，前面却叫人收');
  say({ verdict: 'half', slots: mid, sub: '好时候在12点到4点，标「别打」的别碰。', why: '', happen: [], fallback: stop }, '时间条还没出现就提标记');
  say({ verdict: 'go', slots: [s(960, 1125, 'good', '最好'), s(1125, 1290, 'mixed', '有赢有输')], sub: '趁6点三刻以前打，过了就收。', why: '', happen: [], fallback: stop }, '有赢有输的时段说歇着');
});

test('随机 2000 场，同一页前后不打架', t => {
  const CITY = JSON.parse(readFileSync(new URL('../../data/cities.json', import.meta.url), 'utf8'));
  let seed = 20270101; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, bad = [];
  for (let i = 0; i < 2000; i++) {
    const date = new Date(Date.UTC(2020, 0, 1) + Math.floor(rnd() * 7300) * 864e5).toISOString().slice(0, 10), c = CITY[Math.floor(rnd() * CITY.length)];
    const startMin = 480 + Math.floor(rnd() * 34) * 30, endMin = Math.min(1560, startMin + 60 + Math.floor(rnd() * 16) * 30);
    const q = { date, startMin, endMin, lng: c.lng, lat: c.lat, year: rnd() < 0.5 ? '' : String(1940 + Math.floor(rnd() * 65)) }, x = clashes(majiangAnswer(paiPan(q), q));
    if (x.length) bad.push(`${date} ${c.name} ${startMin}-${endMin}\n  ${x.join('\n  ')}`);
  }
  t.diagnostic(`打架 ${bad.length} 场`); assert.deepEqual(bad, []);
});
