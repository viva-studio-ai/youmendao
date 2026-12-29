// 打成 dist/：一个文件夹，放到任何静态网站上（哪一层目录都行）就能开，不连外网。
// 放到自己的网址时加 --网址 https://…/，分享出去的标题和图才会指到你那里；不加就是下面 HOME 这个。
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const HOME = 'https://viva-studio-ai.github.io/youmendao/';
const ARGS = process.argv.slice(2), at = ARGS.indexOf('--网址'), SITE = at < 0 ? HOME : (ARGS.splice(at, 2)[1] ?? '').replace(/\/*$/, '/');
if (!/^https?:\/\/[^\s"'<>&]+\/$/.test(SITE)) { console.error('--网址 后面要跟完整的地址，比如 https://example.com/youmendao/'); process.exit(1); }
const ROOT = fileURLToPath(new URL('..', import.meta.url)), JIA = ARGS.includes('--jia'), NAME = ARGS.find(a => !a.startsWith('-')) ?? 'dist', OUT = join(ROOT, NAME);
// 缺了问件事的断语时，不许盖掉正式的 dist：点进去会算不出来。加 --jia 用编造的，只给测试用，必须打到别的文件夹
if (!existsSync(join(ROOT, 'src/answer/wenshi.js')) && !JIA) { console.error('没有 src/answer/wenshi.js，问件事算不出来，不打包。只是测页面的话：tools/build 试跑/dist --jia'); process.exit(1); }
if (JIA && NAME === 'dist') { console.error('编造的答案不能打进 dist，换个文件夹名。'); process.exit(1); }
if (!NAME.replace(/[./]/g, '') || /^(\.|\/|(web|src|data|docs|tests|tools)(\/|$))/.test(NAME)) { console.error('这个文件夹会先清空再打包，不能用 ' + NAME); process.exit(1); }
const files = async d => (await readdir(join(ROOT, d), { recursive: true, withFileTypes: true })).filter(f => f.isFile() && !f.name.startsWith('.')).map(f => join(f.parentPath, f.name).slice(ROOT.length));
await rm(OUT, { recursive: true, force: true });
const text = [];
for (const f of [...await files('web'), ...await files('src'), 'data/cities.json']) {
  const to = join(OUT, f.replace(/^web\//, '')); 
  if (/\/图\/蓝门-[开关]/.test(f)) continue;         // 没用上的小图
  await mkdir(dirname(to), { recursive: true });
  if (f.startsWith('web/') && /\.(js|html|css)$/.test(f)) { const s = (await readFile(join(ROOT, f), 'utf8')).replaceAll("'../src/", "'./src/").replaceAll("'../data/", "'./data/").replaceAll(HOME, SITE); await writeFile(to, s); text.push([f, s]); }
  else { await cp(join(ROOT, f), to); if (/\.js$/.test(f)) text.push([f, await readFile(to, 'utf8')]); }
}
for (const f of ['LICENSE', 'THIRD_PARTY.md']) await cp(join(ROOT, f), join(OUT, f));
await writeFile(join(OUT, '.nojekyll'), '');          // 告诉 GitHub Pages 原样放出去，别再加工
if (JIA) await cp(join(ROOT, 'tests/假数据/wenshi.js'), join(OUT, 'src/answer/wenshi.js'));
// 打完自己查一遍：不许连外网（分享用的两行网址除外，打开网页时不会去取）、不许带本机路径、不许指到文件夹外面
const bad = text.map(([f, s]) => [f, f === 'web/index.html' ? s.replaceAll(`content="${SITE}`, 'content="') : s]).flatMap(([f, s]) => [[/https?:\/\/(?!www\.w3\.org)[^\s'"]+/, '外网地址'], [/\/Users\/|\/home\/|\/Volumes\//, '本机路径'], [/^web/.test(f) ? /['"(]\.\.\// : /$^/, '指到外面']].filter(([r]) => r.test(s)).map(([r, w]) => `${f}：${w} ${s.match(r)[0]}`));
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
let size = 0, n = 0; for (const f of await readdir(OUT, { recursive: true, withFileTypes: true })) if (f.isFile()) { n++; size += (await stat(join(f.parentPath, f.name))).size; }
console.log(`打好了：${NAME}/，${n} 个文件，${(size / 1048576).toFixed(1)} MB。试着开：python3 -m http.server -d ${NAME}`);
