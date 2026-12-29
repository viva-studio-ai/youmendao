// 日期和时段的说法。钟点本身怎么念（3点一刻）由 src/answer/time.js 的 fmtTime 管，这里只加「下午」「晚上」。
const WK = '日一二三四五六', HOUR8 = 8 * 3600e3;
const part = min => {
  const m = ((min % 1440) + 1440) % 1440;
  return m < 60 ? '半夜' : m < 300 ? '凌晨' : m < 720 ? '早上' : m < 780 ? '中午' : m < 1080 ? '下午' : '晚上';
};
const group = p => p === '中午' ? '下午' : p === '凌晨' ? '半夜' : p;
export const parse = d => d.split('-').map(Number);
export const addDays = (d, n) => { const [y, m, x] = parse(d); return new Date(Date.UTC(y, m - 1, x + n)).toISOString().slice(0, 10); };
export const dayText = d => { const [, m, x] = parse(d); return `${m}月${x}日`; };
export const weekText = d => { const [y, m, x] = parse(d); return '周' + WK[new Date(Date.UTC(y, m - 1, x)).getUTCDay()]; };
export const spoken = (min, fmt) => part(min) + fmt(min);
export const rangeText = (a, b, fmt) => `${spoken(a, fmt)}到${part(a) === part(b) && b - a < 720 ? fmt(b) : spoken(b, fmt)}`;
// 时间段一条一条往下排：只有换了半天才再说一次「晚上」
export function slotTexts(slots, fmt) {
  let was = '';
  return slots.map(s => {
    const p = part(s.startMin), g = group(p), t = (g === was ? '' : p) + fmt(s.startMin);
    was = g; const e = part(s.endMin), long = s.endMin - s.startMin, far = group(e) !== g && long >= (g === '晚上' || g === '半夜' ? 480 : 300);      // 隔得久了，光说「到5点」听不出早晚
    return `${t}到${far ? e : ''}${fmt(s.endMin)}`;
  });
}
// 都按北京时间，不管手机设在哪个时区
export const stamp = (date, min) => { const [y, m, d] = parse(date); return Date.UTC(y, m - 1, d) - HOUR8 + min * 60e3; };
// 半夜打牌的人说的「今天」还是前一天：凌晨 5 点前算前一天，钟点接着往上数（25 点就是凌晨 1 点）
export function nowAt(ms) {
  const x = new Date(ms + HOUR8), min = x.getUTCHours() * 60 + x.getUTCMinutes(), d = x.toISOString().slice(0, 10);
  return min < 300 ? { date: addDays(d, -1), min: min + 1440, late: true } : { date: d, min, late: false };
}
export const real = (date, a, b) => a >= 1440 ? { date: addDays(date, 1), startMin: a - 1440, endMin: b - 1440 } : { date, startMin: a, endMin: b };
