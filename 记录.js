// 记录只存在这部手机里，打麻将（list）和问件事（asks）分开放、分开算。答案在起课时存好，之后只能改结果。
import { stamp, addDays } from './时间.js';
import { KIND } from './三类.js';
const KEY = 'qike', SPARE = 'qike-spare', MOST = 5000;
export const NEED = 30, REMIND = 3;
const blank = () => ({ v: 1, city: null, told: false, list: [], asks: [] });
// 有的手机一读存储就抛错（关掉了 Cookie、无痕窗口），那就只放在内存里
const local = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/* ---------- 一条记录好不好 ---------- */
const DIR = ['东', '南', '西', '北', '东南', '东北', '西南', '西北'], COLOR = ['黑', '深蓝', '红', '白', '金', '黄', '棕', '绿'];
const text = (x, most = 400) => typeof x === 'string' && x.length <= most ? x : '';
const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const some = (x, f) => Array.isArray(x) ? x.slice(0, 60).map(f).filter(Boolean) : [];
const seat = s => s && DIR.includes(s.sit) && DIR.includes(s.face) ? { sit: s.sit, face: s.face } : null;
const isDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && new Date(d + 'T00:00:00Z').toJSON()?.slice(0, 10) === d;
const cites = x => some(x, t => t && text(t.forWhat) ? { book: text(t.book, 40), quote: text(t.quote, 1000), forWhat: t.forWhat } : null);
const head = (r, a) => a && typeof r.id === 'string' && /^[\w-]{1,40}$/.test(r.id) && Number.isFinite(r.at) && isDay(r.date) && text(r.city, 20) && ['go', 'half', 'no'].includes(a.verdict) && text(a.headline, 40);
/** 坏的返回 null；要紧的都在、只坏了边角的，把坏的那块去掉，照样留着 */
export function sound(r) {
  const a = r?.answer;
  if (!head(r, a) || !int(r.startMin, 0, 1439) || !int(r.endMin, r.startMin + 1, r.startMin + 1440)) return null;
  const s = seat(a.seat), then = s && some(a.seat.then, t => seat(t) && int(t.startMin, 0, 2880) ? { startMin: t.startMin, ...seat(t) } : null).slice(0, 1), colors = some(a.wear?.colors, c => COLOR.includes(c) && c).slice(0, 3);
  return {
    id: r.id, at: r.at, date: r.date, startMin: r.startMin, endMin: r.endMin, city: r.city, prov: text(r.prov, 20), lng: Number(r.lng) || null, lat: Number(r.lat) || null,
    answer: {
      verdict: a.verdict, headline: a.headline, sub: text(a.sub), why: text(a.why), happen: some(a.happen, t => text(t)),
      slots: some(a.slots, t => t && int(t.startMin, 0, 2880) && int(t.endMin, t.startMin + 1, 2880) && ['good', 'mixed', 'bad'].includes(t.level) && text(t.label, 12) ? { startMin: t.startMin, endMin: t.endMin, level: t.level, label: t.label } : null),
      seat: s && { ...s, note: text(a.seat.note), ...(text(a.seat.square) && { square: a.seat.square }), ...(then.length && { then }) },
      wear: colors.length ? { colors, note: text(a.wear.note) } : null,
      fallback: text(a.fallback?.text) ? { title: text(a.fallback.title, 40), text: a.fallback.text } : null,
      sources: cites(a.sources),
    },
    result: ['win', 'lose', 'even'].includes(r.result) ? r.result : null,
  };
}
/** 问件事的一条 */
export function soundAsk(r) {
  const a = r?.answer;
  if (!head(r, a) || !int(r.minute, 0, 1439) || !Object.hasOwn(KIND, r.kind) || !Object.hasOwn(KIND[r.kind].stage, r.stage)) return null;
  return {
    id: r.id, at: r.at, date: r.date, minute: r.minute, kind: r.kind, stage: r.stage, sex: ['m', 'f'].includes(r.sex) ? r.sex : null, ref: typeof r.ref === 'boolean' ? r.ref : null,
    city: r.city, prov: text(r.prov, 20), lng: Number(r.lng) || null, lat: Number(r.lat) || null, ...(text(r.q, 60) && { q: r.q }),      // 以前能写一句话，老记录里的字留着
    answer: {
      verdict: a.verdict, headline: a.headline, sub: text(a.sub), notice: text(a.notice) || null, why: text(a.why), happen: some(a.happen, t => text(t)),
      advice: text(a.advice?.text) ? { title: text(a.advice.title, 40), text: a.advice.text } : null, again: text(a.again), sources: cites(a.sources),
    },
    result: ['yes', 'no', 'unknown'].includes(r.result) ? r.result : null,
  };
}
/** 问的那天。凌晨 5 点前算前一天夜里，跟打麻将一样 */
export const askDay = r => r.minute < 300 ? addDays(r.date, -1) : r.date;
const sameAsk = (a, b) => askDay(a) === askDay(b) && a.kind === b.kind && a.stage === b.stage;      // 同一天、同一类、同一种情况，只算一次
const SAME = ['date', 'startMin', 'endMin', 'city', 'prov'], same = (a, b) => SAME.every(k => a[k] === b[k]);
/** 把 more 并进 list，返回新的一份，不动原来的。同一场只留一份：答案用先起的那份，结果以这部手机点过的为准 */
function join(list, more, check = sound, alike = same) {
  const out = [...list]; let added = 0, filled = 0, bad = 0;
  for (const raw of more) {
    const r = check(raw); if (!r) { bad++; continue; }
    const i = out.findIndex(x => alike(x, r));
    if (i < 0) { if (out.length >= MOST) { bad++; continue; } while (out.some(x => x.id === r.id)) r.id = r.id.slice(0, 36) + Math.random().toString(36).slice(2, 5); out.push(r); added++; continue; }
    const old = out[i], first = r.at < old.at ? r : old, result = [old.result, r.result].find(x => x && x !== 'unknown') ?? old.result ?? r.result;
    if (result !== old.result) filled++;
    const q = first.q ?? old.q ?? r.q;      // 写过字的那份不能因为合并把字丢了
    out[i] = { ...first, id: old.id, result, ...(q && { q }) };
  }
  return { list: out, added, filled, bad };
}

export function open(box = local()) {
  let data = blank(), raw = null, broken = false, safe = false;
  try { raw = box.getItem(KEY); } catch {}
  if (raw) try {
    const x = JSON.parse(raw); if (x?.v !== 1 || !Array.isArray(x.list)) throw 0;
    const got = join([], x.list), asks = join([], Array.isArray(x.asks) ? x.asks : [], soundAsk, sameAsk); broken = got.bad + asks.bad > 0;      // 老的存法没有 asks
    data = { ...blank(), list: got.list, asks: asks.list, told: x.told === true, city: text(x.city?.name, 20) ? { name: x.city.name, prov: text(x.city.prov, 20) } : null };
  } catch { broken = true; }
  if (broken) try { box.setItem(SPARE, raw); } catch {}          // 有坏的：原样另留一份，免得下次一存就把它盖掉
  const save = () => { try { box.setItem(KEY, JSON.stringify(data)); return safe = true; } catch { return safe = false; } };
  save();
  const put = (list, q, answer, now = Date.now()) => {
    let id = now.toString(36); while (list.some(r => r.id === id)) id += 'x';
    const r = { id, at: now, ...q, answer: structuredClone(answer), result: null };
    list.push(r); data.city = { name: q.city, prov: q.prov }; return { record: r, saved: save() };
  };
  const mark = (list, id, result) => { const r = list.find(x => x.id === id); if (!r) return false; r.result = result; return save(); };
  return {
    get list() { return data.list; },
    get city() { return data.city; },
    get safe() { return safe; },                                    // false：这部手机不让存，只在内存里
    find: id => data.list.find(r => r.id === id),
    same: q => data.list.find(r => same(r, q)),
    add: (q, answer, now) => put(data.list, q, answer, now),
    mark: (id, result) => mark(data.list, id, result),
    get asks() { return data.asks; },
    findAsk: id => data.asks.find(r => r.id === id),
    sameAsk: q => data.asks.find(r => sameAsk(r, q)),
    addAsk: (q, answer, now) => put(data.asks, q, answer, now),
    markAsk: (id, result) => mark(data.asks, id, result),
    clear() { data = { ...blank(), city: data.city, told: data.told }; try { box.removeItem(SPARE); } catch {} return save(); },
    /** 要不要提醒存一份：点过结果的满 3 场，而且没存过、没说过知道了 */
    get remind() { return !data.told && data.list.filter(r => r.result).length + data.asks.filter(r => r.result && r.result !== 'unknown').length >= REMIND; },
    told() { data.told = true; return save(); },
    /** 存一份：小文件里的字 */
    pack: (now = Date.now()) => JSON.stringify({ app: 'qike', v: 1, savedAt: new Date(now).toISOString(), list: data.list, asks: data.asks }),
    /** 读回来：并进来，不重复。文件不对就抛错，现有的一条不动 */
    unpack(str) {
      const x = JSON.parse(str); if (x?.app !== 'qike' || x.v !== 1 || !Array.isArray(x.list)) throw new Error('不是这里存的文件');
      const { list, ...sum } = join(data.list, x.list), { list: asks, ...more } = join(data.asks, Array.isArray(x.asks) ? x.asks : [], soundAsk, sameAsk);
      data.list = list; data.asks = asks; sum.bad += more.bad; sum.asks = more.added; sum.asksFilled = more.filled;
      if (sum.added || sum.filled || sum.asks || sum.asksFilled) data.told = true;      // 手里已经有一份了，不用再提醒
      return { ...sum, saved: save() };
    },
  };
}

export const isLate = r => r.at >= stamp(r.date, r.endMin);      // 打完才算的，不能拿来验证
export const started = (r, now = Date.now()) => now >= stamp(r.date, r.startMin);
export const ended = (r, now = Date.now()) => now >= stamp(r.date, r.endMin);

export function score(list) {
  const s = { n: 0, hit: 0, same: 0, even: 0, late: 0, half: { n: 0, win: 0, lose: 0, even: 0 } };
  let win = 0, lose = 0;
  for (const r of list) {
    if (!r.result) continue;
    if (isLate(r)) { s.late++; continue; }
    if (r.answer.verdict === 'half') { s.half.n++; s.half[r.result]++; continue; }
    if (r.result === 'even') { s.even++; continue; }
    s.n++; r.result === 'win' ? win++ : lose++;
    if ((r.answer.verdict === 'go') === (r.result === 'win')) s.hit++;
  }
  s.same = Math.max(win, lose); s.side = win >= lose ? '赢' : '输';
  return s;
}

/** 问件事：三类各算各的。说「合适」说中了，等于事情顺；说「不合适」没说中，也等于事情顺 */
export function scoreAsk(list) {
  const out = {};
  for (const k of Object.keys(KIND)) {
    const s = out[k] = { n: 0, hit: 0, same: 0, unknown: 0, half: { n: 0, hit: 0 } }; let good = 0;
    for (const r of list) {
      if (r.kind !== k || !r.result) continue;
      if (r.result === 'unknown') { s.unknown++; continue; }
      const hit = r.result === 'yes';
      if (r.answer.verdict === 'half') { s.half.n++; if (hit) s.half.hit++; continue; }
      s.n++; if (hit) s.hit++; if ((r.answer.verdict === 'go') === hit) good++;
    }
    s.same = Math.max(good, s.n - good); s.side = good >= s.n - good ? '合适' : '不合适';
  }
  return out;
}
