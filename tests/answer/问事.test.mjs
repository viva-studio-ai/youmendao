// 跑法：node --test tests/answer/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import DATA from '../../src/answer/wenshi-data.js';
import * as H from '../../src/answer/wenshi-hua.js';
import { wenshiAnswer, STAGES } from '../../src/answer/wenshi.js';
import { paiPan } from '../../src/pan/index.js';
import { siKe, sanChuan, tianJiang, liuQin, xunKong } from '../../src/pan/liuren.js';
import { look5, byLeiShen, Q } from '../../src/answer/leishen.js';
import { lineTone, faults, BANNED, twoSided, hollow } from './问事口气.mjs';

const read = f => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8')), CITY = read('cities.json');
const FILE = { cai: 'qiucai', qing: 'hunyin', gong: 'gongming' }, V = { good: 'go', mixed: 'half', bad: 'no' };
// 出处里也不拿出来的：骂人的、讲纳妾入赘的
const HURT = /淫|泆|悍|丑[恶陋]|微贱|卑微|愚蠢|两愚|不洁|不贞|暗疾|赘|纳妾|养媳|妨夫|损妻|不寿|凶暴|凶狠/;

test('网页用的数据跟 data/ask 是同一份', () => {
  for (const k in FILE) {
    const J = read(`ask/${FILE[k]}.json`); assert.deepEqual(DATA[k].ju, J.ju); assert.equal(DATA[k].duan.length, J.duan.length);
    DATA[k].duan.forEach((d, i) => { for (const f in d) assert.deepEqual(d[f], J.duan[i][f]); assert.equal(d.say, J.duan[i].say); });
  }
});

test('每一句都认得出口气，跟原文的好坏一致；没有不该说的', () => {
  const wrong = [], look = (t, want, at) => {
    const x = lineTone(t), m = BANNED.exec(t);
    if (m) wrong.push(`${at} 有「${m[0]}」：${t}`);
    if (want && x !== want) wrong.push(`${at} 该是 ${want}，听着像 ${x}：${t}`);
  };
  const used = {};
  for (const k in DATA) for (const d of DATA[k].duan) {
    if (d.qi) continue;
    if (HURT.test(d.cite ?? d.quote)) wrong.push(`出处里不该拿出来：${d.cite ?? d.quote}`);
    for (const c of d.cases ?? [d]) {
      if (c.say === '=弃' || c.say === '=准') { assert.ok(c.say === '=弃' || c.unsure || !d.yong.length, `${d.quote} 说不准的要标明`); continue; }
      if (V[c.level] === 'half' && c.say[0] !== '=' && d.yong.length && !twoSided(c.say)) wrong.push(`${d.quote} 只说了一面：${c.say}`);
      for (const s in c.at ?? {}) { look(c.at[s], V[c.level], `${d.quote} ${s}`); if (V[c.level] === 'half' && !twoSided(c.at[s])) wrong.push(`${d.quote} 只说了一面：${c.at[s]}`); }
      if (c.say[0] === '=') { assert.ok(H.POOL[k][c.say.slice(1)], `${k} ${c.say}`); (used[k + c.say] ??= new Set()).add(V[c.level]); } else look(c.say, V[c.level], d.quote);
      if (d.hou) { const x = lineTone(d.hou), v = V[c.level]; look(d.hou, null, d.quote); if ((v === 'go' && x === 'no') || (v === 'no' && x === 'go')) wrong.push(`${d.quote} 后半句：${d.hou}`); }
    }
    if (d.adv) assert.ok(H.ADV[d.adv], d.adv);
  }
  for (const k in H.POOL) for (const p in H.POOL[k]) { const s = used[k + '=' + p]; assert.ok(s, `${k} ${p} 没人用`); assert.equal(s.size, 1, `${k} ${p} 用在好坏不同的地方`); for (const t of [...H.POOL[k][p], ...Object.keys(H.POOL_AT).filter(a => STAGES[k].includes(a)).flatMap(a => H.POOL_AT[a][p] ?? [])]) { look(t, [...s][0], `${k} ${p}`); if (s.has('half') && !twoSided(t)) wrong.push(`${p} 只说了一面：${t}`); } }
  for (const a in H.POOL_AT) for (const p in H.POOL_AT[a]) assert.ok(H.POOL[Object.keys(STAGES).find(k => STAGES[k].includes(a))][p], `${a} ${p}`);
  const walk = (o, at, v) => { if (typeof o === 'string') return look(o, v === 'no' ? 'no' : null, at); for (const x in o) walk(o[x], `${at}.${x}`, ['go', 'half', 'no'].includes(x) ? x : v); };
  walk(H.SIGN, 'SIGN'); walk(H.PLAIN, 'PLAIN'); 
  for (const t of JSON.stringify([H.LOOK, H.SELF, H.SELF_REF, H.OTHER_SIDE, H.AGAIN_NO, H.TAIL, H.SUB, H.ADV, H.DO, H.AGAIN, H.ONCE, ]).match(/"[^"]*[\u4e00-\u9fff][^"]*"/g)) look(t, null, '句子库');      // 大字、第二行、怎么做，跟好坏对不对得上，在下面逐份查
  assert.deepEqual(wrong, []);
});

test('说能成、能到手的，都带着「多半」这类留余地的词', () => {
  const FULL = /(?<!多半|希望|倒也|就是|不|才|难|未必|也多半|能不)(能到手|能成|钱能来|能要回来|能谈成)/, out = [];
  for (const k in DATA) for (const d of DATA[k].duan) for (const c of d.cases ?? [d]) if (V[c.level] === 'go') for (const t of [c.say, ...Object.values(c.at ?? {})]) if (FULL.test(t)) out.push(t);
  for (const k in H.POOL) for (const p of ['成', '吉', '配', '益', '顺', '升', '快', '荐', '得', '旺', '送', '女', '自']) for (const t of H.POOL[k][p] ?? []) if (FULL.test(t)) out.push(t);
  assert.deepEqual([...new Set(out)], []); assert.match('这钱能到手', FULL);
});

test('查得出毛病：打架、说人坏话、叫人分手、劝投钱、说得太满', () => {
  const base = { verdict: 'no', headline: '不合适，先别定', sub: '这件事现在走得不顺，别急着定。', notice: null, why: '这件事现在难成。', happen: ['话多，容易说岔，不顺。'], advice: { title: '不行怎么化解', text: '先不谈以后。' }, again: '等有了变化再来看。', sources: [{ book: '没有出处', quote: '', forWhat: '归纳' }] };
  const i = { kind: 'qing', stage: 'dating' }, say = (x, want, inp = i) => { const f = faults({ ...base, ...x }, inp); assert.ok(f.some(t => t.includes(want)), `${want}\n${f.join('\n')}`); };
  assert.deepEqual(faults(base, i), []);
  say({ why: '两个人般配，能成。' }, '为什么听着像'); say({ happen: ['一步接一步，越走越顺。'] }, '情况听着像'); say({ sub: '可以往前走一步。' }, '又叫人去'); say({ headline: '合适，先别定' }, '大字开头不对');
  say({ verdict: 'go', headline: '合适，先别定', why: '这件事能成。', happen: ['有人从中说合。'] }, '又叫人别动');
  say({ advice: { title: '不行怎么化解', text: '看准了就自己去问。' } }, '又劝人马上去');
  say({ why: '对方人不好，这件事难成。' }, '人不好'); say({ advice: { title: '不行怎么化解', text: '早点分，换个人。' } }, '早点分'); say({ advice: { title: '不行怎么化解', text: '戴上红绳就好。' } }, '戴上');
  say({ why: '一定谈不成。' }, '一定'); say({ sub: '不顺，去买点基金。' }, '基金'); say({ happen: ['官鬼落空，不顺。'] }, '官鬼');
  say({ notice: null }, '没写别去投钱', { kind: 'cai', stage: 'other' }); say({ notice: null }, '没说书里没讲', { kind: 'qing', stage: 'split' });
  // 通读挑出来的六类
  say({ why: '古书这回没说到你这种情况，不硬猜。' }, '又答了不知道'); say({ headline: '一半一半，这回说不准', verdict: 'half' }, '又答了不知道');
  say({ why: '对方眼下不肯给，这阵子钱来得少。', happen: ['对方倒是肯给，还不到时候。'] }, '又好又不好', { kind: 'cai', stage: 'debt' });
  say({ notice: '书里这一条讲的是老规矩，放到现在不合适，没有用它。' }, '内部话'); say({ notice: '这回只看顺不顺。' }, '先说明不是该说的');
  say({}, '太扎心', { kind: 'qing', stage: 'marry' }); say({ why: '眼下时机没到，日子先别急着定。', happen: ['往前推会碰到阻碍。'] }, '扎了两遍', { kind: 'qing', stage: 'marry' }); say({ why: '这件事现在不顺。' }, '只说眼下时候不对', { kind: 'qing', stage: 'split' });
  say({ why: '眼下位子稳，千万别乱动，动了不顺。' }, '位子稳，又说不稳', { kind: 'gong', stage: 'keep' }); say({ why: '眼下没有合适的位子，难成。' }, '答成了求职', { kind: 'gong', stage: 'keep' });
  say({ why: '想做生意赚钱，多半落空。' }, '答成了生意', { kind: 'cai', stage: 'other' });
  // 第二遍通读挑出来的
  say({ why: '等了很久也轮不上，不顺。', advice: { title: '不行怎么化解', text: '先不急着答应，把钱、时间、路程三样问清楚。' } }, '还没人来找', { kind: 'gong', stage: 'find' });
  const go = { verdict: 'go', headline: '合适，安心做着', sub: '手上这份，眼下稳得住。', happen: ['有人从中说合。'], advice: { title: '怎么做更好', text: '把手上的事列清楚，按时交。' } };
  say({ ...go, why: '在职的有机会动一动。' }, '又说要挪动', { kind: 'gong', stage: 'keep' });
  say({ ...go, headline: '合适，可以开口提', sub: '眼下往上走，路是通的。', why: '眼下正顺，成的面大。', advice: { title: '怎么做更好', text: '挑一件看得见的事主动接下来，做完再开口。' } }, '又叫人先别提', { kind: 'gong', stage: 'up' });
  say({ why: '刚进来又出去，留不住。', happen: ['等了又等，还是没有进账。'] }, '又说没进来', { kind: 'cai', stage: 'biz' }); say({ why: '有好处，没名分。' }, '工作里说名分', { kind: 'gong', stage: 'find' });
  // 第三遍通读挑出来的
  say({ why: '眼下没人推一把，时候还没到。' }, '又说没人推', { kind: 'gong', stage: 'up', ref: true });
  say({ verdict: 'half', headline: '一半一半，再商量商量', sub: '别赶着定，商量好了再办。', why: '不算好，也不算坏。', happen: ['从头到尾都顺。'] }, '又说全都顺', { kind: 'qing', stage: 'marry' });
  say({ why: '来得很快，就怕中间有卡壳。', happen: ['用人的那头眼下没这个意思。'] }, '又说那头没意思', { kind: 'gong', stage: 'find' });
  say({ sub: '这会儿提，多半提不成。', why: '先有好处，后面守不住。' }, '又说先得到过', { kind: 'gong', stage: 'up' });
  say({ why: '眼下不宜往前推，会不顺。', happen: ['往前推会碰到阻碍。'] }, '整份都是空话', { kind: 'qing', stage: 'pre' }); say({ again: '等对方有了回应，再来问。' }, '又叫人等回应', { kind: 'qing', stage: 'pre' });
  const half = { verdict: 'half', headline: '一半一半，慢慢处', sub: '还没到定下来的时候。', happen: ['要慢慢来，急不来。'] };
  assert.deepEqual(faults({ ...base, ...half, why: '有希望成，就是来得慢。' }, i), []); say({ ...half, why: '能成，就是来得慢。' }, '只说了一面'); say({ ...half, why: '来得慢。' }, '只说了一面');
});

test('每条原文都写明用得上的情况；讲生意的不拿去答别的进账，讲求职的不拿去答留住现在的', () => {
  for (const k in DATA) for (const d of DATA[k].duan) {
    assert.ok(Array.isArray(d.yong) && d.yong.every(s => STAGES[k].includes(s)), d.quote); if (d.qi) assert.deepEqual(d.yong, [], d.quote); for (const s of d.jie ?? []) assert.ok(d.yong.includes(s), d.quote);
  }
  const yong = (k, q) => DATA[k].duan.find(d => d.quote.startsWith(q)).yong;
  for (const q of ['若求生意', '经商者折本', '大有生意', '惟利白手空拳', '与人交易', '折本无利', '合伙营生则利', '将本求者']) assert.deepEqual(yong('cai', q), ['biz'], q);
  assert.deepEqual(yong('cai', '可得。'), ['debt', 'biz', 'other']);
  for (const q of ['待时。', '难成。', '必得', '有成。', '可获高第']) assert.ok(!yong('gong', q).includes('keep'), q);
});

// 叫人守着、别动的，一条条对过原文：留住现在的该是哪一种
test('想留住现在的：叫人守着的原文，不许答成不稳', () => {
  const want = { '宜安卑处贱': 'go', '循分守职': 'go', '甚利，以退为进': 'go', '不宜躁进': 'half', '静守生气': 'half', '宜进不宜退': 'go', '安命自来': 'go', '可得，但宜静矣': 'go', '宜引退': 'no', '癸遁巳上': 'half', '旺禄临身，不宜妄动': 'half', '官爻入墓，养晦': 'half', '守静安分为佳': 'go', '禄带白虎，守静方吉': 'go', '宜退不宜进': 'no', '不利，且宜谨言': 'no', '仪神发用，中传日德禄马交驰': 'go', '食禄终身': 'go', '安心守职': 'go' };
  for (const q in want) { const p = { ...find('gong', q), zhouYe: '昼' }, a = ask(p, 'gong', 'keep'); assert.equal(a.verdict, want[q], `${q} ${a.why}`); assert.ok(!isSecond(a), q); }
  for (const q of ['待时。', '待时而行', '迟得，且宜勇退', '谨言慎行', '宜以退为进']) assert.ok(isSecond(ask(find('gong', q), 'gong', 'keep')), q);
  for (const q of ['任所不远，恐不能久任', '贵人乘丁', '功名可成，恐不能久']) assert.equal(ask(find('gong', q), 'gong', 'keep').verdict, 'no', q);
});

// 编造的盘。用了第二套看法的，出处里都写着
const isSecond = a => a.sources.some(s => /^第二种看法看了/.test(s.forWhat));
const c = (zhi, liuQin = '父母', kong = false, tianJiang = '白虎') => ({ zhi, liuQin, kong, tianJiang });
const pan = (riGanZhi, ju, more = {}) => ({ startMin: 600, endMin: 601, shiZhi: '巳', riGanZhi, ju, zhouYe: '昼', siKe: [], sanChuan: [c('子'), c('丑'), c('卯')], xunKong: [], gu: [], xu: [], ...more });
const ask = (p, kind, stage, more = {}) => { const input = { kind, stage, sex: null, ref: null, date: '2027-03-20', minute: 600, ...more }, a = wenshiAnswer(p, input); assert.deepEqual(faults(a, input), [], JSON.stringify(a, null, 1)); return a; };
const find = (k, q) => { const D = DATA[k], id = D.duan.findIndex(d => d.quote.startsWith(q)); for (const day in D.ju) { const j = D.ju[day].findIndex(x => x.includes(id)); if (j >= 0) return pan(day, j + 1); } throw new Error(q); };

test('男方女方分开说的：选了照《直指》，没选就用第二套，也要答得出来', () => {
  const p = find('qing', '占女则吉，占男则凶');
  assert.equal(ask(p, 'qing', 'dating', { sex: 'm' }).verdict, 'go'); assert.equal(ask(p, 'qing', 'dating', { sex: 'f' }).verdict, 'no');
  const n = ask(p, 'qing', 'dating'); assert.ok(isSecond(n)); assert.equal(n.notice, null);
});
test('同一条，要旧账和做生意意思不同；留下和求进意思不同；有没有人推荐意思不同', () => {
  let p = find('cai', '只利索债'); assert.equal(ask(p, 'cai', 'debt').verdict, 'go'); assert.match(ask(p, 'cai', 'debt').why, /旧账/); assert.equal(ask(p, 'cai', 'biz').verdict, 'no');
  p = find('cai', '合伙营生则利'); assert.equal(ask(p, 'cai', 'biz').verdict, 'go'); assert.ok(isSecond(ask(p, 'cai', 'other')));
  p = find('gong', '守静安分为佳'); assert.equal(ask(p, 'gong', 'keep').verdict, 'go'); assert.equal(ask(p, 'gong', 'up').verdict, 'no');
  p = find('gong', '有人举荐则吉'); assert.equal(ask(p, 'gong', 'up', { ref: true }).verdict, 'go'); assert.equal(ask(p, 'gong', 'up', { ref: false }).verdict, 'half');
});
test('《直指》没有对得上的话：改用第二套，写明用的是哪一套，不拿那句当依据', () => {
  const none = (p, kind, stage, more) => { const a = ask(p, kind, stage, more); assert.ok(isSecond(a)); for (const s of a.sources) if (s.book === '六壬直指御定') assert.match(s.forWhat, /没有拿来用/); return a; };
  assert.ok(!none(pan('乙丑', 2), 'qing', 'marry').sources.some(s => s.book === '六壬直指御定'));
  assert.ok(!none(find('qing', '宜赘婿'), 'qing', 'split').sources.some(s => /赘/.test(s.quote)));
  none(find('gong', '大利纳粟奏名'), 'gong', 'up'); none(find('gong', '可获高第'), 'gong', 'find'); none(find('gong', '主有迁转'), 'gong', 'find'); none(find('cai', '宜远动求之'), 'cai', 'biz');
  assert.equal(none(find('cai', '若求生意'), 'cai', 'other').notice, '别照这个去投钱。'); assert.equal(ask(find('cai', '若求生意'), 'cai', 'biz').verdict, 'no');
  assert.ok(!isSecond(ask(find('cai', '可得。'), 'cai', 'debt')), '《直指》有话的还是先听《直指》');
});

// 排盘的真盘：第几局、哪个时辰、昼夜都能指定
const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const real = (d, ju, day, shi) => {
  const gan = d % 10, zhi = d % 12, off = (13 - ju) % 12, T = tianJiang(gan, off, day), K = xunKong(d);
  return { riGanZhi: G[gan] + Z[zhi], ju, zhouYe: day ? '昼' : '夜', shiZhi: Z[shi], xunKong: K.map(k => Z[k]), siKe: siKe(gan, zhi, off).map(k => ({ shang: Z[k.up], xia: k.low === null ? G[gan] : Z[k.low], tianJiang: T[k.up] })), sanChuan: sanChuan(gan, zhi, off).chuan.map(z => ({ zhi: Z[z], liuQin: liuQin(gan, z), tianJiang: T[z], kong: K.includes(z) })) };
};
test('第二套：一处一票，好的多就好，坏的多就坏，一样多才一半一半；一半一半时两边都说', () => {
  let half = 0;
  for (let d = 0; d < 60; d++) for (let ju = 1; ju < 13; ju++) for (const kind in STAGES) for (const stage of STAGES[kind]) {
    const p = real(d, ju, true, d % 12), input = { kind, stage, sex: null, ref: null, date: '2027-03-20', minute: 600 }, { level, signs } = byLeiShen(p, input), n = signs.filter(x => x.v > 0).length, m = signs.length - n;
    assert.ok(signs.length >= 1 && signs.length <= 5); assert.equal(new Set(signs.map(x => x.key)).size, signs.length); assert.equal(level, n > m ? 'good' : n < m ? 'bad' : 'mixed');
    for (const x of signs) assert.ok(Object.values(Q).some(q => q.book === x.book && q.quote === x.quote));
    const a = wenshiAnswer(p, input); if (isSecond(a) && a.verdict === 'half') { half++; assert.match(a.why, /，可/); }
    const own = signs.find(x => x.key === 'self'); if (isSecond(a) && a.verdict !== 'half' && own && (own.v > 0) !== (a.verdict === 'go')) assert.equal(a.happen[0], H.SELF[stage][a.verdict === 'go' ? 2 : 3] + '。');
  }
  assert.ok(half > 50);
});
test('第二套：每种情况看的地方不一样', () => {
  const at = (p, kind, stage, sex = null) => look5(p, { kind, stage, sex, date: '2027-03-20' }).find(x => x.key === 'self');
  let differ = 0, all = 0;
  for (let d = 0; d < 60; d++) for (let ju = 1; ju < 13; ju++) { const p = real(d, ju, true, 4), v = ['debt', 'biz', 'other'].map(s => at(p, 'cai', s)?.v ?? 0); all++; differ += new Set(v).size > 1; }
  assert.ok(differ / all > 0.5);
  // 天后克日干，女贪男不肯：男的问，对方有意；女的问，对方没点头
  let seen = 0; for (let d = 0; d < 60; d++) for (let ju = 1; ju < 13; ju++) { const p = real(d, ju, true, 4), m = at(p, 'qing', 'pre', 'm'), f = at(p, 'qing', 'pre', 'f'); if (m?.quote === Q.houKeGan.quote) { seen++; assert.equal(m.v, 1); assert.equal(f.v, -1); } }
  assert.ok(seen > 20);
});
test('先说明只在要提醒时才有', () => {
  assert.match(ask(find('qing', '可成。'), 'qing', 'split').notice, /古书没讲闹矛盾、分开/); assert.equal(ask(find('qing', '可成。'), 'qing', 'marry').notice, null);
  assert.equal(ask(find('cai', '可得。'), 'cai', 'other').notice, '别照这个去投钱。'); assert.equal(ask(find('cai', '可得。'), 'cai', 'debt').notice, null);
  const g = s => ask(find('gong', '大吉。'), 'gong', s).notice; assert.match(g('find'), /古书没讲找工作/); assert.match(g('keep'), /古书没单讲保住工作/); assert.equal(g('up'), null);
});
test('准备结婚的、分开了的：不好的还是不好，换个说法', () => {
  const p = find('qing', '不成。'), m = ask(p, 'qing', 'marry'), s = ask(p, 'qing', 'split'), d = ask(p, 'qing', 'dating');
  assert.deepEqual([m.verdict, s.verdict, d.verdict], ['no', 'no', 'no']); assert.match(m.why, /日子先别急着定/); assert.match(s.why, /眼下谈和好，时候不对。$/);
});
test('原文带着劝告的，照原文说；没有的，写明是归纳', () => {
  const a = ask(find('cai', '宜速取之'), 'cai', 'debt'); assert.equal(a.verdict, 'half');
  const b = ask(find('cai', '止得本分之财，求之宜早'), 'cai', 'debt'); assert.match(b.advice.text, /趁早/); assert.ok(b.sources.some(s => s.book === '六壬直指御定' && /怎么做/.test(s.forWhat)));
  const d = ask(find('qing', '可成。'), 'qing', 'pre'); assert.ok(d.sources.some(s => s.book === '没有出处' && /怎么做/.test(s.forWhat)));
});
test('选错了类和情况会报错', () => { assert.throws(() => wenshiAnswer(pan('甲子', 1), { kind: 'cai', stage: 'pre' })); assert.throws(() => wenshiAnswer(pan('甲子', 1), {})); assert.throws(() => wenshiAnswer(null, { kind: 'cai', stage: 'debt' })); });

test('穷举：每一天、每一局、昼夜、每种情况都查一遍', () => {
  const bad = new Set(); let q = 7; const r = k => (q = q * 48271 % 2147483647) % k;
  for (let d = 0; d < 60; d++) for (let ju = 1; ju < 13; ju++) for (const day of [true, false]) for (const kind in STAGES) for (const stage of STAGES[kind]) for (const sex of kind === 'qing' ? ['m', 'f', null] : [null]) for (const ref of kind === 'gong' ? [true, false, null] : [null]) {
    const input = { kind, stage, sex, ref, date: `2027-${String(r(12) + 1).padStart(2, '0')}-20`, minute: 600 }, a = wenshiAnswer(real(d, ju, day, r(12)), input);
    for (const f of faults(a, input)) bad.add(`${stage} ${f}`);
    for (const s of a.sources) if (HURT.test(s.quote)) bad.add(`出处里有不该拿出来的话：${s.quote}`);
  }
  assert.deepEqual([...bad].slice(0, 20), []);
});

test('随机 6000 次：不打架、不缺项、没术语、不说人坏话、不叫人分手、不劝投钱', t => {
  let seed = 20270102; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], bad = [], n = {}, two = {}, empty = [0, 0], heads = new Set();
  for (let i = 0; i < 6000; i++) {
    const kind = ['cai', 'qing', 'gong'][i % 3], stage = pick(STAGES[kind]), city = pick(CITY), date = new Date(Date.UTC(2026, 11, 1) + Math.floor(rnd() * 1500) * 864e5).toISOString().slice(0, 10), minute = Math.floor(rnd() * 1440);
    const input = { kind, stage, sex: kind === 'qing' ? pick(['m', 'f', null]) : null, ref: kind === 'gong' ? pick([true, false, null]) : null, date, minute };
    const [p] = paiPan({ date, startMin: minute, endMin: minute + 1, lng: city.lng, lat: city.lat }), before = JSON.stringify(p), a = wenshiAnswer(p, input), f = faults(a, input);
    assert.equal(JSON.stringify(p), before); assert.deepEqual(wenshiAnswer(p, input), a);
    for (const s of a.sources) if (HURT.test(s.quote)) f.push(`出处里有不该拿出来的话：${s.quote}`);
    if (f.length) bad.push(`${JSON.stringify(input)}\n  ${f.join('\n  ')}`);
    (n[kind] ??= { go: 0, half: 0, no: 0 })[a.verdict]++; two[kind] = (two[kind] ?? 0) + isSecond(a); empty[0] += hollow(a.why); empty[1] += a.happen.every(hollow); heads.add(a.headline + a.sub + a.why);
  }
  for (const k in n) { t.diagnostic(`${k} 合适 ${n[k].go}，一半一半 ${n[k].half}，不合适 ${n[k].no}，其中用第二套的 ${two[k]}`); for (const v in n[k]) assert.ok(n[k][v] / 2000 < 0.9 && n[k][v] / 2000 > 0.05, `${k} ${v} ${n[k][v]}`); }
  t.diagnostic(`空话：为什么 ${empty[0]} 份，会是什么情况 ${empty[1]} 份`); assert.ok(empty[0] < 60 && empty[1] < 60, `空话超过 1%：${empty}`);
  assert.deepEqual(bad, []); assert.ok(heads.size > 1500);
});
