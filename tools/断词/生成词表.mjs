// 把手工标好的断句和收来的词写进 web/词表.js：node tools/断词/生成词表.mjs
// 答案的句子改了以后重跑。6 个字以内的短句整句不拆；更长的在 断句.txt 里用 | 标出哪里能断，没标的会列出来，先按词表切。
// 浏览器自带的分词各家不一样，webkit 和 chromium 会切出不同结果，所以网页只认这一份。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), read = f => readFileSync(ROOT + f, 'utf8');
const strings = s => [...s.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map(m => m[1] ?? m[2] ?? m[3]);
const WHOLE = /(?:[\u4e00-\u9fff]{2})?\d+点|\$?\{[^}]*\}|\*\*/g;
/** 答案和页面会说的每一小句（标点之间、去掉钟点），超过 6 个字的 */
export function clauses() {
  const files = readdirSync(ROOT + 'src/answer').filter(f => f.endsWith('.js') && f !== 'time.js'), data = f => /^(?:zhiduan|wenshi-data)\.js$/.test(f);
  const say = files.filter(data).map(f => read('src/answer/' + f).replace(/"(?:quote|cite|jiao|说明|book|from|why_not|note)":\s*"[^"]*"/g, '')).join('\n'), talk = files.filter(f => !data(f) && f !== 'panduan.js').map(f => read('src/answer/' + f).replace(/\b(?:quote|cite|book):\s*'[^']*'/g, '').replace(/(^|\s)\/\/.*$|\/\*[\s\S]*?\*\//gm, '')), all = new Set();
  // 页面：代码里的字，加上 index.html 里标了 data-fit 要自己排行的
  const page = readdirSync(ROOT + 'web').filter(f => /\.js$/.test(f) && f !== '词表.js' && f !== '断行.js').map(f => read('web/' + f).replace(/(^|\s)\/\/.*$|\/\*[\s\S]*?\*\//gm, '')), html = [...read('web/index.html').matchAll(/data-fit[^>]*>([^<]*)</g)].map(m => m[1]);
  for (const s of [...[say, ...talk, ...page].flatMap(strings), ...html]) for (const c of s.replace(WHOLE, '，').match(/[\u4e00-\u9fff]+/g) ?? []) if (c.length > 6 && !/^[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]+$/.test(c)) all.add(c);
  return [...all];
}
export const marked = () => new Map(read('tools/断词/断句.txt').trim().split(/\s+/).map(s => [s.replaceAll('|', ''), s]));
const CLASSIC = ['发用见财神则多', '神将生吉如上例而落空亡', '传见兄弟口舌生', '奇门遁甲秘笈大全', '谓樗蒲博奕以正时六甲旬孤上坐者胜', '六合乃和合之神', '其为事多浮泛难成', '传中六合青龙在', '阴阳有气好婚姻', '传见官鬼有两途', '病讼畏兮官位显', '三传互克众人欺', '门荫丁艰等旧制', '甲乙丙丁戊己庚辛壬癸', '日一二三四五六', '从上往下看的麻将桌', '不是这里存的文件', '子丑寅卯辰巳午未申酉戌亥'];      // 古书原文竖着排，还有几句是给程序和读屏软件用的，都不走这套
export const missing = () => { const m = marked(); return clauses().filter(c => !m.has(c) && !CLASSIC.includes(c)); };
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const seg = new Intl.Segmenter('zh-CN', { granularity: 'word' }), words = new Set('一半一半 不声不响 前几把 头几圈 赢面 赢面最大 见好就收 守不住 拿不准 说不准 才是时候 那会儿'.split(' '));
  const all = ['web', 'src/answer'].flatMap(d => readdirSync(ROOT + d).filter(f => /\.(js|html)$/.test(f) && f !== '词表.js').map(f => read(`${d}/${f}`))).join('\n').replace(/\$\{[^}]*\}/g, '');
  const used = [...marked()].filter(([c]) => all.includes(c) || c.includes('色或')).map(x => x[1]);      // 答案里已经不说的句子不带进网页
  for (const s of used) for (const w of s.split('|')) if (w.length > 1) words.add(w);
  for (const c of clauses()) for (const w of seg.segment(c)) if (w.segment.length > 1) words.add(w.segment);
  writeFileSync(ROOT + 'web/词表.js', `// 由 tools/断词/生成词表.mjs 生成，别手改\nexport const 断句 = \`${used.join(' ')}\`;\nexport const 词 = \`${[...words].sort().join(' ')}\`;\n`);
  console.log(`标好 ${marked().size} 句，用得上 ${used.length} 句，收了 ${words.size} 个词`); const m = missing(); if (m.length) console.log(`还没标的 ${m.length} 句：\n${m.join('\n')}`);
}
