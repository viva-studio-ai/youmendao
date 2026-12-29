// 页面只从这里拿算出来的东西：城市、排盘、答案。没拿到就报错，绝不拿别的顶替。
let got, towns;
export const engine = () => got ??= Promise.all([
  import('../src/pan/index.js'), import('../src/answer/index.js'), import('../src/answer/time.js'),
]).then(([p, a, t]) => ({ paiPan: p.paiPan, majiangAnswer: a.majiangAnswer, fmtTime: t.fmtTime })).catch(e => { got = null; throw e; });
export const cities = () => towns ??= fetch(new URL('../data/cities.json', import.meta.url))
  .then(r => { if (!r.ok) throw new Error('没有城市表'); return r.json(); }).catch(e => { towns = null; throw e; });

export async function ask({ date, startMin, endMin, lng, lat, city }) {
  const { paiPan, majiangAnswer } = await engine(), input = { date, startMin, endMin, lng, lat, city };
  return majiangAnswer(paiPan({ date, startMin, endMin, lng, lat }), input);
}

/** 问件事：用问的那一刻起课，只取那一分钟落在的那一段 */
export async function askThing({ kind, stage, sex, ref, date, minute, lng, lat }) {
  const [{ paiPan }, { wenshiAnswer }] = await Promise.all([engine(), import('../src/answer/wenshi.js')]);
  return wenshiAnswer(paiPan({ date, startMin: minute, endMin: minute + 1, lng, lat })[0], { kind, stage, sex, ref, date, minute });
}

const bare = s => s.replace(/\s/g, '').replace(/(?:市|特别行政区)$/, '');
export function findCity(list, text) {
  const q = bare(text); if (!q) return [];
  const rank = c => c.name === q || c.prov + c.name === q ? 0 : c.name.startsWith(q) ? 1 : c.name.includes(q) ? 2 : q.length > 1 && (q.includes(c.name) || (c.prov + c.name).includes(q)) ? 3 : c.prov.startsWith(q) ? 4 : 9;
  return list.map(c => [rank(c), c]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
export const exactCity = (list, text) => { const q = bare(text), a = list.filter(c => c.name === q || c.prov + c.name === q); return a.length === 1 ? a[0] : null; };
