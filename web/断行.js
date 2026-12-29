// 自己排行，不靠浏览器：先在标点后面换行，放不下才在词和词之间换；时间段整个不拆，标点不会跑到行首。
import { 断句, 词 } from './词表.js';
const CLOCK = '(?:今天|明天)?(?:早上|上午|中午|下午|傍晚|晚上|半夜|凌晨)?(?:\\d+|[一二三四五六七八九十两]+)点(?:半|一刻|三刻|钟|多|\\d+分)?';
const WHOLE = new RegExp(`${CLOCK}到${CLOCK}(?:那段|这段)?|${CLOCK}(?:以前|以后|之前|之后|那段|这段|那会儿|起|前|后)?|第\\d+局|\\d+月\\d+日(?:[ \\u00a0]?周.)?|满?[ \\u00a0]?(?:\\*\\*)?\\d+(?:\\*\\*)?[ \\u00a0]?次|[a-zA-Z0-9*]+`, 'g');
const TAIL = new Set('的了着过吗呢吧啊得地们些里上下边角段时头住完到掉'), HEAD = new Set('不别没就才再也都还很最更这那每先要会能可把被给跟和在从往向是有太想坐脸朝一手输补带钱只前后');
const SHUT = /^[，。、：；？！」』）》”’…]+$/, OPEN = /^[「『（《“‘]+$/;
const CUT = new Map(断句.split(' ').map(s => [s.replaceAll('|', ''), s.split('|')])), SHORT = 6;
const WORDS = new Set(词.split(' ')), LONGEST = Math.max(...[...WORDS].map(w => w.length));

function words(s) {
  const out = [];
  for (let i = 0; i < s.length;) {
    let n = Math.min(LONGEST, s.length - i);
    while (n > 1 && !WORDS.has(s.slice(i, i + n))) n--;
    out.push(s.slice(i, i + n)); i += n;
  }
  return out;
}

// 没标过的长句：按词表切，再把孤零零的字粘到前后
function guess(s) {
  const out = [];
  let glue = false;                       // 下一块要不要粘到这一块后面
  for (const w of words(s)) {
    const k = out.length - 1, last = out[k];
    if (last !== undefined && (glue || (w.length === 1 && ((TAIL.has(w) && last.length < 6) || (!HEAD.has(w) && last.length < 5))))) out[k] += w; else out.push(w);
    const now = out[out.length - 1]; glue = (HEAD.has(w) && now.length < 4) || now.length === 1;      // 不让一个字孤零零留在行尾
  }
  return out;
}
const clause = s => CUT.get(s) ?? (s.includes('色或') ? s.match(/.*?或|.+/g) : null) ?? (s.length <= SHORT ? [s] : guess(s));

/** 切成不能再拆的小块：钟点、时间段、次数整个算一块，标点跟着前面走，前引号跟着后面走 */
export function chunks(text) {
  const raw = [];
  let at = 0;
  const plain = s => { for (const m of s.match(/[\u4e00-\u9fff]+|[^\u4e00-\u9fff]/g) ?? []) raw.push(...(/[\u4e00-\u9fff]/.test(m) ? clause(m) : [m])); };
  for (const m of text.matchAll(WHOLE)) { plain(text.slice(at, m.index)); raw.push(m[0]); at = m.index + m[0].length; }
  plain(text.slice(at));
  const out = [];
  for (const w of raw) {
    const k = out.length - 1, last = out[k];
    if (k >= 0 && (SHUT.test(w) || /^\s+$/.test(w) || OPEN.test(last.slice(-1)) || (last.length === 1 && !OPEN.test(w)))) out[k] += w; else out.push(w);
  }
  return out;
}

// 在这一块后面换行有多不好：句号后最好，逗号次之，一句中间不好，剩下一两个字更不好
function price(list, k) {
  const c = list[k];
  if (/[。？！；]\s*$/.test(c)) return 0;
  if (/[，：]\s*$/.test(c)) return 3;
  if (/[、）」》]\s*$/.test(c)) return 15;
  let left = 0, right = 0;
  for (let i = k; i >= 0 && (i === k || !SHUT.test(list[i].slice(-1))); i--) left += list[i].length;
  for (let i = k + 1; i < list.length; i++) { right += list[i].replace(/[，。、：；？！]/g, '').length; if (SHUT.test(list[i].slice(-1))) break; }
  return (/点.*(?:以前|以后|那段)$|点(?:半|一刻|三刻)?$/.test(c) ? 30 : 55) + (left <= 2 ? 30 : 0) + (right <= 2 ? 35 : 0);
}
/** 行数尽量少，同样行数里挑断得最顺的。size 量一块有多宽，room 是一行多宽，em 是一个字多宽 */
export function lines(text, room, size, em) {
  if (text.includes('\n')) return text.split('\n').flatMap(t => lines(t, room, size, em));      // 写明要换行的，就在那里换
  // 一块比一整行还宽（窄屏又放大了字）：时间段从「到」前面断，别的从词和词之间断，实在不行才按字断
  const small = c => size(c) <= room ? [c] : c.includes('到') && /点/.test(c) ? c.split(/(?=到)/) : c.length < 3 ? [c] : ((p => p.length > 1 ? p.flatMap(small) : c.match(/.{1,2}[，。、：；？！」）]*/g))(guess(c).reduce((o, w) => { SHUT.test(w) && o.length ? o[o.length - 1] += w : o.push(w); return o; }, [])));
  const list = chunks(text).flatMap(small);
  const n = list.length, w = list.map(size), best = Array(n + 1).fill(Infinity), next = Array(n);
  best[n] = 0;
  for (let i = n - 1; i >= 0; i--) for (let k = i, sum = 0; k < n; k++) {
    sum += w[k]; if (sum > room && k > i) break;
    const end = k === n - 1, cost = 100 + (end ? (i && sum < em * 2.6 ? 40 : 0) : price(list, k) + 12 * (1 - Math.min(sum / room, 1)) ** 2) + best[k + 1];
    if (cost < best[i]) { best[i] = cost; next[i] = k + 1; }
  }
  const out = [];
  for (let i = 0; i < n; i = next[i]) out.push(list.slice(i, next[i]).join('').trim());
  return out;
}

/* ---------- 放到页面上 ---------- */
let pen, watch;
const live = new Set(), said = new WeakMap(), done = new WeakMap();
const LEAST = 18;                        // 时间段一行放不下时，那一句的字最多收到这么小
const sheetWidth = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; };

// 手机把文字放大了多少倍。有的手机放大后，样式里读到的字号还是原来的，所以量真正画出来的宽度
let zoom = 1, probe;
export const scale = () => zoom;
function gauge() {
  pen ??= document.createElement('canvas').getContext('2d');
  if (!probe) { probe = document.createElement('i'); probe.className = 'probe'; probe.ariaHidden = true; probe.textContent = '一二三'; document.body.append(probe); new ResizeObserver(() => requestAnimationFrame(gauge)).observe(probe); }
  pen.font = '100px sans-serif';
  const k = Math.min(3, Math.max(.7, sheetWidth(probe) / pen.measureText('一二三').width)); if (!(Math.abs(k - zoom) > .02)) return;
  zoom = k; const css = document.documentElement.style;
  document.documentElement.classList.toggle('grown', k > 1.02);
  css.setProperty('--k', k); css.setProperty('--big', Math.min(k, 1.1) / k); css.setProperty('--mid', Math.min(k, 1.25) / k);      // 本来就大的字少放一点，不然撑破画面
  live.forEach(e => put(e, said.get(e))); dispatchEvent(new Event('textscale'));
}
function fit(el) {
  const s = getComputedStyle(el), room = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
  if (!(room > 0) || done.get(el) === room + '/' + el.offsetHeight) return;
  el.style.removeProperty('--fs'); el.style.whiteSpace = 'nowrap';
  const text = said.get(el), plain = text.replaceAll('**', '').replaceAll('\n', ''), em = parseFloat(s.fontSize), font = `${s.fontWeight} ${em}px ${s.fontFamily}`;
  el.textContent = plain; pen.font = font;
  const real = plain ? sheetWidth(el) / pen.measureText(plain).width : 1, by = Math.abs(real - 1) < .02 ? 1 : real, wide = c => pen.measureText(c.replaceAll('**', '')).width * by;
  const span = Math.max(0, ...text.split('\n').flatMap(chunks).filter(c => /\d点/.test(c)).map(wide)), least = room < 260 ? 14 : LEAST, less = span > room ? Math.max(Math.min(1, least / (em * by)), Math.floor(room / span * 100) / 100) : 1;
  if (less < 1) el.style.setProperty('--fs', em * by * less / zoom + 'px');
  el.replaceChildren(...lines(text, room + 1, c => wide(c) * less, em * by * less).flatMap((t, i) => {
    const row = t.split('**').map((x, k) => { if (k % 2) { const b = document.createElement('b'); b.textContent = x; return b; } return x; }).filter(x => x !== '');
    return i ? [document.createElement('br'), ...row] : row;
  }));
  done.set(el, room + '/' + el.offsetHeight);
}
/** 写一句话。**这样** 是加粗。看得见的时候按实际宽度排行，宽度变了、字体到了再排一次 */
export function put(el, text) {
  if (!watch) {
    gauge();
    watch = new ResizeObserver(all => requestAnimationFrame(() => all.forEach(x => x.target.isConnected ? fit(x.target) : (live.delete(x.target), watch.unobserve(x.target)))));
    document.fonts?.addEventListener('loadingdone', () => live.forEach(e => put(e, said.get(e))));
  }
  said.set(el, text ?? ''); done.delete(el); el.style.whiteSpace = ''; el.style.removeProperty('--fs'); el.textContent = (text ?? '').replaceAll('**', '').replaceAll('\n', ''); live.add(el); watch.observe(el); fit(el);
  return el;
}
/** 新画的一块放上页面以后马上排好，免得闪一下没排过的样子 */
export const settle = () => live.forEach(e => e.isConnected ? fit(e) : live.delete(e));
export const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) put(e, text); return e; };

// 大标题：按能用的宽和高（单位是字号的同一种单位）挑最大的字号
const width = s => [...s].reduce((n, c) => n + (SHUT.test(c) ? .45 : /[\x20-\x7e]/.test(c) ? .55 : 1), 0);
function pack(text, room) {
  const out = [''];
  for (const c of text.startsWith('一半一半') ? ['一半', text.slice(2)] : chunks(text)) {
    if (width(c) > room) return null;
    const k = out.length - 1;
    if (width(out[k] + c) <= room) out[k] += c; else out.push(c);
  }
  return out;
}
export function headline(text, { w, h, max, min, small, smallMin, bare }) {
  const [head, ...more] = (text.replace(/。$/, '').match(/[^，；！？。]*[，；！？。]|[^，；！？。]+/g) ?? ['']), rest = more.join('');
  const first = bare && rest ? head.replace(/，$/, '') : head;      // 地方窄时，换行就当停顿，不写逗号
  for (const tail of rest ? [rest, ''] : ['']) {
    for (let s = max; s >= min; s -= max / 60) {
      const a = pack(first, w / s); if (!a) continue;
      for (let t = Math.min(small, s); t >= smallMin; t -= small / 30) {
        const b = tail ? pack(tail, w / t) : []; if (!b) continue;
        if (a.length * s * 1.08 + b.length * t * 1.14 <= h) return { big: a, bigSize: s, small: b, smallSize: t, left: tail ? '' : rest };
        if (!tail) break;
      }
    }
  }
  return { big: chunks(first), bigSize: min, small: [], smallSize: smallMin, left: rest };
}
