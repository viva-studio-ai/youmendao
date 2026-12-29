// 跑法：node --test tests/answer/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import MODULE from '../../src/answer/zhiduan.js';
import * as HUA from '../../src/answer/hua.js';
import { BANNED } from './词表.mjs';

const DATA = JSON.parse(readFileSync(new URL('../../data/zhiduan.json', import.meta.url), 'utf8'));
const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const all = d => d.cases ?? [d];

test('给浏览器用的模块和 json 是同一份', () => assert.deepEqual(MODULE, DATA));

test('60 天各 12 局，缺的正好是登记过的 10 局', () => {
  const days = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
  assert.deepEqual(Object.keys(DATA.ju), days);
  const none = [], borrowed = [];
  for (const d of days) {
    assert.equal(DATA.ju[d].length, 12);
    DATA.ju[d].forEach((id, i) => { if (id === null) none.push(d + (i + 1)); else if (DATA.duan[id].from) borrowed.push(d + (i + 1)); });
  }
  assert.deepEqual(none, ['甲子2', '甲子4', '甲子7', '乙丑9', '乙丑11', '丁未3', '戊申3', '戊申8', '己酉2', '己酉7']);
  assert.equal(borrowed.length, 13);
});

test('电子本错的几处已经改对', () => {
  const q = (d, j) => DATA.duan[DATA.ju[d][j - 1]].quote;
  assert.equal(q('戊辰', 1), '昼占得田土，夜占费口舌。');      // 原书把戊辰误标成戊寅
  assert.equal(q('戊寅', 1), '艰难，夜占可得。');
  assert.equal(q('戊寅', 12), '无得。');
  assert.equal(q('庚子', 6), '财自随身，不求自至。');
  assert.equal(q('丙辰', 11), '宜速取之，迟则有变。');
  assert.equal(q('乙巳', 4), '虽多难取。');
  assert.equal(q('壬戌', 12), '日辰网罗，财又不入课传，无得。');
  assert.equal(q('戊子', 8), '如意。');
});

test('每条都有原文、判断和白话，编号对得上，没有闲置的', () => {
  const used = new Set(Object.values(DATA.ju).flat());
  DATA.duan.forEach((d, i) => {
    assert.equal(d.id, i); assert.ok(d.quote, `${i} 没原文`); assert.ok(used.has(i), `${i} 没用上`);
    for (const c of all(d)) {
      assert.ok(['good', 'mixed', 'bad'].includes(c.level), d.quote);
      assert.equal(!!c.kind, c.level === 'bad', d.quote); if (c.kind) assert.ok(['none', 'lose', 'risk'].includes(c.kind), d.quote);
      if (c.unsure) assert.equal(c.level, 'mixed', `拿不准的要按 mixed：${d.quote}`);
      assert.ok(c.say.length && c.say.every(s => s && s.length <= 24 && !/[。；：\s]|[，、]$/.test(s)), d.quote);
      for (const t of c.tags ?? '') assert.ok(DATA.meta.tags[t], `${d.quote} 标签 ${t}`);
    }
  });
  assert.equal(new Set(DATA.duan.map(d => d.quote + (d.from ?? ''))).size, DATA.duan.length);
});

test('白话和句子库里没有术语，不说必赢，不劝加注', () => {
  const words = [...DATA.duan.flatMap(d => all(d).flatMap(c => c.say)), ...JSON.stringify(HUA).match(/[一-龥][^"]*/g)];
  for (const w of words) assert.doesNotMatch(w, BANNED);
});
