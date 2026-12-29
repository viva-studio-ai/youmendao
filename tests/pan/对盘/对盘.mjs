// 拿对照程序排好的标准盘逐项比对。用法：node 对盘.mjs 标准1.jsonl 标准2.jsonl …
// 换月将那一处有意和对照程序不同（见 docs/算法.md），这里同时核对：不同的盘只落在中气前后那一小段，别处和对照程序原样一致。
import fs from 'node:fs';
import { paiPan } from '../../../src/pan/index.js';
import { NAMES, flat, plain } from './摊平.mjs';

let failed = 0;
for (const lat of ['带纬度', '不带纬度']) {
  const total = NAMES.map(() => 0), ok = NAMES.map(() => 0), changed = NAMES.map(() => 0), bad = [], ju = new Set();
  let n = 0, moved = 0, far = 0;
  for (const f of process.argv.slice(2)) for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    if (!line) continue;
    const [date, min, lng, la, want, old, near, fast] = JSON.parse(line);
    if ((la === null) !== (lat === '不带纬度')) continue;
    const pans = paiPan({ date, startMin: min, endMin: min + 1, lng, lat: la }), got = flat(pans[0]), where = `${date} 第${min}分 东经${lng} 北纬${la}`;
    n++; ju.add(got[1] + got[2]);
    plain(want).forEach((x, i) => { if (x === null) return; total[i]++; if (x === got[i]) ok[i]++; else bad.push(`${where} ${NAMES[i]}：标准 ${x} 算出 ${got[i]}`); });
    if (pans[0].sanChuan.some(c => c.kong !== pans[0].xunKong.includes(c.zhi))) bad.push(`${where} 落空标错`);
    // 中气夹在北京时间和真太阳时两个钟点之间，月将才该不同
    const between = near >= 0 ? near + fast < 0 : near + fast >= 0;
    if (between !== (old !== null)) bad.push(`${where} 离中气 ${near} 分钟，和对照程序该${between ? '不同却相同' : '相同却不同'}`);
    if (old) {
      moved++; far = Math.max(far, Math.abs(near));
      plain(old).forEach((x, i) => { if (x !== null && x !== got[i]) changed[i]++; });
      if (Math.abs(near) > Math.abs(fast) + 1) bad.push(`${where} 离中气 ${near} 分钟，超出了真太阳时的差 ${fast} 分钟`);
    }
  }
  if (!n) continue;
  console.log(`${lat}：${n} 盘，盖到 ${ju.size}/720 局。` + NAMES.map((x, i) => `${x} ${ok[i]}/${total[i]}`).join('，'));
  console.log(`  有意和对照程序不同：${moved} 盘，离中气最远 ${far} 分钟；其余 ${n - moved} 盘和对照程序原样一致。变了的项：` + (NAMES.map((x, i) => changed[i] ? `${x} ${changed[i]}` : '').filter(Boolean).join('，') || '无'));
  bad.slice(0, 20).forEach(x => console.log('  ' + x)); failed += bad.length;
}
process.exitCode = failed ? 1 : 0;
