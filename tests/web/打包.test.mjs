import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), read = f => readFileSync(ROOT + f, 'utf8');
const build = (...a) => spawnSync('node', ['tools/build.mjs', ...a], { cwd: ROOT, encoding: 'utf8' });

test('名字叫有门道；存记录的名字没跟着改，老记录才读得出来', () => {
  const html = read('web/index.html');
  assert.match(html, /<title>有门道<\/title>/); assert.match(html, /<p class="brand">有门道/); assert.match(html, /og:title" content="有门道"/);
  assert.match(read('web/记录.js'), /KEY = 'qike', SPARE = 'qike-spare'/); assert.match(read('web/记录.js'), /app: 'qike', v: 1/);
});
test('打包：换得了网址，许可证和 .nojekyll 都带上，页面里用相对地址', () => {
  const out = '试跑/打包测试';
  try {
    const r = build(out, '--网址', 'https://example.com/zi/mulu'); assert.equal(r.status, 0, r.stderr);
    const html = read(out + '/index.html');
    assert.match(html, /og:url" content="https:\/\/example\.com\/zi\/mulu\/"/); assert.match(html, /og:image" content="https:\/\/example\.com\/zi\/mulu\/share\.jpg"/); assert.doesNotMatch(html, /github\.io/);
    for (const f of ['.nojekyll', 'LICENSE', 'THIRD_PARTY.md', 'share.jpg', 'icon.svg', 'icon-32.png', 'apple-touch-icon.png', '字体/滑油字-许可证.txt']) assert.ok(existsSync(`${ROOT}${out}/${f}`), '少了 ' + f);
    for (const [, u] of html.matchAll(/\b(?:href|src)="([^"#]+)"/g)) { assert.doesNotMatch(u, /^\/|^https?:/, u); assert.ok(existsSync(`${ROOT}${out}/${u}`), '指向的文件不在 ' + u); }
  } finally { rmSync(ROOT + out, { recursive: true, force: true }); }
});
test('打包会清空目标文件夹，所以不许指到放代码的地方', () => {
  for (const d of ['web', './src', 'tests/web', '../别处', '/tmp/x', '.']) assert.equal(build(d).status, 1, d);
  assert.ok(existsSync(ROOT + 'web/index.html'));
});
