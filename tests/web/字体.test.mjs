import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { need } from '../../tools/字体/用到的字.mjs';
import { glyphs } from '../../tools/字体/字体里的字.mjs';
const has = n => glyphs(fileURLToPath(new URL(`../../web/字体/${n}.woff2`, import.meta.url)));
for (const [name, chars] of Object.entries(need())) test(`${name}字体收全了会出现的字`, () => {
  const g = has(name), lack = [...chars].filter(c => !g.has(c));
  assert.equal(lack.join(''), '', '缺这些字，重跑 tools/字体/裁字体.py');
  assert.ok(chars.length > 200);
});
test('查得出漏字：没收的字确实不在里面', () => { const g = has('标题'); assert.ok(g.has('课') && g.has('A') && !g.has('龘')); });
