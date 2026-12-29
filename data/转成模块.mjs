// 浏览器不一定都能直接 import json，所以把断语包成模块。改了 json 就重跑：node data/转成模块.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8').trim();
const save = (f, from, text) => writeFileSync(new URL(`../src/answer/${f}`, import.meta.url), `// 由 data/转成模块.mjs 从 ${from} 生成，别手改\nexport default ${text};\n`);
save('zhiduan.js', 'data/zhiduan.json', read('zhiduan.json'));

// 问件事三类：网页用不上的几项（校改说明、写的是哪一方之类）不带进去
const KEEP = ['quote', 'cite', 'from', 'qi', 'level', 'unsure', 'say', 'at', 'hou', 'adv', 'yong', 'jie', 'cases'];
export const slim = ({ duan, ju, cunyi = {} }) => ({ duan: duan.map(d => Object.fromEntries(KEEP.filter(k => k in d).map(k => [k, d[k]]))), ju, cunyi });
const kinds = { cai: 'qiucai', qing: 'hunyin', gong: 'gongming' };
const text = Object.entries(kinds).map(([k, f]) => {
  const d = slim(JSON.parse(read(`ask/${f}.json`)));
  return `${k}:{duan:[\n${d.duan.map(x => JSON.stringify(x)).join(',\n')}\n],\nju:{\n${Object.entries(d.ju).map(([a, b]) => `${a}:${JSON.stringify(b)}`).join(',\n')}\n},\ncunyi:${JSON.stringify(d.cunyi)}}`;
}).join(',\n');
save('wenshi-data.js', 'data/ask/', `{\n${text}\n}`);
