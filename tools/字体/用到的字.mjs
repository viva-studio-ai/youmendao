// 网页上可能出现哪些字，从代码和数据里数出来。裁字体和测试都用这一份，免得两边不一样。
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = f => readFileSync(ROOT + f, 'utf8');
const list = d => existsSync(ROOT + d) ? readdirSync(ROOT + d, { recursive: true }).map(String).filter(f => /\.(js|html)$/.test(f)).map(f => `${d}/${f}`) : [];
const bare = s => s.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}),])\/\/.*$/gm, '$1');
const chars = s => new Set([...s].filter(c => c >= '\u2010' && !/[\ud800-\udfff\ufe0f\u200b-\u200f\u2028\u2029\u2060]/.test(c)));
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ALWAYS = [...ASCII, '\u00a0', ...'，。、：；？！「」『』《》“”‘’（）…—·〇一二三四五六七八九十两百千'];
// 古书原文只用古书字体；城市名只用正文字体；其余的标题、正文两种字体都要有
export function need(more = []) {
  const src = [...list('web'), ...list('src/answer'), ...more].map(f => bare(read(f))).join('\n');
  const quotes = [...src.matchAll(/(["']?)(?:quote|cite|book|jiao)\1\s*:\s*(["'`])(.*?)\2/g)].map(m => m[3]).join('');
  const talk = src.replace(/(["']?)(?:quote|cite|book|jiao|说明)\1\s*:\s*(["'`])(.*?)\2/g, '');
  const towns = existsSync(ROOT + 'data/cities.json') ? read('data/cities.json') : '';
  const all = (...a) => [...new Set([...ALWAYS, ...a.flatMap(s => [...chars(s)])])].sort().join('');
  return { 标题: all(talk), 正文: all(talk, towns, quotes), 古书: all(talk, quotes) };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) console.log(JSON.stringify(need(process.argv.slice(2))));
