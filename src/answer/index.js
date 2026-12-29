// 把排好的盘说成人话：能不能去、为什么、几点好、会怎样、坐哪里、穿什么、非得去怎么办。
// 规则和出处见 docs/怎么下结论.md。同样的输入永远得到同样的话。
import { judge, xing } from './panduan.js';
import { fmtTime, toQuarter } from './time.js';
import * as H from './hua.js';

const RANK = { bad: 0, mixed: 1, good: 2 }, SHORT = 20, BRIEF = 30;
const len = p => p.endMin - p.startMin;
const longest = ps => ps.reduce((a, b) => len(b) > len(a) ? b : a);

/** 由输入决定用哪种说法 */
function chooser(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return (list, key) => {
    let k = h;
    for (const c of String(key)) k = Math.imul(k ^ c.codePointAt(0), 16777619);
    k ^= k >>> 15; k = Math.imul(k, 2246822519); k ^= k >>> 13;
    return list[(k >>> 0) % list.length];
  };
}

/** 不到 20 分钟的小段并进旁边更长的那段，结论不同按较差的算 */
function mergeShort(ps) {
  ps = ps.map(p => ({ ...p }));
  while (ps.length > 1) {
    const i = ps.reduce((m, p, k) => len(p) < len(ps[m]) ? k : m, 0);
    if (len(ps[i]) >= SHORT) break;
    const l = ps[i - 1], r = ps[i + 1], j = !r || (l && len(l) >= len(r)) ? i - 1 : i + 1;
    const [a, b] = [ps[i], ps[j]], j2 = RANK[a.j.level] < RANK[b.j.level] ? a.j : b.j;
    ps.splice(Math.min(i, j), 2, { startMin: Math.min(a.startMin, b.startMin), endMin: Math.max(a.endMin, b.endMin), j: j2 });
  }
  return ps;
}
const groupBy = (ps, same) => ps.reduce((out, p) => {
  const last = out.at(-1);
  last && same(last.at(-1), p) ? last.push(p) : out.push([p]);
  return out;
}, []);

/** 凑到一刻钟以后，结论相同的连成一段；不到半小时的段并进旁边更长的那段，两头也一样，结论不同按较差的算 */
function mergeBrief(ps) {
  const cut = list => groupBy(list, (a, b) => a.j.level === b.j.level);
  const span = g => g.at(-1).endMin - g[0].startMin;
  let gs = cut(ps);
  while (gs.length > 1) {
    const i = gs.reduce((m, g, k) => span(g) < span(gs[m]) ? k : m, 0);
    if (span(gs[i]) >= BRIEF) break;
    const l = gs[i - 1], r = gs[i + 1], at = !r || (l && span(l) >= span(r)) ? i - 1 : i;
    const [a, b] = [gs[at], gs[at + 1]];
    if (RANK[a[0].j.level] < RANK[b[0].j.level]) { a.at(-1).endMin = b.at(-1).endMin; gs.splice(at + 1, 1); }
    else { b[0].startMin = a[0].startMin; gs.splice(at, 1); }
    gs = cut(gs.flat());
  }
  return gs.flat();
}

/** 各段合成一句：按时间长短算占比 */
export function decide(slots) {
  const all = slots.reduce((s, x) => s + len(x), 0);
  const share = lv => slots.filter(x => x.level === lv).reduce((s, x) => s + len(x), 0) / all;
  const g = share('good'), b = share('bad');
  if (g >= 0.4 && g >= b) return 'go';
  if (b >= 0.5 && g < 0.25) return 'no';
  return 'half';
}
function shapeOf(slots) {
  if (slots.length === 1) return { shape: 'flat', best: slots[0] };
  const lv = slots.map(s => RANK[s.level]), top = Math.max(...lv), first = lv[0] === top, last = lv.at(-1) === top;
  const best = longest(slots.filter((_, i) => lv[i] === top));
  if (first && last) {
    const low = Math.min(...lv);
    return { shape: 'ends', best, worst: longest(slots.filter((_, i) => lv[i] === low)) };
  }
  if (lv.filter(x => x === top).length > 1) return { shape: 'split', best };
  if (last) return { shape: 'late', best: slots.at(-1) };
  return first ? { shape: 'early', best: slots[0] } : { shape: 'mid', best };
}

const SPLIT = { 辰巳: '东南', 戌亥: '西北', 寅卯: '东', 申酉: '西', 午未: '南', 子丑: '北' };
const FACE = { 东: '西', 西: '东', 南: '北', 北: '南', 东南: '西北', 西北: '东南', 东北: '西南', 西南: '东北' };
const place = d => d + (d.length > 1 ? '角' : '边');
const dirOf = gu => gu?.length === 2 ? SPLIT[gu.join('')] ?? SPLIT[gu[1] + gu[0]] : undefined;

function seatOf(pan, say, clock) {
  let gs = pan.map(s => ({ startMin: s.startMin, endMin: s.endMin, dir: dirOf(s.gu) }));
  if (gs.some(s => !s.dir)) return null;
  const join = () => { gs = groupBy(gs, (a, b) => a.dir === b.dir).map(g => ({ ...g[0], endMin: g.at(-1).endMin })); };
  join();
  if (gs.length > 1) { gs = gs.filter(g => len(g) >= SHORT); if (!gs.length) gs = [{ dir: dirOf(pan[0].gu), startMin: pan[0].startMin }]; join(); }
  const [a, b] = gs, seat = { sit: a.dir, face: FACE[a.dir] };
  // 牌桌多半正着摆，四个人坐四条边，没有「角」可坐，就说旁边那两条边都行
  const tilt = [a, b].filter(s => s?.dir.length > 1), first = !b ? '' : tilt[0] === a ? '先' : '换过去';
  if (tilt.length) seat.square = `桌子正着摆的话，${tilt.map((s, i) => `${i ? '再' : first}坐${s.dir[0]}边或${s.dir[1]}边`).join('，')}都行。`;
  if (!b) return { ...seat, note: say(['整场不用换。', '坐下就不用挪。', '从头坐到尾。'], 'seat') };
  const at = toQuarter(b.startMin);
  return { ...seat, note: `${clock(at)}以后换到${place(b.dir)}，脸朝${FACE[b.dir]}。`, then: [{ startMin: at, sit: b.dir, face: FACE[b.dir] }] };
}

const COLOR = [['白', '金'], ['黑', '深蓝'], ['绿'], ['红'], ['黄', '棕']];      // 克木、火、土、金、水的颜色

/** 这一段牌桌上会怎样：能拿到的几条，前面的先用 */
function signs({ j }) {
  const [a, b, c] = j.seg.sanChuan, isCai = x => x.liuQin === '妻财', real = x => isCai(x) && !x.kong, out = [];
  const day = j.seg.riGanZhi[0], keDay = x => x.liuQin === '官鬼', D = '六壬大全', Y = '六壬银河櫂';
  const early = real(a), late = real(c), mid = real(b);
  if (j.other?.book === D) out.push(['help', D, j.other.quote]);
  if (early && keDay(b) && keDay(c)) out.push(['quick', Y, '日克初而中末克日，则宜速取，缓则亡失。', 1]);
  else if (keDay(a) && isCai(b) && isCai(c) && !(b.kong && c.kong)) out.push(['ease', Y, '初克日而日克中末，先难后易。', 1]);
  else if (early && (mid || late)) out.push(['both', Y, '发用见财神则多，中末见财则少。', 1]);
  else if (early) out.push(['early', Y, '财临发用则易，为末传则难。', 1]);
  else if (late) out.push(['late', Y, '财临发用则易，为末传则难。', 1]);
  else if (mid) out.push(['mid', Y, '发用见财神则多，中末见财则少。', 1]);
  else if ([a, b, c].some(isCai)) out.push(['empty', Y, '神将生吉如上例而落空亡……皆主无财。']);
  else out.push(['none', Y, '类神见则多，伏则少。']);
  if ([a, b, c].filter(x => x.liuQin === '兄弟' && !x.kong).length >= 2) out.push(['row', '六壬指南', '传见兄弟口舌生']);
  if (j.seg.ju === 7) out.push(['swing', D, '返吟课者……事多反复']);
  if (j.seg.ju === 1) out.push(['still', D, '伏吟课者，天地相同，诸神各伏其位。']);
  return out.map(([key, book, quote, timing]) => ({ key, book, quote, timing: !!timing, day }));
}
const TIMED = /开头|后头|后面|晚|早|先|慢|拖|最后|快|卡/;
const VISIBLE = /满桌|跟前|冲着|往你这边|朝你|到处|看得清|很大/;
const HIDDEN = /落空|没有赢面|看不到|看不见|看不出|抓不着|找不|没有赢的路子|一点赢面/;
const CONTENT = { c: '晚|慢', x: '丢|漏|输|花|吐|留不住|往外', h: '麻烦|惹|险|祸|出事|怕|慌|提心', g: '有人|熟人|女|帮|让|送钱', k: '快|早|赶|拖', w: '少|薄|小|一点', z: '争|吵|口舌|抢|话', r: '来回|来来|翻', t: '贪|多|该|收', s: '守|硬|不打|不去|别|顺着', f: '远|出门|走动|手脚|外来', j: '小|一点' };

/** 这一段的口气：good、mixed，或者不得里的 none 压根赢不到、lose 赢了也留不住、risk 拿了惹事。why、happen、sub 都按它挑句子 */
const toneOf = j => j.level === 'bad' ? j.kind : j.level;

/** 一段里挑一两件说。同一段包着几个时辰的，讲先后的话只有落在头上或尾上才算数；跟「为什么」口气不一样的不说 */
function happenOf(block, key, say, seed, max) {
  const shown = key.j.sayText, tone = toneOf(key.j), out = [], lone = block.length === 1;
  for (const p of [key, ...block.filter(x => x !== key)]) {
    const { j } = p, first = p === block[0], last = p === block.at(-1);
    if (toneOf(j) !== tone) continue;
    for (const s of signs(p)) {
      if (!H.HAPPEN[s.key][tone]) continue;
      if (s.timing) {
        if (!lone && !(first && /early|quick/.test(s.key)) && !(last && s.key === 'late') && s.key !== 'both') continue;
        if (TIMED.test(shown) || HIDDEN.test(shown) || (/[cxksr]/.test(key.j.tags + j.tags) && s.key !== 'quick' && tone !== 'lose')) continue;
        if (s.key === 'both' && /来来|来回/.test(shown)) continue;
      }
      if (s.key === 'none' && (VISIBLE.test(shown) || (tone === 'good' && /大|送|顺|旺/.test(shown)))) continue;
      if (s.key === 'empty' && (HIDDEN.test(shown) || VISIBLE.test(shown))) continue;
      if (s.key === 'row' && /争|吵|口舌|抢|闲话/.test(shown)) continue;
      if (s.key === 'swing' && /来回|来来|翻/.test(shown)) continue;
      if (out.length && (s.timing || out.some(o => o.src.key === s.key))) continue;
      out.push({ text: say(H.HAPPEN[s.key][tone], seed + s.key), src: s });
      if (out.length === max) return out;
    }
    if (out.length) return out;
  }
  for (const t of key.j.tags) if (H.BY_TAG[tone]?.[t] && !new RegExp(CONTENT[t]).test(shown)) return [{ text: say(H.BY_TAG[tone][t], seed), src: { book: '六壬直指御定', quote: key.j.quote } }];      // 这几句就是照求财条自己带的意思说的
  return [{ text: say(H.PLAIN[tone], seed), plain: true }];
}

export function majiangAnswer(pan, input = {}) {
  if (!Array.isArray(pan) || !pan.length) throw new RangeError('没有排好的盘');
  const from = pan[0].startMin, to = pan.at(-1).endMin;
  const say = chooser([input.date, from, to, ...pan.map(s => s.riGanZhi + s.ju + s.zhouYe)].join('|'));
  // 跨度到了 12 小时，光说几点会分不清，补上早晚
  const part = h => h === 0 ? '半夜' : h < 5 ? '凌晨' : h < 12 ? '早上' : h === 12 ? '中午' : h < 18 ? '下午' : '晚上';
  const clock = m => (to - from >= 720 ? part(Math.floor(toQuarter(m) / 60) % 24) : '') + fmtTime(m);

  // 一、每段下判断，并掉零碎，凑到一刻钟
  let ps = mergeShort(pan.map(s => ({ startMin: s.startMin, endMin: s.endMin, j: judge(s, input) })));
  ps = groupBy(ps, (a, b) => a.j.where === b.j.where && a.j.level === b.j.level && a.j.say === b.j.say)
    .map(g => ({ startMin: g[0].startMin, endMin: g.at(-1).endMin, j: g[0].j }));
  ps.forEach((p, i) => { if (i) p.startMin = ps[i - 1].endMin = toQuarter(p.startMin); });
  ps = mergeBrief(ps);
  ps.forEach((p, i) => { p.j = { ...p.j, sayText: say(p.j.other ? H.TORN[p.j.was] : p.j.say, `s${i}`) }; });
  // 二、合成一句
  const blocks = groupBy(ps, (a, b) => a.j.level === b.j.level);
  const slots = blocks.map(g => ({ startMin: g[0].startMin, endMin: g.at(-1).endMin, level: g[0].j.level }));
  // 页面上只报 slots 的起止点。一段里包着几个时辰的，挑最要紧的一条说：先要书里说得准的，再看谁占的时间长
  const name = i => slots.length === 1 ? '' : i === 0 ? `${clock(slots[0].endMin)}以前`
    : i === slots.length - 1 ? `${clock(slots[i].startMin)}以后` : `${clock(slots[i].startMin)}到${clock(slots[i].endMin)}`;
  const keys = blocks.map(g => { const sure = g.filter(p => !p.j.unsure); return longest(sure.length ? sure : g); });
  const goods = slots.filter(s => s.level === 'good').length;
  for (const s of slots) s.label = s.level === 'bad' ? '别打' : s.level === 'mixed' ? '有赢有输' : goods === 1 && slots.length > 1 ? '最好' : '能打';
  const verdict = decide(slots), { shape, best, worst } = shapeOf(slots);
  const fill = t => t.replace('{a}', clock(best.startMin)).replace('{b}', clock(best.endMin))
    .replace('{c}', () => clock(worst.startMin)).replace('{d}', () => clock(worst.endMin));
  // 其余时段是什么：全是别打、全是有赢有输，还是两样都有。好的那段不到一小时，单说它短
  const top = best.level, others = new Set(slots.filter(s => s.level !== top).map(s => s.level));
  const rest = others.size > 1 ? 'both' : [...others][0], single = !['flat', 'ends', 'split'].includes(shape);
  const form = verdict !== 'no' && top === 'good' && single && len(best) < 60 ? 'short' : shape;
  const of = (t, k) => Array.isArray(t) ? t : t[k], side = form === 'ends' ? worst.level : rest;
  // 有一头不到一小时的，不说「两头好些」
  const heads = Math.min(len(slots[0]), len(slots.at(-1))) >= 60, fair = ts => ts.length > 1 && !heads ? ts.filter(t => !t.startsWith('两头')) : ts;
  const tail = verdict === 'no' ? H.TAIL.no[form === 'flat' ? 'flat' : top] : fair(of(H.TAIL[verdict][form], side));
  const subs = form === 'flat' ? H.SUB.flat[verdict === 'no' ? toneOf(keys[0].j) : verdict]
    : verdict === 'no' ? H.SUB[top === 'good' ? 'noGood' : 'noMixed'][form === 'split' && len(best) < 60 ? 'bits' : form] : side === 'both' ? null : of(H.SUB[top][form], side);
  const headline = `${H.VERDICT[verdict]}，${say(tail, 'tail')}`, x = slots.findIndex(s => s.level === 'bad');
  const fits = t => t.length <= 28 && t, mix = H.SUB[top]?.[form];
  const sub = subs ? fill(say(subs, 'sub')) : (slots.filter(s => s.level === 'bad').length === 1 && fits(fill(say(mix.one, 'sub')).replace('{x}', name(x)))) || fill(say(mix.many, 'sub'));

  // 三、为什么：最好的一段和最差的一段各说一句，只有一种结论就说一句
  let show = [0];
  if (slots.length > 1) {
    const low = Math.min(...slots.map(s => RANK[s.level]));
    show = [best, worst ?? longest(slots.filter(s => RANK[s.level] === low))].map(s => slots.indexOf(s)).sort((a, b) => a - b);
  }
  const at = (i, text) => `${name(i) && `${name(i)}，`}${text}。`;
  const why = show.map(i => at(i, keys[i].j.sayText)).join('');

  // 四、会是什么情况：每段一句，全场最多两句；整场一个样的，可以说两件
  const seen = new Set(), told = [];
  for (const i of slots.map((_, i) => i).sort((a, b) => len(slots[b]) - len(slots[a]) || a - b)) {
    for (const h of happenOf(blocks[i], keys[i], say, `h${i}`, slots.length === 1 ? 2 : 1)) {
      const k = h.src?.key ?? h.text;                     // 同一件事不说两遍
      if (told.length < 2 && !seen.has(k)) { seen.add(k); told.push({ i, ...h }); }
    }
  }
  if (told.length === 2 && told.some(t => t.plain)) told.splice(told.findIndex(t => t.plain), 1);
  told.sort((a, b) => a.i - b.i);
  const happen = told.map(({ i, text }) => at(i, text));

  // 五、坐、穿、非得去怎么办
  const seat = seatOf(pan, say, clock);
  const dayZhi = longest(ps).j.seg.riGanZhi[1];
  const wear = { colors: COLOR[xing(dayZhi)], note: '图个彩头，古书没说打牌该穿什么。' };
  const sitText = !seat ? '' : seat.then ? '座位照上面说的坐。' : `坐${place(seat.sit)}。`, still = sitText.replace(/^坐/, '照样坐');
  // 只打其中一段的，直接说那一段坐哪
  const sitAt = s => !seat?.then ? sitText : seat.then[0].startMin <= s.startMin ? `坐${place(seat.then[0].sit)}。` : seat.then[0].startMin >= s.endMin ? `坐${place(seat.sit)}。` : sitText;
  const limit = say(H.LIMIT, 'limit');
  // 不该打的时候：能歇就歇，走不开才说怎么少输。有赢有输的时候：小点打
  const better = i => slots.some((s, k) => k > i && s.level === 'good');
  const easy = i => { if (better(i)) return say(H.WAIT, 'adv'); const t = [...keys[i].j.tags].find(x => H.ADVICE[x]); return say(t ? H.ADVICE[t] : H.SLOW, 'adv'); };
  // 其余时段直接报钟点，超过三段就不一一报了
  const names = lv => slots.flatMap((s, i) => s.level === lv ? [name(i)] : []), few = lvs => lvs.flatMap(names).length <= 3;
  const both = few(['bad', 'mixed']) ? `${names('bad').join('、')}歇着，${names('mixed').join('、')}小点打。` : H.BOTH;
  const rough = (when, i, kind = rest) => kind === 'mixed' ? `${when}${easy(i)}。` : kind === 'both' ? both : `${when}能歇就歇。${H.STUCK}`;
  let fallback;
  if (form === 'flat') {
    fallback = verdict === 'no' ? { title: '要是非去不可怎么办', text: `${sitText}${H.STUCK}${limit}` }
      : { title: '要是手气不顺怎么办', text: `先停一两把，起来走走再坐。${limit}` };
  } else if (verdict === 'no') {
    const only = form === 'ends' ? `${name(0)}，或者${name(slots.length - 1)}` : form === 'late' || form === 'early' ? name(slots.indexOf(best)) : `${clock(best.startMin)}到${clock(best.endMin)}`;
    fallback = { title: '要是非去不可怎么办', text: len(best) < 60 ? `${sitText}${H.STUCK}${limit}` : `只打${only}。${form === 'ends' ? sitText : sitAt(best)}${limit}` };
  } else if (form === 'late') fallback = { title: '要是非得早去怎么办', text: `${still}${rough(`${clock(best.startMin)}以前`, 0)}` };
  else if (form === 'early') fallback = { title: '要是散不了场怎么办', text: `${seat?.then ? sitText : seat ? '座位不用换。' : ''}${rough(`${clock(best.endMin)}以后`, slots.length - 1)}` };
  else fallback = { title: '要是一去就得坐到底怎么办', text: `${still}${form === 'ends' ? rough(`${clock(worst.startMin)}到${clock(worst.endMin)}`, slots.indexOf(worst), worst.level) : form === 'split' ? { bad: `${few(['bad']) ? names('bad').join('、') : '「别打」的时候'}能歇就歇。${H.STUCK}`, mixed: `${few(['mixed']) ? names('mixed').join('、') : '「有赢有输」的时候'}小点打。`, both }[rest] : rest === 'mixed' ? '别的时候小点打，玩玩就好。' : rough('别的时候')}${limit}` };

  // 六、出处
  const sources = [], cite = (book, quote, forWhat) => { if (!sources.some(s => s.quote === quote && s.forWhat === forWhat)) sources.push({ book, quote, forWhat }); };
  blocks.forEach((g, i) => g.forEach(p => {
    const what = name(i) || '这一场', { j } = p;
    if (j.none) cite('没有出处', '', `${what}：《六壬直指御定》${j.where}没有求财这一条，按「有赢有输」算，是我们归纳的`);
    else cite('六壬直指御定', j.quote, `${what}能不能赢（${j.where}${j.from ? `，这一局没有求财条，借用同一局里的「${j.from}」` : ''}${j.cunyi ? '，原书三传跟现在的算法对不上，按「有赢有输」算' : ''}）`);
    if (j.other) cite(j.other.book, j.other.quote, `${what}：跟上一条明显相反，所以降为「有赢有输」`);
  }));
  for (const t of told) {
    const what = `${name(t.i) || '这一场'}会是什么情况`;
    if (t.src) cite(t.src.book, t.src.quote, `${what}，换成牌桌上的话是类推`); else cite('没有出处', '', `${what}：这句书里没有，是我们归纳的`);
  }
  if (seat) cite('奇门遁甲秘笈大全', '谓樗蒲博奕以正时六甲旬孤上坐者胜，虚上坐者负。', '坐哪里');
  if (seat?.square) cite('没有出处', '', '桌子正着摆时坐旁边两条边都行，是我们自己归纳的，书里只说了方向');
  cite('六壬大全', '五方之色，以克彼者为胜。', '穿什么。原话讲两军旗帜，用在牌桌上是类推，只图个彩头');
  cite('没有出处', '', '几段时间合成一句、先收手、先定个数，是我们自己归纳的，古书没有现成规则');

  return { verdict, headline, sub, why, slots, happen, seat, wear, fallback, sources };
}
