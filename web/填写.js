// 打麻将的填写页：哪天、几点到几点、哪个城市
import { addDays, dayText, weekText, spoken, nowAt, real } from './时间.js';
import { put } from './断行.js';
import { cities, engine } from './接口.js';
import { cityBox } from './城市.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const OPEN = 300, LAST = 1710, STEP = 30, MOST = 12 * 60;      // 一天从早上5点排到第二天凌晨；一场最多 12 小时
let now, fmt, touched = false;

const from = $('#from'), to = $('#to'), date = $('#date'), err = $('#err-mj'), city = cityBox($('#city'), $('#city-list'), err);
const fill = (s, a, b, v) => s.replaceChildren(...Array.from({ length: (b - a) / STEP + 1 }, (_, i) => { const m = a + i * STEP; return new Option(spoken(m, fmt), m, false, m === v); }));
const span = (a, b) => { a = Math.max(OPEN, Math.min(LAST, a)); fill(from, OPEN, LAST, a); ends(b); };
const ends = b => { const a = +from.value; fill(to, a + STEP, a + MOST, Math.max(a + STEP, Math.min(a + MOST, b))); light(); };
const day = () => $('[name=day]:checked').value;

const QUICK = [['现在', () => { const a = Math.floor(now.min / STEP) * STEP; return [a, a + 240]; }], ['下午', () => [780, 1080]], ['晚上', () => [1140, 1380]], ['下午到晚上', () => [780, 1260]]];
const quick = $('#quick'), panes = $('#panes');
quick.replaceChildren(...QUICK.map(([name, get], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = () => { touched = true; if (!i) $('[value=today]').checked = true; span(...get()); }; return b; }));
panes.innerHTML = '<i><b></b><b></b></i>'.repeat(24);
function light() {
  const a = +from.value, b = +to.value;
  panes.querySelectorAll('b').forEach((p, i) => { const m = OPEN + i * STEP; p.classList.toggle('lit', m >= a && m < b); });
  [...quick.children].forEach((q, i) => { const [x, y] = QUICK[i][1](), on = x === a && y === b && (i || day() === 'today'); q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); });
}
from.onchange = () => { touched = true; const len = +to.value - (+from.dataset.was || +from.value); from.dataset.was = from.value; ends(+from.value + (len > 0 ? len : 240)); };
from.onfocus = () => from.dataset.was = from.value;
to.onchange = () => { touched = true; light(); };
$$('[name=day]').forEach(r => r.addEventListener('change', light));
const showDate = () => { $('#d2').textContent = date.value ? `${dayText(date.value)} ${weekText(date.value)}` : '别的日子'; };
date.addEventListener('click', () => { date.value ||= now.date; $('[value=pick]').checked = true; showDate(); light(); try { date.showPicker(); } catch {} });
date.addEventListener('change', () => { $('[value=pick]').checked = true; showDate(); light(); });

/* ---------- 进来时、提交时 ---------- */
export async function enter(lastCity) {
  now = nowAt(Date.now()); put(err, '');
  $('#d0').textContent = dayText(now.date) + (now.late ? '夜里' : ''); $('#d1').textContent = dayText(addDays(now.date, 1));
  let list;
  try { [{ fmtTime: fmt }, list] = await Promise.all([engine(), cities()]); }
  catch { put(err, '没加载全，刷新一下再试。'); return; }
  if (!touched) span(...QUICK[0][1]()); else light();
  city.load(list, lastCity);
}
export function read() {
  put(err, '');
  if (!fmt) { put(err, '没加载全，刷新一下再试。'); return null; }
  if (day() === 'pick' && !date.value) { put(err, '选一下是哪天。'); return null; }
  const town = city.get('写一下在哪个城市打。'); if (!town) return null;
  const d = day() === 'today' ? now.date : day() === 'tomorrow' ? addDays(now.date, 1) : date.value;
  return { ...real(d, +from.value, +to.value), city: town.name, prov: town.prov, lng: town.lng, lat: town.lat };
}
export const complain = t => { put(err, t); };
