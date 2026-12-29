// 问件事：填写页和答案页。答案都是 wenshiAnswer 给的，这里只管摆，不添判断。
import { put, make, settle, scale } from './断行.js';
import { nowAt, dayText, weekText, spoken } from './时间.js';
import { cities, engine } from './接口.js';
import { cityBox } from './城市.js';
import { KIND, stageText } from './三类.js';
import { careful } from './求助.js';
import { headOf, pages } from './答案.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const form = $('#form-ask'), err = $('#err-ask'), stages = $('#w-stages'), city = cityBox($('#w-city'), $('#w-city-list'), err);
const val = n => form.querySelector(`[name=${n}]:checked`)?.value ?? null;

/* ---------- 填写 ---------- */
function pick() {
  const kind = val('kind'), box = $('#w-more'); box.hidden = !kind; if (!kind) return;
  stages.replaceChildren(...Object.entries(KIND[kind].stage).map(([k, name]) => {
    const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
    i.type = 'radio'; i.name = 'stage'; i.value = k; i.onchange = warn; s.textContent = name; l.append(i, s); return l;
  }));
  $('#w-sex').hidden = kind !== 'qing'; $('#w-ref').hidden = kind !== 'gong'; warn(); put(err, '');
}
const warn = () => { const on = val('kind') === 'cai' && val('stage') === 'other'; $('#w-invest').hidden = !on; settle(); };
$$('#form-ask [name=kind]').forEach(r => r.addEventListener('change', pick));

export async function enter(lastCity) {
  put(err, ''); pick();
  try { const [, list] = await Promise.all([engine(), cities()]); city.load(list, lastCity); } catch { put(err, '没加载全，刷新一下再试。'); }
}
/** 填好了返回要问的，没填好返回 null */
export function read() {
  put(err, '');
  const kind = val('kind'), stage = val('stage');
  if (!kind) { put(err, '先点一样：求财、感情，还是工作。'); return null; }
  if (!stage) { put(err, '点一个最像的情况。'); return null; }
  const town = city.get('写一下你在哪个城市。'); if (!town) return null;
  const now = new Date(Date.now() + 8 * 3600e3);      // 北京时间
  return {
    kind, stage, sex: kind === 'qing' && ['m', 'f'].includes(val('sex')) ? val('sex') : null, ref: kind === 'gong' ? { yes: true, no: false }[val('ref')] ?? null : null,
    date: now.toISOString().slice(0, 10), minute: now.getUTCHours() * 60 + now.getUTCMinutes(),
    city: town.name, prov: town.prov, lng: town.lng, lat: town.lat,
  };
}
/** 点「点这里」去有电话的那一页时，按填的城市给号码 */
export const where = () => city.peek()?.prov ?? '';
export const complain = t => put(err, t);

/* ---------- 答案 ---------- */
const clock = m => `${Math.floor(m / 60) % 12 || 12}点${m % 60 ? `${m % 60}分` : ''}`;
export const askWhen = r => `${dayText(r.date)} ${weekText(r.date)}，${spoken(r.minute, clock)}问的，\n${stageText(r)}`;
export function drawAsk(r, wide, twice) {
  const a = r.answer, show = (sel, on) => { const e = $(sel); e.hidden = !on; return on && e; }; let e;
  $('#ask-answer').dataset.verdict = a.verdict;
  const when = askWhen(r); put($('#w-when'), wide ? when.replace('\n', '') : scale() > 1.05 ? when.replace(/ 周./, '') : when);      // 字放大以后，去掉周几才放得下两行
  headOf(a, wide, { head: $('#w-head'), left: $('#w-left'), sub: $('#w-sub') });
  if (e = show('#w-twice', twice)) put(e, '今天问过了，这是上次那份。');
  if (e = show('#w-notice', a.notice)) put(e, a.notice);
  if (e = show('#w-why', a.why)) put(e.lastElementChild, a.why);
  if (e = show('#w-happen', a.happen?.length)) e.replaceChildren(e.firstElementChild, ...a.happen.map(t => make('p', '', t)));
  $('#w-money').hidden = !(r.kind === 'cai' && r.stage === 'other') || !!a.notice?.includes('投钱');      // 上面说过就不说两遍
  if (e = show('#w-advice', a.advice?.text)) { put(e.querySelector('h2'), a.advice.title); put(e.querySelector('.key'), a.advice.text); }
  if (e = show('#w-again', a.again)) put(e.querySelector('p'), a.again);
  put($('#w-read'), `答案只看你点的「${KIND[r.kind].stage[r.stage]}」和问的时间。`);
  if (e = show('#w-book', a.sources?.length)) pages(e, a.sources);
  put($('#w-careful'), careful(r.prov));
  settle();
}
