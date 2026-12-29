// 真排盘接真答案，成批跑：页面画得出、字体里都有、按钮能给的时段都算得出
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { paiPan } from '../../src/pan/index.js';
import { majiangAnswer } from '../../src/answer/index.js';
import { fmtTime } from '../../src/answer/time.js';
import { headline, lines } from '../../web/断行.js';
import { rangeText, slotTexts, addDays, real } from '../../web/时间.js';
import { glyphs } from '../../tools/字体/字体里的字.mjs';
const font = n => glyphs(fileURLToPath(new URL(`../../web/字体/${n}.woff2`, import.meta.url)));
const cities = JSON.parse(readFileSync(new URL('../../data/cities.json', import.meta.url)));
const DIR = ['东', '南', '西', '北', '东南', '东北', '西南', '西北'], COLOR = ['黑', '深蓝', '红', '白', '金', '黄', '棕', '绿'];
test('两年里每天几种时段，城市轮着来', () => {
  const F = { 标题: font('标题'), 正文: font('正文'), 古书: font('古书') }, lack = new Set(), sits = new Set(), seen = { go: 0, half: 0, no: 0 };
  const in_ = (s, f) => { for (const c of s) if (c !== '\n' && !F[f].has(c)) lack.add(f + c); };
  let n = 0, most = 0, moved = 0;
  for (let d = 0; d < 730; d++) for (const [a, b] of [[780, 1260], [1140, 1380], [1260, 1560], [300 + d % 48 * 30, 300 + d % 48 * 30 + 720], [1710, 1740]]) {
    const c = cities[n++ % cities.length], q = { ...real(addDays('2026-12-01', d), a, b), lng: c.lng, lat: c.lat, city: c.name }, x = majiangAnswer(paiPan(q), q), at = `${q.date} ${a} ${c.name}`;
    seen[x.verdict]++; most = Math.max(most, x.slots.length);
    assert.ok(x.slots.length >= 1 && x.slots.length <= 8, at); assert.equal(x.slots.at(-1).endMin, q.endMin, at); x.slots.forEach((s, i) => assert.ok(s.startMin < s.endMin && (!i || s.startMin === x.slots[i - 1].endMin), at));
    for (const s of [x.seat, ...(x.seat?.then ?? [])]) if (s) { sits.add(s.sit); assert.ok(DIR.includes(s.sit) && DIR.includes(s.face), at); } if (x.seat?.then) moved++;
    if (x.wear) assert.ok(x.wear.colors.every(k => COLOR.includes(k)), at);
    in_(x.headline + x.sub + x.slots.map(s => s.label).join(''), '标题'); in_(x.why + x.happen.join('') + slotTexts(x.slots, fmtTime).join('') + rangeText(q.startMin, q.endMin, fmtTime) + (x.fallback?.title ?? '') + (x.fallback?.text ?? '') + (x.wear?.note ?? '') + (x.seat?.note ?? '') + (x.seat?.square ?? '') + x.sources.map(s => s.forWhat).join('') + c.name + c.prov, '正文'); in_(x.sources.map(s => s.quote + s.book).join(''), '古书');
    const f = headline(x.headline, { w: { go: 80, half: 51, no: 43.5 }[x.verdict], h: 39.5, max: 22.5, min: 13, small: 10.7, smallMin: 7, bare: x.verdict === 'no' });
    assert.equal(f.left, '', `标题放不进墙上：${x.headline}`); for (const t of [x.sub, x.why, ...x.happen, x.fallback.text]) assert.ok(lines(t, 15.4, c => [...c].reduce((k, z) => k + (/[\x20-\x7e]/.test(z) ? .55 : 1), 0), 1).every(l => l && !/^[，。、：；？！]/.test(l)), t);
  }
  assert.equal([...lack].join(' '), ''); assert.ok(seen.go && seen.half && seen.no); assert.ok(moved > 0);
  console.log(`  ${n} 次：能去 ${seen.go}，一半一半 ${seen.half}，不合适 ${seen.no}；最多 ${most} 段；中途换座 ${moved} 次；出现过的座位 ${[...sits].join('、')}`);
});
