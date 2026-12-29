// 本机看页面：node tools/预览.mjs [端口] [--jia]。加 --jia 时，答案用 tests/假数据 里编造的；加 --jia-wen 时只有问件事用编造的。
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const FAKE = { '/src/answer/index.js': 'answer.js', '/src/answer/time.js': 'time.js', '/src/answer/wenshi.js': 'wenshi.js' };
const WEN = '/src/answer/wenshi.js';
export const serve = ({ root = ROOT, port = 0, fake = false, wen = false, home = '/web/' } = {}) => new Promise(ok => {
  const s = createServer(async (q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (p === '/' && home !== '/') { r.writeHead(302, { location: home + new URL(q.url, 'http://x').search }); return r.end(); }
    if (p.endsWith('/')) p += 'index.html';
    const f = (fake || (wen && p === WEN)) && FAKE[p] ? join(ROOT, 'tests/假数据', FAKE[p]) : normalize(join(root, p));
    if (!f.startsWith(normalize(ROOT)) && !f.startsWith(normalize(root) + sep)) { r.writeHead(403); return r.end(); }
    try { const b = await readFile(f); r.writeHead(200, { 'content-type': TYPE[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end(); }
  }).listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() }));
});
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { url } = await serve({ port: +(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 8931), fake: process.argv.includes('--jia'), wen: process.argv.includes('--jia-wen') });
  console.log('打开 ' + url);
}
