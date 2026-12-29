import { play, ready, stop, still, wideQ } from './门.js';
import { ask, askThing, engine } from './接口.js';
import { draw, drawHead, whenText } from './答案.js';
import { put, make, settle } from './断行.js';
import { dayText, weekText, rangeText } from './时间.js';
import * as book from './记录.js';
import * as form from './填写.js';
import * as thing from './问事.js';
import { KIND, stageText } from './三类.js';
import { calls } from './求助.js';
import { saveFile, readFile } from './备份.js';
import { nowAt } from './时间.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
const store = book.open();
const WAIT = 5 * 864e5;      // 问的事过 5 天还没点结果，首页提一句
const UNSAFE = '这部手机不让存，关掉就没了。';
const RESULT = { win: '赢了', lose: '输了', even: '打平' }, SAID = { go: '说能去', half: '说一半一半', no: '说不合适' };

/* ---------- 换画面 ---------- */
function placeDoors() {           // 电脑上，说明文字跟着门走
  const s = $('.scene-home'), W = s.clientWidth, H = s.clientHeight;
  for (const [sel, x] of [['.dl-mj', -1], ['.dl-ask', 1]]) {
    const a = $(sel);
    if (!wideQ.matches) { a.style.cssText = ''; a.firstElementChild.style.cssText = ''; continue; }
    const k = Math.max(W / 1440, H / 900), px = 1440 / 7 * k, top = (H - 900 * k) * .4;
    const w = .98 * px, cx = W / 2 + x * .75 * px, y = top + (3.35 - 2.3) * px, h = 2.45 * px;
    a.style.cssText = `left:${cx - w / 2}px;top:${y}px;width:${w}px;height:${h}px;right:auto`;
    a.firstElementChild.style.cssText = x < 0 ? `right:${w + 34}px;top:${h * .3}px;text-align:right` : `left:${w + 34}px;top:${h * .3}px`;
  }
}
let cur = null, twice = null, tick = 0;
async function show() {
  const me = ++tick, [id, arg] = decodeURIComponent(location.hash.slice(1)).split('/');
  let v = document.getElementById(id)?.classList.contains('view') ? id : 'home';
  if (v === 'mj-answer' || v === 'done') { cur = store.find(arg); if (!cur) v = store.list.length ? 'log' : 'home'; }
  if (v === 'ask-answer' || v === 'w-done') { cur = store.findAsk(arg); if (!cur) v = store.asks.length ? 'log' : 'home'; }
  let fmt;
  if (['mj-answer', 'done', 'log'].includes(v)) try { fmt = (await engine()).fmtTime; } catch { v = 'home'; }
  if (me !== tick) return;
  $$('.view').forEach(e => e.hidden = e.id !== v);
  scrollTo(0, 0); stop();
  if (v === 'home') {
    placeDoors(); play($('#home canvas'), 'home');
    const r = store.list.filter(x => !x.result && !book.isLate(x) && book.ended(x)).sort((a, b) => book.ended(a) - book.ended(b) || b.at - a.at)[0];
    const t = !r && store.asks.filter(x => !x.result && Date.now() - x.at > WAIT).sort((a, b) => b.at - a.at)[0];      // 问的事过几天再催，牌局优先
    $('#pending').hidden = !r && !t;
    if (r) { $('#pending').href = '#done/' + r.id; put($('#pending span'), `${dayText(r.date)}那场，打完了吗？`); }
    if (t) { $('#pending').href = '#w-done/' + t.id; put($('#pending span'), `${dayText(t.date)}问的${KIND[t.kind].name}，有结果了吗？`); }
    ready('homeMj'); ready('homeAsk'); engine().catch(() => {});
  }
  if (v === 'mj') { form.enter(store.city); ready('go'); }
  if (v === 'mj-answer') {
    draw(cur, fmt, wideQ.matches); tally();
    const sc = $('#mj-answer .scene'); sc.classList.remove('play'); void sc.offsetWidth; sc.classList.add('play');
    sc.dataset.ready = ''; play($('canvas', sc), cur.answer.verdict).then(() => sc.dataset.ready = 1);
    watchSeat();
  }
  if (v === 'done') renderDone(fmt);
  if (v === 'log') renderLog(fmt, arg);
  if (v === 'ask') { thing.enter(store.city); ready('ask-no'); }
  if (v === 'ask-answer') {
    thing.drawAsk(cur, wideQ.matches, twice === cur.id); tallyAsk();
    const sc = $('#ask-answer .scene'); sc.classList.remove('play'); void sc.offsetWidth; sc.classList.add('play');
    sc.dataset.ready = ''; play($('canvas', sc), 'ask-' + cur.answer.verdict).then(() => sc.dataset.ready = 1);
  }
  if (v === 'w-done') renderAskDone();
  if (v === 'stop') renderStop();
}
addEventListener('hashchange', show);
wideQ.addEventListener('change', () => {   // 横竖屏、窗口变宽变窄：只换画幅，不重放开门
  const v = $('.view:not([hidden])'), cv = $('.scene canvas', v); if (!cv) return;
  if (v.id === 'home') { placeDoors(); play(cv, 'home'); return; }
  if (v.id === 'ask-answer') { thing.drawAsk(cur, wideQ.matches, twice === cur.id); play(cv, 'ask-' + cur.answer.verdict, 0).then(() => $('.scene', v).dataset.ready = 1); return; }
  drawHead(cur.answer, wideQ.matches); play(cv, cur.answer.verdict, 0).then(() => $('.scene', v).dataset.ready = 1);
});
addEventListener('textscale', () => { if (cur && !$('#ask-answer').hidden) { thing.drawAsk(cur, wideQ.matches, twice === cur.id); tallyAsk(); return; } if (cur && !$('#mj-answer').hidden) engine().then(e => { draw(cur, e.fmtTime, wideQ.matches); tally(); }); });
addEventListener('resize', () => $('#home').hidden || placeDoors());

const flood = $('.flood');
let busy = false;
$$('.door-link').forEach(a => a.addEventListener('click', async e => {
  e.preventDefault(); if (busy) return; busy = true;
  const p = play($('#home canvas'), a.dataset.open === 'mj' ? 'homeMj' : 'homeAsk', 620);
  await Promise.race([p, wait(1500)]);
  flood.className = 'flood in'; await wait(400);
  location.hash = a.dataset.open; await wait(60);
  flood.className = 'flood out'; busy = false;
}));
let eye;
function watchSeat() {
  const s = $('#a-seat'); s.classList.remove('seen'); eye?.disconnect();
  eye = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { s.classList.add('seen'); eye.disconnect(); } }, { threshold: .35 }); eye.observe(s);
}

/* ---------- 起课 ---------- */
$('#form-mj').addEventListener('submit', async e => {
  e.preventDefault(); const q = form.read(); if (!q || busy) return;
  busy = true;
  try {
    let r = store.same(q);                   // 同一场再问一次，给的还是当时锁定的那份答案
    r ??= store.add(q, await ask(q)).record;
    location.hash = 'mj-answer/' + r.id;
  } catch (x) { console.error(x); form.complain('没算出来，刷新一下再试。'); }
  busy = false;
});

$('#form-ask').addEventListener('submit', async e => {
  e.preventDefault(); const q = thing.read(); if (!q || busy) return;
  busy = true;
  try {
    let r = store.sameAsk(q); twice = r?.id ?? null;      // 同一天、同一类、同一种情况，给的还是上次那份
    r ??= store.addAsk(q, await askThing(q)).record;
    location.hash = 'ask-answer/' + r.id;
  } catch (x) { console.error(x); thing.complain('没算出来，刷新一下再试。'); }
  busy = false;
});
function renderStop() {
  $('#stop-calls').replaceChildren(...calls(thing.where() || store.city?.prov).map(([no, why]) => {
    const li = document.createElement('li'), a = document.createElement('a'); a.href = 'tel:' + no; a.textContent = '打 ' + no; li.append(a, make('p', '', why)); return li;
  }));
  settle();
}

/* ---------- 记录 ---------- */
const dots = n => Array.from({ length: book.NEED }, (_, i) => `<i${i < n ? ' class="full"' : ''}></i>`).join('');
function tally() {
  const { n } = book.score(store.list), late = book.isLate(cur);
  $('#mj-answer .dots').innerHTML = dots(n);
  put($('#a-tally'), `${n < book.NEED ? `满 ${book.NEED} 次看说中几次，现在 **${n}** 次。` : `你已经记了 **${n}** 次。`}${store.safe ? '' : UNSAFE}`);
  $('#a-done').href = '#done/' + cur.id; $('#a-done').textContent = late ? '记一下结果' : '打完回来点一下';
}
function renderDone(fmt) {
  const r = cur, can = book.started(r), v = $('#done'), saved = $('.saved', v);
  $('#done-back').href = '#mj-answer/' + r.id;
  put($('#done-when'), whenText(r, fmt));
  $('.tiles', v).classList.toggle('chosen', !!r.result);
  $$('.tiles button', v).forEach(b => { const on = b.dataset.r === r.result; b.disabled = !can; b.classList.toggle('sel-on', on); b.setAttribute('aria-pressed', on); });
  const say = (big, text) => saved.replaceChildren(...(big ? [make('b', '', big)] : []), ...(text ? [make('p', '', text)] : [])) ?? settle();
  if (!can) return say('还没开打', '打完再来点。');
  if (!r.result) return say('', book.isLate(r) ? '这场是打完才算的，记着看看，不算进说中几次。' : '');
  const { n } = book.score(store.list);
  say(`${RESULT[r.result]}，记下了。`, book.isLate(r) ? '这场是打完才算的，不算进说中几次。' : r.answer.verdict === 'half' ? '这场说的是一半一半，单独记。' : r.result === 'even' ? '打平单独记，不算对也不算错。' : n < book.NEED ? `现在 ${n} 次，满 ${book.NEED} 次给你看说中几次。` : '');
  const row = make('div', 'row'); row.innerHTML = '<button type="button">点错了，重选</button><a href="#log">看记录</a>'; saved.append(row);
  if (!store.safe) row.before(make('p', '', UNSAFE));
  $('button', saved).onclick = () => { store.mark(r.id, null); renderDone(fmt); };
}
$$('#done .tiles button').forEach(b => b.onclick = async () => {
  store.mark(cur.id, b.dataset.r); renderDone((await engine()).fmtTime);
  $('#done .saved').scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
});
function renderLog(fmt, tab = $('#log-ask').hidden ? '' : 'ask') {
  const ask = tab === 'ask' || (!tab && !store.list.length && store.asks.length > 0);
  $('#log-mj').hidden = ask; $('#log-ask').hidden = !ask;
  $('#tab-mj').setAttribute('aria-current', !ask); $('#tab-ask').setAttribute('aria-current', ask);
  renderAsks();
  const s = book.score(store.list), h = s.half, side = [];
  if (h.n) side.push(`说一半一半的 ${h.n} 次，单独记：赢了 ${h.win} 次，输了 ${h.lose} 次，打平 ${h.even} 次。`);
  if (s.even) side.push(`打平 ${s.even} 次，不算对也不算错。`);
  if (s.late) side.push(`打完才算的 ${s.late} 次，不算数。`);
  const big = make('p', 'big'), row = make('div', 'dots'); row.ariaHidden = true; row.innerHTML = dots(s.n);
  big.innerHTML = s.n < book.NEED ? `<b>${s.n}</b>\u00a0次` : `<span>${s.n}\u00a0次里</span><span>说中\u00a0<b>${s.hit}</b>\u00a0次</span>`;
  const lines = s.n < book.NEED ? [`满 ${book.NEED} 次，再告诉你说中几次。`]
    : [`每次都猜你会${s.side}，能对 ${s.same} 次。`, s.hit > s.same ? '多出来的几次，也可能是碰巧。' : s.hit === s.same ? '跟每次都猜同一边一样。' : '还不如每次都猜同一边。'];
  $('#score').replaceChildren(big, ...(s.n < book.NEED ? [row] : []), ...lines.map(t => make('p', '', t)), ...side.map(t => make('p', 'side', t)));
  const games = [...store.list].sort((a, b) => b.date.localeCompare(a.date) || b.startMin - a.startMin || b.at - a.at);
  $('#games').replaceChildren(...games.map(r => {
    const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('a');
    a.href = '#mj-answer/' + r.id; a.className = 'game';
    a.innerHTML = '<b></b><span></span><span></span>';
    a.children[0].textContent = `${dayText(r.date)} ${weekText(r.date)}`; put(a.children[1], `${rangeText(r.startMin, r.endMin, fmt)}，${r.city}`); a.children[2].textContent = SAID[r.answer.verdict];
    b.href = '#done/' + r.id; b.className = 'res ' + (r.result ?? 'none'); b.textContent = r.result ? RESULT[r.result] : book.started(r) ? '点一下' : '没到点';
    li.append(a, b); return li;
  }));
  if (!games.length) $('#games').replaceChildren(make('li', 'empty', '还没有记录。看一次能不能去，就记在这里。'));
  wipe(false); spare(); settle();
}
function spare(said = '') {
  const has = store.list.length + store.asks.length > 0, nudge = has && store.remind;
  $('#nudge').hidden = $('#told').hidden = !nudge; $('#save-out').hidden = !has;
  if (nudge) put($('#nudge'), '已经记了好几次，存一份吧，免得哪天没了。');
  put($('#keep'), store.safe ? '记录只存在这部手机里，换手机或清掉浏览器就没了。苹果手机一个星期没点过这个网页，也可能自己清掉。' : UNSAFE);
  put($('#said'), said); settle();
}
$('#told').onclick = () => { store.told(); spare(); };
$('#save-out').onclick = async () => {
  const how = await saveFile(store.pack(), nowAt(Date.now()).date).catch(() => 'fail');
  if (how === 'shared' || how === 'download') store.told();
  spare({ shared: '交给手机了，记住放在哪里。', download: '在下载了，去手机的「下载」里看一眼有没有。', cancel: '没存。', fail: '没存成，换个浏览器打开再试。' }[how]);
};
$('#read-in').onclick = () => $('#spare-file').click();
$('#spare-file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let said;
  try {
    const r = store.unpack(await readFile(f)), got = [r.added && `多了 ${r.added} 场`, r.filled && `补上 ${r.filled} 场的输赢`, r.asks && `多了 ${r.asks} 件事`, r.asksFilled && `补上 ${r.asksFilled} 件事的结果`].filter(Boolean);
    said = (got.length ? `读回来了，${got.join('，')}。` : r.bad ? '' : '这些都已经有了，没有多出来的。') + (r.bad ? `有 ${r.bad} 条坏了，跳过了。` : '') + (r.saved ? '' : UNSAFE);
  } catch { said = '这个文件读不了，原来的记录没动。'; }
  renderLog((await engine()).fmtTime); spare(said);
};
function wipe(sure) {
  const w = $('#wipe'); w.hidden = !(store.list.length + store.asks.length);
  w.innerHTML = sure ? `<p role="alert"></p><div class="row"><button type="button" class="yes">清空</button><button type="button" class="no">先不清</button></div>` : '<button type="button" class="ask">清空记录</button>';
  if (!sure) { $('.ask', w).onclick = () => { wipe(true); $('.no', w).focus(); w.scrollIntoView({ block: 'nearest' }); }; return; }
  put($('p', w), `真的清空？${[store.list.length && `打麻将 ${store.list.length} 次`, store.asks.length && `问事 ${store.asks.length} 次`].filter(Boolean).join('，')}，都会没了，找不回来。`);
  $('.no', w).onclick = () => wipe(false);
  $('.yes', w).onclick = async () => { const ok = store.clear(); renderLog((await engine()).fmtTime); if (!ok) $('#score').append(make('p', '', '没清掉，再试一次。')); };
}
/* ---------- 问件事的记录 ---------- */
const HIT = { yes: '说中了', no: '没说中', unknown: '还不知道' }, THEN = { go: '说合适', half: '说一半一半', no: '说不合适' };
function tallyAsk() {
  const { n } = book.scoreAsk(store.asks)[cur.kind], name = KIND[cur.kind].name;
  $('#ask-answer .dots').innerHTML = dots(n);
  put($('#w-tally'), `${n < book.NEED ? `${name}满 ${book.NEED} 次看说中几次，现在 **${n}** 次。` : `${name}你已经记了 **${n}** 次。`}${store.safe ? '' : UNSAFE}`);
  $('#w-done-link').href = '#w-done/' + cur.id;
}
function renderAskDone() {
  const r = cur, v = $('#w-done'), saved = $('.saved', v), { n } = book.scoreAsk(store.asks)[r.kind];
  $('#w-done-back').href = '#ask-answer/' + r.id;
  put($('#w-done-when'), thing.askWhen(r)); put($('#w-done-said'), `那天说的是：${r.answer.headline}。`);
  $('.tiles', v).classList.toggle('chosen', !!r.result);
  $$('.tiles button', v).forEach(b => { const on = b.dataset.r === r.result; b.classList.toggle('sel-on', on); b.setAttribute('aria-pressed', on); });
  if (!r.result) { saved.replaceChildren(); settle(); return; }
  const row = make('div', 'row'); row.innerHTML = '<button type="button">点错了，重选</button><a href="#log/ask">看记录</a>';
  saved.replaceChildren(make('b', '', r.result === 'unknown' ? '那就先放着。' : `${HIT[r.result]}，记下了。`), make('p', '', r.result === 'unknown' ? '有结果了再来点。' : r.answer.verdict === 'half' ? '这次说的是一半一半，单独记。' : n < book.NEED ? `${KIND[r.kind].name}现在 ${n} 次，满 ${book.NEED} 次给你看说中几次。` : `${KIND[r.kind].name}现在 ${n} 次。`), ...(store.safe ? [] : [make('p', '', UNSAFE)]), row);
  settle(); $('button', saved).onclick = () => { store.markAsk(r.id, null); renderAskDone(); };
}
$$('#w-done .tiles button').forEach(b => b.onclick = () => {
  store.markAsk(cur.id, b.dataset.r); renderAskDone();
  $('#w-done .saved').scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
});
function renderAsks() {
  const all = book.scoreAsk(store.asks);
  $('#w-score').replaceChildren(...Object.entries(KIND).map(([k, { name }]) => {
    const s = all[k], box = make('section', 'kind'), h = make('h2', '', name), said = [];
    if (s.n < book.NEED) said.push(`**${s.n}** 次，满 ${book.NEED} 次再告诉你说中几次。`);
    else said.push(`${s.n} 次里说中 **${s.hit}** 次。`, `每次都猜「${s.side}」，能对 ${s.same} 次。`, s.hit > s.same ? '多出来的几次，也可能是碰巧。' : s.hit === s.same ? '跟每次都猜同一边一样。' : '还不如每次都猜同一边。');
    if (s.half.n) said.push(`说一半一半的 ${s.half.n} 次，单独记：说中 ${s.half.hit} 次。`);
    if (s.unknown) said.push(`还不知道的 ${s.unknown} 次，不算。`);
    const bar = make('div', 'bar'); bar.ariaHidden = true; bar.innerHTML = `<i style="width:${Math.min(100, s.n / book.NEED * 100)}%"></i>`;
    box.append(h, bar, ...said.map(t => make('p', '', t))); return box;
  }));
  const asks = [...store.asks].sort((a, b) => b.at - a.at);
  $('#w-games').replaceChildren(...asks.map(r => {
    const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('a');
    a.href = '#ask-answer/' + r.id; a.className = 'game'; a.innerHTML = '<b></b><span></span><span></span>';
    a.children[0].textContent = `${dayText(r.date)} ${weekText(r.date)}`; put(a.children[1], r.q ? `${stageText(r)}：${r.q}` : stageText(r)); a.children[2].textContent = THEN[r.answer.verdict];
    b.href = '#w-done/' + r.id; b.className = 'res ' + ({ yes: 'win', no: 'lose', unknown: 'wait' }[r.result] ?? 'none'); b.textContent = r.result ? HIT[r.result] : '点一下';
    li.append(a, b); return li;
  }));
  if (!asks.length) $('#w-games').replaceChildren(make('li', 'empty', '还没有记录。问一件事，就记在这里。'));
}
$$('[data-fit]').forEach(e => put(e, e.textContent));
show();
