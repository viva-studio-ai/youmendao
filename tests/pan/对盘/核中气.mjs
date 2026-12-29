// 拿公开的天文数据核 src/pan/zhongqi.js，要连外网。用法：node 核中气.mjs
// 香港天文台「二十四节气」：到分钟，2019 到 2029 年。JPL Horizons：太阳视黄经，1900 到 2100 年每五年取全年十二个。
import { ZHONG_QI } from '../../../src/pan/zhongqi.js';

const EPOCH = Date.UTC(1900, 0, 1), get = async (url, o) => {
  const r = await fetch(url, { headers: { 'User-Agent': 'open-data-script/1.0' }, signal: AbortSignal.timeout(50000), ...o });
  if (!r.ok) throw new Error(`${url} 返回 ${r.status}`);
  return r.text();
};
const say = (name, d) => {
  d.sort((a, b) => a.x - b.x);
  const f = e => `${e.x.toFixed(2)}（${e.t}）`;
  console.log(`${name}：${d.length} 个，表里减公开数据，最小 ${f(d[0])}，最大 ${f(d.at(-1))}，平均 ${(d.reduce((s, e) => s + e.x, 0) / d.length).toFixed(2)} 分钟`);
};
const show = m => new Date(EPOCH + m * 6e4).toISOString().slice(0, 16).replace('T', ' ');

const hko = await Promise.all(Array.from({ length: 11 }, async (_, i) => {
  const y = 2019 + i, xml = await get(`https://www.hko.gov.hk/en/gts/astronomy/data/files/24SolarTerms_${y}.xml`);
  return [...xml.matchAll(/<M>(\d+)<\/M><D>(\d+)<\/D><hm>(\d+):(\d+)<\/hm>/g)].filter((_, k) => k % 2)
    .map(([, M, D, h, m]) => (Date.UTC(y, M - 1, D, h, m) - EPOCH) / 6e4);
}));
const flat = hko.flat();
if (flat.length !== 132) throw new Error('天文台数据条数不对：' + flat.length);
const diff = flat.map(t => { const q = ZHONG_QI.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a); return { x: q - t, t: show(q) }; });
say('香港天文台', diff); console.log('  差 0 分钟', diff.filter(e => e.x === 0).length, '个，差 1 分钟', diff.filter(e => e.x === 1).length, '个');

// 表里记的是「第一个已经交气的整分钟」，所以真时刻应在它之前 0 到 1 分钟
const pick = ZHONG_QI.map((m, i) => ({ m, i, y: new Date(EPOCH + m * 6e4).getUTCFullYear() })).filter(q => q.y >= 1900 && q.y <= 2100 && q.y % 5 === 0);
const out = [];
for (let k = 0; k < pick.length; k += 60) {                     // JPL 要求一次只发一个请求
  const part = pick.slice(k, k + 60), jd = part.map(q => (2415020.5 + (q.m - 480) / 1440).toFixed(6));
  const text = await get('https://ssd.jpl.nasa.gov/api/horizons.api?' + new URLSearchParams({ format: 'text', COMMAND: "'10'", CENTER: "'500@399'",
    EPHEM_TYPE: "'OBSERVER'", QUANTITIES: "'31'", OBJ_DATA: "'NO'", CSV_FORMAT: "'YES'", ANG_FORMAT: "'DEG'", TLIST: jd.join(' ') }));
  const rows = text.split('$$SOE')[1]?.split('$$EOE')[0].trim().split('\n').map(l => l.split(',').map(s => s.trim()));
  if (rows?.length !== part.length) throw new Error('JPL 返回的行数不对\n' + text.slice(0, 800));
  rows.forEach((r, i) => {
    const lon = Number(r.filter(s => /^-?\d+\.\d{4,}$/.test(s)).at(-2)), want = (270 + 30 * part[i].i) % 360;
    if (!Number.isFinite(lon)) throw new Error('读不懂 JPL 这一行：' + r);
    out.push({ x: (((lon - want + 540) % 360) - 180) / 360 * 365.2422 * 1440, y: part[i].y, t: show(part[i].m) });
  });
}
for (const [a, b] of [[1900, 1929], [1930, 1969], [1970, 2026], [2027, 2050], [2051, 2100]]) say(`JPL ${a} 到 ${b} 年`, out.filter(e => e.y >= a && e.y <= b));
