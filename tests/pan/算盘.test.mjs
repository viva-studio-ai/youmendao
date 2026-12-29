// 跑法：node --test tests/pan/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { paiPan } from '../../src/pan/index.js';
import { ZHONG_QI } from '../../src/pan/zhongqi.js';
import { NAMES, flat, plain } from './对盘/摊平.mjs';
import { GAN, ZHI, siKe, sanChuan, tianJiang } from '../../src/pan/liuren.js';

const here = f => fileURLToPath(new URL(f, import.meta.url));
const at = (date, min, lng = 120, lat) => paiPan({ date, startMin: min, endMin: min + 1, lng, lat })[0];
const hm = (h, m = 0) => h * 60 + m;
const JIANG_ORDER = ['贵人', '螣蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后'];

test('720 局乘昼夜，四课、三传、天将和对照程序一样', () => {
  const std = JSON.parse(fs.readFileSync(here('标准720.json'), 'utf8'));
  assert.equal(Object.keys(std).length, 720);
  for (const [key, [ke, chuan, day, night]] of Object.entries(std)) {
    const g = GAN.indexOf(key[0]), z = ZHI.indexOf(key[1]), off = (13 - Number(key.slice(2))) % 12;
    assert.equal(siKe(g, z, off).map(k => ZHI[k.up]).join(''), ke, key + ' 四课');
    assert.equal(sanChuan(g, z, off).chuan.map(x => ZHI[x]).join(''), chuan, key + ' 三传');
    for (const [want, zhou] of [[day, true], [night, false]]) {
      assert.equal(tianJiang(g, off, zhou).map(j => '贵蛇朱合勾龙空虎常玄阴后'[JIANG_ORDER.indexOf(j)]).join(''), want, key + ' 天将');
    }
  }
});

// 有意和对照程序不同的只有一处：换月将。中气时刻是北京时间，对照程序却拿真太阳时的钟点去比，这里改成北京时间比北京时间。
// 所以中气前后那一小段（长短等于当地真太阳时和北京时间的差）月将会跟对照程序不同，别处必须一字不差。对盘.mjs 两样都查。
test('抽出来的 1240 个时刻，从日期一路算到底，除了换月将那一小段，和对照程序一样', () => {
  const r = spawnSync(process.execPath, [here('对盘/对盘.mjs'), here('标准时刻.jsonl')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /有意和对照程序不同：[1-9]\d* 盘/);      // 抽样里真的有这种盘，不是空查
});

test('有意不跟对照程序：各地都在同一个北京时刻换月将', () => {
  // 2026 年夏至 16:24 多，香港天文台记作 16:25
  for (const lng of [75.99, 87.62, 113.58, 121.47, 131]) {
    const r = paiPan({ date: '2026-06-21', startMin: hm(16, 20), endMin: hm(16, 30), lng });
    assert.deepEqual(r.map(p => p.startMin), [hm(16, 20), hm(16, 25)], '东经 ' + lng);
    assert.equal((r[1].ju - r[0].ju + 12) % 12, 1);
  }
});

test('中气时刻和香港天文台公布的 2026 年数据最多差 1 分钟', () => {
  // 出处 https://www.hko.gov.hk/en/gts/astronomy/Solar_Term.htm 。更多年份用 对盘/核中气.mjs 核
  const hko = ['01-20 09:45', '02-18 23:52', '03-20 22:46', '04-20 09:39', '05-21 08:37', '06-21 16:25', '07-23 03:13', '08-23 10:19', '09-23 08:05', '10-23 17:38', '11-22 15:23', '12-22 04:50'];
  for (const t of hko) {
    const want = (Date.parse(`2026-${t.replace(' ', 'T')}Z`) - Date.UTC(1900, 0, 1)) / 6e4;
    assert.ok(ZHONG_QI.some(q => q - want >= 0 && q - want <= 1), t);
  }
});

test('整场分段：切在哪一分钟、每段内容，都和存好的对照程序结果一样', () => {
  // 标准由对照程序逐分钟排出再合并，不经过 paiPan。含跨年过半夜、闰日连着两天、夏至落在时辰中间（月将口径见上一条）
  const lines = fs.readFileSync(here('标准分段.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  assert.equal(lines.length, 8);
  for (const [date, startMin, endMin, lng, lat, segs] of lines) {
    const r = paiPan({ date, startMin, endMin, lng, lat }), where = `${date} 北纬${lat}`;
    assert.deepEqual(r.map(p => [p.startMin, p.endMin]), segs.map(s => s.slice(0, 2)), where + ' 分段');
    assert.equal(r[0].startMin, startMin); assert.equal(r.at(-1).endMin, endMin);
    segs.forEach(([from, , want], i) => {
      const got = flat(r[i]);
      plain(want).forEach((x, k) => { if (x !== null) assert.equal(got[k], x, `${where} 第${from}分起 ${NAMES[k]}`); });   // 旧索引缺的局数是 null
    });
  }
});

test('按真太阳时切：同一钟点，乌鲁木齐比上海晚两个多小时', () => {
  assert.equal(at('2026-06-15', hm(12), 121.47).shiZhi, '午');
  assert.equal(at('2026-06-15', hm(12), 87.62).shiZhi, '巳');
  // 均时差：同是东经 120 度，11 月初快 16 分钟，2 月中慢 14 分钟
  assert.equal(at('2026-11-03', hm(10, 45)).shiZhi, '午');
  assert.equal(at('2026-02-11', hm(11, 10)).shiZhi, '巳');
});

test('真太阳时 23 点换日，子时不在半夜 12 点断开', () => {
  const r = paiPan({ date: '2026-04-15', startMin: hm(22), endMin: hm(26), lng: 120 });
  assert.deepEqual(r.map(p => p.shiZhi), ['亥', '子', '丑']);
  assert.notEqual(r[0].riGanZhi, r[1].riGanZhi); assert.equal(r[1].riGanZhi, r[2].riGanZhi);
  assert.ok(r[1].startMin < 1440 && r[1].endMin > 1440);
  assert.equal(at('2000-01-01', hm(12)).riGanZhi, '戊午');
});

test('实行过夏令时的年份也不拨钟，一律当北京时间', () => {
  assert.equal(at('1988-07-01', hm(11, 10)).shiZhi, '午');   // 拨回一小时就成巳了
});

test('中气落在时辰中间，切成两段，局数差一', () => {
  const r = paiPan({ date: '2026-06-21', startMin: hm(15, 30), endMin: hm(16, 50), lng: 120 });   // 2026 年夏至 16:25
  assert.deepEqual(r.map(p => p.shiZhi), ['申', '申']);
  assert.equal(r[0].riGanZhi, r[1].riGanZhi);
  assert.equal((r[1].ju - r[0].ju + 12) % 12, 1);
});

test('给纬度按天光分昼夜，不给按时辰分', () => {
  const ask = lat => paiPan({ date: '2027-01-02', startMin: hm(17, 40), endMin: hm(19, 20), lng: 113.58, lat });
  assert.deepEqual(ask(22.27).map(p => p.shiZhi + p.zhouYe), ['酉昼', '酉夜']);
  assert.deepEqual(ask(undefined).map(p => p.shiZhi + p.zhouYe), ['酉夜']);
  assert.deepEqual(ask(null).map(p => p.zhouYe), ['夜']);
  assert.equal(at('2026-06-21', hm(18), 120, 31).zhouYe, '昼');
});

test('孤虚按时辰的旬取，一段只有一组', () => {
  const XUN = { 戌亥: '辰巳', 申酉: '寅卯', 午未: '子丑', 辰巳: '戌亥', 寅卯: '申酉', 子丑: '午未' };   // 《奇门遁甲秘笈大全》4257 行
  const seen = new Set();
  for (let d = 1; d <= 28; d++) for (const p of paiPan({ date: `2026-03-${String(d).padStart(2, '0')}`, startMin: 0, endMin: 1440, lng: 120 })) {
    assert.equal(p.xu.join(''), XUN[p.gu.join('')]); seen.add(p.gu.join(''));
  }
  assert.equal(seen.size, 6);
  // 甲子日甲子时到癸酉时都在甲子旬：孤戌亥、虚辰巳
  const jiaZi = at('1984-01-31', hm(12));
  assert.equal(jiaZi.riGanZhi, '甲子'); assert.deepEqual([jiaZi.gu, jiaZi.xu], [['戌', '亥'], ['辰', '巳']]);
});

test('输入不对就报错，不硬算', () => {
  const ok = { date: '2027-01-02', startMin: 780, endMin: 1260, lng: 113.58 };
  for (const bad of [{ date: '2027-02-30' }, { date: '2027-1-2' }, { date: undefined }, { date: '1899-12-31' }, { date: '2101-01-01' }, { endMin: 780 },
    { startMin: -1 }, { startMin: 780.5 }, { endMin: 2881 }, { lng: undefined }, { lng: '113' }, { lng: NaN },
    { lng: -113.58 }, { lng: 0 }, { lng: 69.99 }, { lng: 140.01 }, { lng: 22.27, lat: 113.58 },
    { lat: NaN }, { lat: '22' }, { lat: -22.27 }, { lat: -0.01 }, { lat: 55.01 }]) {
    assert.throws(() => paiPan({ ...ok, ...bad }), RangeError, JSON.stringify(bad));
  }
  for (const lng of [70, 140]) for (const lat of [0, 55, null, undefined]) assert.ok(paiPan({ ...ok, lng, lat }).length);
  assert.ok(paiPan({ date: '1900-01-01', startMin: 0, endMin: 2880, lng: 74 }).length); assert.ok(paiPan({ date: '2100-12-31', startMin: 0, endMin: 2880, lng: 135 }).length);
});

test('城市表：333 个地级、4 个直辖市、港澳、台湾 22 个，坐标都在范围里', () => {
  const c = JSON.parse(fs.readFileSync(here('../../data/cities.json'), 'utf8'));
  const n = p => c.filter(x => x.prov === p).length;
  assert.equal(c.length, 333 + 4 + 2 + 22); assert.equal(n('台湾'), 22); assert.equal(n('广东'), 21); assert.equal(n('四川'), 21); assert.equal(n('香港'), 1);
  assert.equal(new Set(c.map(x => x.name)).size, c.length);
  for (const x of c) {
    assert.deepEqual(Object.keys(x), ['name', 'prov', 'lng', 'lat']); assert.ok(!/市$/.test(x.name));
    assert.ok(x.lng > 74 && x.lng < 135 && x.lat > 16 && x.lat < 53, x.name);
    assert.ok(paiPan({ date: '2027-01-02', startMin: 780, endMin: 781, lng: x.lng, lat: x.lat }).length);
  }
});
