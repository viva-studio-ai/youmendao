// 把 majiangAnswer 给的数据画成一页。这里不添一句判断，只管摆。
import { put, make as el, settle, headline, scale } from './断行.js';
import { slotTexts, rangeText, spoken, dayText, weekText } from './时间.js';
const $ = s => document.querySelector(s);
const svg = s => { const t = document.createElement('template'); t.innerHTML = s; return t.content.firstElementChild; };

/* ---------- 座位图：东边三张和南、北是画的，西边三张左右翻 ---------- */
const place = d => d + (d.length === 1 ? '边' : '角');
const DIR = {   // y0 从图的哪一高度开始取；箭头从桌心指向脸朝的方向；sit 是「你坐这里」的位置，挨着人的头或肩；face 挨着箭头尖
  东南: { y0: 42, line: 'M182 158 104 91', face: [14, 72], sit: [296, 153] },
  东: { y0: 40, line: 'M176 168H76', face: [12, 140], sit: [270, 72], south: 226 },
  东北: { y0: 24, line: 'M170 178 102 233', face: [18, 206], sit: [292, 62], fold: true, side: 118 },
  北: { y0: 44, line: 'M178 206V304', face: [218, 354], sit: [232, 96], side: 142 },
  南: { y0: 60, line: 'M178 158V86', face: [212, 100], sit: [240, 306], side: 98 },
};
const FLIP = { 西南: '东南', 西: '东', 西北: '东北' }, H = 330;
const COMPASS = { 北: [195, 30], 南: [195, H - 12], 西: [16], 东: [374] };
export function seatPic({ sit, face }, small) {
  const base = FLIP[sit] ?? sit, d = DIR[base], mirror = !!FLIP[sit], y = d.y0;
  const X = x => mirror ? 390 - x : x, end = mirror ? ' text-anchor="end"' : '';
  const compass = Object.entries(COMPASS).filter(([k]) => k !== sit && k !== face && (!small || k === '北'))
    .map(([k, [x, v]]) => `<text x="${k === '南' && d.south ? X(d.south) : x}" y="${y + (small ? 46 : v ?? d.side ?? 176)}">${k}</text>`).join('');
  const labels = small ? '' : `${(d.fold ? ['脸朝', face] : ['脸朝' + face]).map((t, i) => `<text class="lab" x="${X(d.face[0])}" y="${d.face[1] + i * 24}"${end}>${t}</text>`).join('')}
    <text class="lab big" x="${X(d.sit[0])}" y="${d.sit[1]}"${end}>你坐这里</text><text class="lab" x="${X(d.sit[0])}" y="${d.sit[1] + 25}"${end}>${place(sit)}</text>`;
  const id = 'ah' + sit;
  return svg(`<div class="seat-pic${small ? ' small' : ''}" data-sit="${sit}"><div class="shot${mirror ? ' flip' : ''}"><img src="图/座位_${base}.webp" alt="" style="top:${-y / H * 100}%"></div><svg viewBox="0 ${y} 390 ${H}" role="img" aria-label="从上往下看的麻将桌：你坐${place(sit)}，脸朝${face}">
    <defs><marker id="${id}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0 0 10 5 0 10 2.6 5z" fill="#b93420"/></marker></defs>
    <g${mirror ? ' transform="translate(390) scale(-1 1)"' : ''}><path class="face" pathLength="120" d="${d.line}" marker-end="url(#${id})"/></g>
    <g class="compass">${compass}</g>${labels}</svg></div>`);
}

/* ---------- 衣服 ---------- */
const CLOTH = {
  黑: ['#43474a', '#202325', '#121415'], 深蓝: ['#3f5f92', '#213a66', '#142646'], 红: ['#d9553f', '#b93420', '#8d2415'], 白: ['#ffffff', '#f4f2ea', '#d6d3c6'],
  金: ['#ecc873', '#cf9f3c', '#a27526'], 黄: ['#ffe07a', '#f0bf33', '#c99718'], 棕: ['#a8744c', '#7a4c2b', '#55321a'], 绿: ['#4f9a7e', '#2b6c57', '#1b5141'],
};
const colorWord = c => c + '色';
function rail(colors) {
  const w = 176, W = w * colors.length;
  return svg(`<svg viewBox="0 0 ${W} 236" style="width:${Math.min(84 * colors.length, 168)}px" role="img" aria-label="${colors.map(colorWord).join('、')}上衣，挂在墙上"><defs>
    <path id="shirt" d="M52 26C46 28 34 31 25 36 14 42 8 64 0 96l25 9 9-27c2 32 1 66-2 102 32 7 70 7 102 0-3-36-4-70-2-102l9 27 25-9c-8-32-14-54-25-60-9-5-21-8-27-10-8 14-54 14-62 0z"/>
    ${colors.map((c, i) => { const [a, b, d] = CLOTH[c] ?? CLOTH.黑; return `<linearGradient id="cl${i}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></linearGradient>`; }).join('')}</defs>
    <rect y="16" width="${W}" height="12" rx="2" fill="#a56c3e"/><rect y="16" width="${W}" height="4" rx="2" fill="#c78d58"/>
    ${colors.map((c, i) => `<g transform="translate(${i * w + 5} 28)"><use href="#shirt" transform="translate(9 9)" fill="#1c3a30" opacity=".16"/><path d="M83-6v22M44 34 83 14l39 20" stroke="#8d6a45" stroke-width="4" fill="none" stroke-linecap="round"/><use href="#shirt" fill="url(#cl${i})"/><path d="M60 60c6 40 4 80-4 118M112 66c-4 34-2 74 4 110M83 52v128" stroke="#000" stroke-opacity="${c === '白' ? .12 : .26}" stroke-width="2.5" fill="none"/></g>`).join('')}</svg>`);
}

/* ---------- 整页 ---------- */
// 墙上能写字的地方：门开得越小，门板占得越多。单位是画面宽的百分之一
const ROOM = { go: { w: 80, h: 41 }, half: { w: 51, h: 39.5 }, no: { w: 43.5, h: 39.5, bare: true } };
export function headOf(answer, wide, { head, left, sub }) {
  const fit = headline(answer.headline, wide ? { w: 42, h: 19.5, max: 9.2, min: 5, small: 5, smallMin: 3.6 }
    : { ...ROOM[answer.verdict], max: 22.5, min: 13, small: 10.7, smallMin: 7 });
  const row = (lines, cls, size) => lines.map(t => { const s = el('span', cls); s.textContent = t; s.style.setProperty('--fs', `calc(${size}cqw / var(--k))`); return s; });
  head.replaceChildren(...row(fit.big, 'v-big', fit.bigSize), ...row(fit.small, 'v-small', fit.smallSize));
  left.hidden = !fit.left; put(left, fit.left); sub.hidden = !answer.sub; put(sub, answer.sub);
}

/** 「为什么这么说」里的一条条出处 */
export function pages(e, sources) {
  e.ontoggle = settle;
  e.open = false;
  e.querySelector('.pages').replaceChildren(...sources.map(s => {
    const f = el('figure'); f.append(el('figcaption', '', s.forWhat));
    if (s.quote) { const p = el('div', s.quote.length > 44 ? 'page long' : 'page'), q = el('blockquote'), c = el('cite'); q.textContent = `「${s.quote}」`; c.textContent = `《${s.book.replace(/[《》]/g, '')}》`; p.append(q, c); f.append(p); }
    else if (s.book !== '没有出处') f.append(el('p', '', '这条当时没写明出处。'));      // 以前锁定的老记录里有几条这样的
    return f;
  }));
}
export const drawHead = (answer, wide) => headOf(answer, wide, { head: $('#a-head'), left: $('#a-left'), sub: $('#a-sub') });
export const whenText = (r, fmt) => `${dayText(r.date)} ${weekText(r.date)}，${rangeText(r.startMin, r.endMin, fmt)}，${r.city}`;
export function draw(record, fmt, wide) {
  const a = record.answer, show = (sel, on) => { const e = $(sel); e.hidden = !on; return on && e; };
  $('#mj-answer').dataset.verdict = a.verdict;
  put($('#a-when'), whenText(record, fmt));
  drawHead(a, wide);
  let e = show('#a-why', a.why); if (e) put(e.lastElementChild, a.why);

  if (e = show('#a-slots', a.slots?.length)) {
    const ol = e.querySelector('ol'), times = slotTexts(a.slots, fmt);
    ol.className = (a.slots.length > 5 ? 'many' : a.slots.length > 3 ? 'some' : 'few') + ' n' + a.slots.length;
    ol.style.setProperty('--cols', a.slots.map((s, i) => `minmax(${i ? '290px' : 'calc(276px + max(14px, 50cqw - 540px))'},${Math.max(.8, (s.endMin - s.startMin) / 120)}fr)`).join(' '));
    ol.replaceChildren(...a.slots.map((s, i) => {
      const li = el('li', s.level); li.style.setProperty('--len', [...s.label].length);
      const n = a.slots.length, size = { good: [80, 48, 36], mixed: [40, 28, 28], bad: [38, 30, 28] }[s.level][n > 5 ? 2 : n > 3 ? 1 : 0], room = $('#mj-answer').clientWidth - 44;
      const words = [...times[i]].reduce((k, c) => k + (/\d/.test(c) ? .56 : 1), 0) * 22 * Math.min(scale(), 1.25), tag = Math.min(size * s.label.length, 196) * Math.min(scale(), 1.1);
      const long = !wide && (s.level === 'mixed' ? words + 24 > (room + 44) * (n > 3 ? .63 : .58) : words + tag + 16 > room); if (long) li.classList.add('long');      // 放不下一行，字挪到时间下面
      if (s.level === 'mixed') li.append(svg(`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${long ? 'M100 38V100H0V72z' : a.slots.length > 3 ? 'M73 0H100V100H62z' : 'M100 0V100H0z'}"/></svg>`));
      if (s.level === 'good' && a.slots.findIndex(x => x.level === 'good') === i) { const l = el('i', 'leaf leaf-c'); l.ariaHidden = true; li.append(l); }
      const t = el('span', 't'), b = el('strong'); t.textContent = times[i]; b.textContent = s.label; li.append(t, b); return li;
    }));
  }
  if (e = show('#a-happen', a.happen?.length)) e.replaceChildren(e.firstElementChild, ...a.happen.map(t => el('p', '', t)));

  if (e = show('#a-seat', a.seat?.sit)) {
    const s = a.seat, next = s.then?.[0], at = next && spoken(next.startMin, fmt);
    put(e.querySelector('.seat-main'), next ? `先坐${place(s.sit)}，${at}以后换到${place(next.sit)}。` : `坐${place(s.sit)}，脸朝${s.face}。`);
    const n = e.querySelector('.seat-note'); n.hidden = !s.note || !!next; put(n, s.note);
    const q = e.querySelector('.seat-square'); q.hidden = !s.square; put(q, s.square);
    const fig = (seat, cap) => { const f = el('figure'); f.append(seatPic(seat, !!cap)); if (cap) f.append(el('figcaption', '', cap)); return f; };
    const box = e.querySelector('.seat-pics'); box.classList.toggle('two', !!next);
    box.replaceChildren(...next ? [fig(s, `先坐${place(s.sit)}，脸朝${s.face}`), fig(next, `${at}起坐${place(next.sit)}，脸朝${next.face}`)] : [fig(s)]);
  }
  if (e = show('#a-wear', a.wear?.colors?.length)) {
    const w = a.wear; put(e.querySelector('.wear-main'), w.colors.map(colorWord).join(w.colors.length > 2 ? '、' : '或') + '。');
    e.querySelector('.rail').replaceChildren(rail(w.colors));
    const n = e.querySelector('.wear-note'), extra = (w.note ?? '').replace(/^图个彩头[，。]?/, ''); n.hidden = !extra; put(n, extra);
  }
  if (e = show('#a-fall', a.fallback?.text)) { put(e.querySelector('h2'), a.fallback.title); put(e.querySelector('p'), a.fallback.text); }
  if (e = show('#a-book', a.sources?.length)) pages(e, a.sources);
  settle();
  // 图上的字不跟着手机放大，不然会压到人和桌子。有的手机会放大图里的字，有的不会，量一下再抵回去
  for (const p of document.querySelectorAll('#a-seat svg')) {
    const t = p.querySelector('.lab.big') ?? p.querySelector('text'); p.style.removeProperty('--sv'); if (!t) continue;
    const k = t.getComputedTextLength() / (t.textContent.length * (t.matches('.big') ? 22 : 46)); if (k > 0 && Math.abs(k - 1) > .02) p.style.setProperty('--sv', 1 / k);
  }
}
