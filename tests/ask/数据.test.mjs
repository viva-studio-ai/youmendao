// 跑法：node --test tests/ask/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8'));
const F = { qiucai: read('ask/qiucai.json'), hunyin: read('ask/hunyin.json'), gongming: read('ask/gongming.json') }, MJ = read('zhiduan.json');
const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥', DAYS = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const quotes = (f, day, ju) => F[f].ju[day][ju - 1].map(i => F[f].duan[i].quote);
const missing = f => DAYS.flatMap(d => F[f].ju[d].flatMap((x, i) => x.length ? [] : [d + (i + 1)]));
const LEVEL = ['good', 'mixed', 'bad'];
const IF = { zhouYe: ['昼', '夜'], dui: ['男', '女'], shen: ['考', '求职', '在职'], wei: ['高', '低'], hang: ['公职', '经商'], dong: ['留下', '求进'], jian: ['有人推荐', '自己找'], cai: ['守', '外', '旧账', '合伙', '借本', '远处', '近处'] };

test('60 天各 12 局；缺的正好是登记过的', () => {
  for (const f in F) { assert.deepEqual(Object.keys(F[f].ju), DAYS); for (const d of DAYS) assert.equal(F[f].ju[d].length, 12); }
  assert.deepEqual(missing('qiucai'), ['甲子2', '甲子4', '甲子7', '乙丑9', '乙丑11', '丁未3', '戊申3', '戊申8', '己酉2', '己酉7']);
  assert.deepEqual(missing('hunyin'), ['乙丑2', '乙丑3', '乙丑4', '庚寅2', '庚子2']);
  assert.deepEqual(missing('gongming'), ['甲子1', '甲子2', '甲子4', '甲子5', '甲子6', '甲子7', '甲子8', '乙丑1', '乙丑8', '乙丑9', '乙丑12', '丙寅1', '丙寅2', '丙寅3', '丙寅4', '己巳4', '己巳6', '庚午3', '庚午4', '庚午7', '甲戌12', '癸未3', '癸巳10', '丁酉6', '丙午8', '戊申9']);
});

test('标错日子的、切错类的、串行的都改了', () => {
  assert.deepEqual(quotes('hunyin', '戊辰', 1), ['女求男，成就迟。']); assert.deepEqual(quotes('hunyin', '戊寅', 1), ['夜占可成，防女不永。']);
  assert.deepEqual(quotes('gongming', '戊辰', 1), ['应举得魁，仕得捧印。']); assert.deepEqual(quotes('gongming', '戊寅', 1), ['宜荫职，余防被劾。']);
  assert.deepEqual(quotes('gongming', '丁丑', 7), ['大利，多历旧任，同官极相得。']);
  assert.deepEqual(quotes('gongming', '乙巳', 4), ['财旺生官，或以人赀致位，但不利于终。']); assert.deepEqual(quotes('hunyin', '乙巳', 4), ['有阻。']);
  assert.deepEqual(quotes('hunyin', '庚午', 10), ['干上乘空，男家不吉；支上乘破，女家不吉。']);
  assert.deepEqual(quotes('hunyin', '癸丑', 5), ['不宜。']); assert.deepEqual(quotes('gongming', '丙辰', 11), ['财旺生官，即可到手。']);
  assert.deepEqual(quotes('hunyin', '庚子', 2), []); assert.ok(F.hunyin.meta.cuo['庚子2']);
  assert.equal(quotes('gongming', '丙寅', 6).length, 2);
  for (const f in F) for (const d of F[f].duan) assert.doesNotMatch(d.quote, /天时：|家宅：|婚姻：|胎产：|功名：|求财：|疾病：|出行：|行人：/, d.quote);
});

test('每条都有原文和判断；拿不准的按 mixed；分情况的有兜底', () => {
  for (const f in F) {
    const { duan, ju } = F[f], used = new Set(Object.values(ju).flat(2));
    duan.forEach((d, i) => {
      assert.equal(d.id, i); assert.ok(used.has(i), d.quote); assert.match(d.quote, /。$/); if (!d.qi) for (const c of d.cases ?? [d]) assert.ok(c.say, `${d.quote} 没有大白话`); if (d.qi) assert.ok(!('say' in d));
      assert.notEqual('level' in d, 'cases' in d, d.quote);
      for (const c of d.cases ?? [d]) { assert.ok(LEVEL.includes(c.level), d.quote); if (c.unsure) assert.equal(c.level, 'mixed', d.quote); }
      if (!d.cases) return;
      for (const { if: c } of d.cases) for (const k in c) assert.ok(IF[k] ? IF[k].includes(c[k]) : (k === 'nianGan' ? GAN.includes(c[k]) : k === 'yueGZ' ? DAYS.includes(c[k]) : ['yue', 'sui', 'shi', 'nian', 'nvNian'].includes(k) && [...c[k]].every(z => ZHI.includes(z))), `${d.quote} ${k}=${c[k]}`);
      const only = k => d.cases.filter(c => Object.keys(c.if).join() === k).map(c => c.if[k]);
      const last = Object.keys(d.cases.at(-1).if).length === 0;
      const year = new Set(only('yue').join('')).size === 12;                 // 春夏、秋冬各说一半，十二个月都有了
      assert.ok(last || year || ['zhouYe', 'dui', 'wei'].some(k => IF[k].every(v => only(k).includes(v))), `${d.quote} 没有兜底`);
      d.cases.slice(0, -1).forEach(c => assert.ok(Object.keys(c.if).length, `${d.quote} 兜底要放最后`));
    });
  }
});

test('感情：原文分了占男占女的，数据里都分了，没有看反', () => {
  const at = (q, dui, zhouYe) => { const d = F.hunyin.duan.find(x => x.quote.startsWith(q)); assert.ok(d, q); return (d.cases.find(({ if: c }) => (!c.dui || c.dui === dui) && (!c.zhouYe || c.zhouYe === zhouYe))).level; };
  assert.equal(at('官星落陷，占男不吉', '男'), 'bad'); assert.equal(at('官星空，女占男不吉', '男'), 'bad');
  assert.equal(at('昼夜青龙居干二课上', '男'), 'good'); assert.equal(at('昼夜青龙居干二课上', '女'), 'bad');
  assert.equal(at('占女则吉，占男则凶', '女'), 'good'); assert.equal(at('占女则吉，占男则凶', '男'), 'bad');
  assert.equal(at('夜将女占男吉，男占女不吉', '男', '夜'), 'good'); assert.equal(at('夜将女占男吉，男占女不吉', '女', '夜'), 'bad');
  assert.equal(at('占男昼吉，占女皆凶', '男', '昼'), 'good'); assert.equal(at('占男昼吉，占女皆凶', '女', '昼'), 'bad');
  const WEN = ['成不成', '合不合适', '对方怎么样', '谁就谁、谁益谁', '牵线过程'];
  for (const d of F.hunyin.duan) {
    assert.ok(d.wen.length && d.wen.every(w => WEN.includes(w)), d.quote);
    for (const s of d.shuo ?? []) assert.ok(['男方', '女方'].includes(s));
    if (d.fen) { assert.deepEqual(Object.keys(d.fen), ['成不成', '合不合适']); assert.notEqual(d.fen.成不成, d.fen.合不合适, d.quote); }
  }
});

test('工作：每条标了答哪一问、能推到哪；捐官丁艰不硬套，考试不推到找工作', () => {
  const NOW = ['找工作', '升职', '换工作', '保住现在的', '考试'], find = q => F.gongming.duan.find(d => d.quote.startsWith(q));
  for (const d of F.gongming.duan) {
    assert.ok(d.wen.length && Array.isArray(d.jin) && [...d.jin, ...(d.mian ?? [])].every(x => NOW.includes(x)), d.quote);
    assert.ok(!d.jin.includes('换工作'), '换工作只能算勉强');
    if (d.wen.every(w => ['花钱得官', '门荫丁艰等旧制', '武职、专门职务'].includes(w))) assert.deepEqual([d.jin, d.mian], [[], undefined], d.quote);
    if (d.wen.join() === '考试') assert.deepEqual(d.jin, ['考试'], d.quote);
  }
  assert.deepEqual(find('大利纳粟奏名').jin, []); assert.deepEqual(find('网罗高张，防丁艰').jin, []); assert.deepEqual(find('换职易位').mian, ['换工作']);
});

test('改明的规矩：慢算 mixed，守着的分留下和求进，旧制不影响好坏', () => {
  const h = q => F.hunyin.duan.find(d => d.quote === q), g = q => F.gongming.duan.find(d => d.quote === q);
  for (const q of ['吉，但宜迟合。', '迟合。', '迟合有喜。']) assert.equal(h(q).level, 'mixed', q);
  for (const q of ['夜占吉，可用，犹宜迟归。', '夜占吉，宜缓成。', '昼占不宜，夜占迟吉。']) assert.equal(h(q).cases.find(c => c.if.zhouYe === '夜').level, 'mixed', q);
  assert.equal(g('迟吉，主众人推荐。').level, 'mixed');
  for (const q of ['守静安分为佳，妄动有损。', '禄带白虎，守静方吉。', '宜安卑处贱，躁进则凶。', '安命自来，求进反退。']) assert.deepEqual(g(q).cases.map(c => [c.if.dong, c.level]), [['留下', 'good'], ['求进', 'bad'], [undefined, 'mixed']], q);
  assert.equal(g('大利纳粟奏名。').level, 'good'); assert.deepEqual(g('大利纳粟奏名。').jin, []);
  for (const f of ['hunyin', 'gongming']) for (const d of F[f].duan) if (/^(昼|夜)占[^，；]*。$/.test(d.quote)) assert.ok(d.cases.some(c => c.unsure), `${d.quote} 另一边要算拿不准`);
});

test('求财：原文、编号跟打麻将那份一样，只有讨债、合伙、守财这几类重标过', () => {
  assert.equal(F.qiucai.duan.length, MJ.duan.length);
  F.qiucai.duan.forEach((d, i) => {
    const m = MJ.duan[i]; assert.equal(d.quote, m.quote);
    if (d.gai) assert.ok(d.cases.some(c => c.if.cai || c.if.hang), d.quote);
    else { assert.equal(d.level, m.level, d.quote); assert.deepEqual(d.cases?.map(c => [c.if, c.level]), m.cases?.map(c => [c.if, c.level])); }
  });
  for (const d of DAYS) assert.deepEqual(F.qiucai.ju[d].map(x => x[0] ?? null), MJ.ju[d]);
});
