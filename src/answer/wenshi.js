// 问件事：求财、感情、工作。先查《六壬直指御定》里对应的那一条，再按问的是哪种情况说成人话。
// 规则和出处见 docs/问事怎么下结论.md。程序不读用户写的字，只看选的类、情况和时间。同样的输入永远得到同样的话。
import DATA from './wenshi-data.js';
import * as H from './wenshi-hua.js';
import { ke, xing, yueZhi } from './panduan.js';
import { byLeiShen, Q } from './leishen.js';

const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const V = { good: 'go', mixed: 'half', bad: 'no' };
export const STAGES = { cai: ['debt', 'biz', 'other'], qing: ['pre', 'dating', 'marry', 'split'], gong: ['find', 'up', 'keep'] };
const ASK = { debt: '能不能要回来', biz: '生意、合伙顺不顺', other: '这笔进账有没有', pre: '能不能在一起', dating: '两个人能不能成', marry: '能不能往下办', split: '闹矛盾、分开以后怎么办', find: '找新工作顺不顺', up: '能不能往上走', keep: '现在的位子稳不稳' };
const Z = '六壬直指御定', DQ = '六壬大全', YHZ = '六壬银河櫂';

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

/** 这一刻的年支、月支、月的干支。年和月都按节气算，约数 */
function when(date) {
  const yue = yueZhi(date);
  if (!yue) return {};
  const [y, m, d] = date.split('-').map(Number), year = m < 2 || (m === 2 && d < 4) ? y - 1 : y;
  const n = (ZHI.indexOf(yue) + 10) % 12;                                       // 寅月是正月
  return { yue, sui: ZHI[(year - 4) % 12], yueGZ: GAN[((year - 4) % 10 * 2 + 2 + n) % 10] + yue };
}

// 问的是哪种情况，对应原文里分的哪几种
const CAI = { debt: ['旧账', '外'], biz: ['合伙', '借本', '外'], other: ['外'] };
const SHEN = { find: '求职', up: '在职', keep: '在职' }, DONG = { find: '求进', up: '求进', keep: '留下' };
function pickCase(d, pan, input) {
  const t = when(input.date), { stage } = input;
  const fits = c => Object.entries(c).every(([k, v]) => ({
    zhouYe: () => pan.zhouYe === v, yue: () => !!t.yue && v.includes(t.yue), sui: () => !!t.sui && v.includes(t.sui), yueGZ: () => t.yueGZ === v, shi: () => v.includes(pan.shiZhi),
    dui: () => (input.sex === 'm' ? '女' : input.sex === 'f' ? '男' : '') === v,
    cai: () => (CAI[stage] ?? []).includes(v), hang: () => stage === 'biz' && v === '经商',
    shen: () => SHEN[stage] === v, dong: () => DONG[stage] === v, jian: () => (input.ref === true ? '有人推荐' : input.ref === false ? '自己找' : '') === v,
  }[k]?.() ?? false));
  return d.cases.find(c => fits(c.if));
}

// 书里没单讲、只能借来参考的，先说一句
const JIE = {
  find: '古书没讲找工作，下面是拿「能不能得个职位」来参考。',
  up: '古书没单讲升职，下面是拿「能不能得个职位」来参考。',
  keep: '古书没单讲保住工作，下面是拿「工作顺不顺」来参考。',
  split: '古书没讲闹矛盾、分开，下面是拿「两个人能不能成」来参考。',
};

/** 查《直指》：这一刻对应哪条原文、说的是好是坏。none 表示没有对得上的话，改用第二套看法 */
function look(kind, pan, input) {
  const { duan, ju, cunyi } = DATA[kind], where = `${pan.riGanZhi}日第${pan.ju}局`, ids = ju[pan.riGanZhi]?.[pan.ju - 1], { stage } = input;
  if (!ids) throw new RangeError(`断语里查不到：${where}`);
  if (!ids.length) return { none: '缺', where };
  if (cunyi[pan.riGanZhi + pan.ju]) return { none: '存疑', where };
  // 每条原文写明了用得上的情况（yong）。一局有两条的，先用正讲这件事的，再用借来参考的
  const all = ids.map(i => duan[i]), can = all.filter(d => d.yong.includes(stage)), d = can.find(x => !x.jie?.includes(stage)) ?? can[0];
  if (!d) return { none: all.every(x => x.qi) ? '旧' : '不对题', where, d: all.find(x => !x.qi) };
  const hit = d.cases ? pickCase(d, pan, input) : d;
  if (!hit) return { none: '男女', where, d };
  if (hit.say === '=弃') return { none: '旧', where };
  if (hit.unsure || hit.say === '=准') return { none: '没说到', where, d };
  return { level: hit.level, say: hit.at?.[stage] ?? hit.say, notice: stage === 'split' || d.jie?.includes(stage) ? JIE[stage] : null, where, d };
}

const SJS = '六壬神将释';
const JIANG = {
  贵人: [SJS, '凡占得贵人，吉。'], 六合: [SJS, '六合乃和合之神，柔顺能通委曲，和合人事。'], 青龙: [SJS, '青龙，主文字、财帛……升迁……婚姻、喜庆。'], 太常: [SJS, '太常，主……信息、交关、酒食、宴乐。'], 朱雀: [SJS, '朱雀，羽虫之长，文书信息、口舌、刑戮之神。'],
  勾陈: [SJS, '占望信息、财帛，出行俱主留滞。'], 天空: [SJS, '其戾，主奴婢口舌、脱空不实、虚伪巧诈。'], 玄武: [SJS, '其为事多浮泛难成。'], 太阴: [SJS, '谋事迟滞未成，远信未至。'], 天后: [SJS, '但入课传者，则主迟慢。'],
};
/** 盘面上看得到、跟这回好坏说得到一块的几样 */
function signs(kind, pan, input, v) {
  const soft = v === 'no' && ['marry', 'split'].includes(input.stage) ? input.stage : null;      // 准备结婚的、分开了的，坏话说得轻
  const C = pan.sanChuan, gan = pan.riGanZhi[0], out = [];
  const add = (cell, book, quote, re) => { cell = cell?.[kind] ?? cell; const list = (soft && (cell?.[soft] ?? cell?.soft)) ?? cell?.[v]; if (list) out.push({ list, book, quote, re, key: out.length + quote.slice(0, 4) }); };
  if (kind === 'qing') {
    const hou = [...(pan.siKe ?? []).map(k => [k.shang, k.tianJiang]), ...C.map(c => [c.zhi, c.tianJiang])].find(([, j]) => j === '天后')?.[0];
    const both = /主动|点头|有意|对方|合得来|说得到|一头|顶着/;
    if (hou && ke(gan, hou)) add(H.SIGN.chase[{ m: 'me', f: 'you' }[input.sex] ?? 'nan'], DQ, '日干克天后，男贪女，而女不肯。', both);
    else if (hou && ke(hou, gan)) add(H.SIGN.chase[{ f: 'me', m: 'you' }[input.sex] ?? 'nv'], DQ, '天后克日干，女贪，男不肯。', both);
    else if (hou && xing(hou) !== xing(gan)) add(H.SIGN.mate, DQ, '占婚，宜后与日相生，及三六合者成。', both);
    if (C.some(c => c.tianJiang === '六合' && !c.kong)) add(H.SIGN.match, '六壬心镜', '传中六合青龙在，阴阳有气好婚姻。', /中间人|有人|撮合|传话|旁人/);
  }
  if (kind === 'cai') {
    const cai = C.map(c => c.liuQin === '妻财'), real = C.map((c, i) => cai[i] && !c.kong), timed = /开头|后头|后面|慢|晚|早|快|拖|先|等/;
    if (real[0] && (real[1] || real[2])) add(H.SIGN.both, YHZ, '发用见财神则多，中末见财则少。', /有进|进的|来来/);
    else if (real[0]) add(H.SIGN.early, YHZ, '财临发用则易，为末传则难。', timed);
    else if (real[2]) add(H.SIGN.late, YHZ, '财临发用则易，为末传则难。', timed);
    else if (cai.some(Boolean) && !real.some(Boolean)) add(H.SIGN.empty, YHZ, '神将生吉如上例而落空亡……皆主无财。', /看着|像是|空的|落不到|进来|到手|留不住/);        // 说了钱进来过，就不再说没进来
    else if (!cai.some(Boolean)) add(H.SIGN.none, YHZ, '类神见则多，伏则少。', /到处|旺|进账|进来|进的|进得|到手|留不住|有钱|花|痛快|不多|少/);
  }
  if (kind === 'gong' && C.some(c => c.liuQin === '官鬼' && !c.kong)) add(H.SIGN[input.stage === 'keep' ? 'seatKeep' : 'seat'], '六壬指南', '传见官鬼有两途，病讼畏兮官位显。', /位子|争/);
  const go = (a, b) => (xing(a) + 1) % 5 === xing(b), [z1, z2, z3] = C.map(c => c.zhi);
  if ((go(z1, z2) && go(z2, z3)) || (go(z3, z2) && go(z2, z1))) add(H.SIGN.chain, DQ, '三传相生，干支有情，官逢荐擢，士获科名，婚姻合和，财利生成。', /一步接一步|越/);
  if ((ke(z1, z2) && ke(z2, z3)) || (ke(z3, z2) && ke(z2, z1))) add(H.SIGN.clash, DQ, '三传互克众人欺。', /卡/);
  if (pan.ju === 7) add(H.SIGN.swing, DQ, '返吟课者……事多反复', /反复|反反|来回|会变|变/);
  if (pan.ju === 1) add(H.SIGN.still, DQ, '伏吟课者，天地相同，诸神各伏其位。', /慢|急不来|快|动/);
  if (C.filter(c => c.liuQin === '兄弟' && !c.kong).length >= 2) add(H.SIGN.row[kind], '六壬指南', '传见兄弟口舌生', /口角|争|吵|误会|分/);
  if (C.filter(c => c.kong).length >= 2) add(H.SIGN.hollow, DQ, '若逢空、落空，有声无形。', /落不到|空|虚|落实|听着|好听/);
  const [text, re] = [x => JIANG[x], { 贵人: /帮|推/, 六合: /中间人|有人|撮合|说好/, 青龙: /消息/, 太常: /饭/, 朱雀: /话|口角|消息|误会/, 勾陈: /慢|拖|急不来|等|快|早/, 天空: /落不到|空|虚|落实/, 玄武: /落不到|难成|定不下/, 太阴: /慢|等|急不来|拖|迟|快|早/, 天后: /慢|急不来|等|快|早/ }];
  for (const { tianJiang: j, kong } of C) if (!kong && H.SIGN.jiang[j]?.[v]) add(H.SIGN.jiang[j], ...text(j), re[j]);
  return out;
}

export function wenshiAnswer(pan, input) {
  const { kind, stage } = input ?? {};
  if (!STAGES[kind]?.includes(stage)) throw new RangeError(`没有这一种：${kind} ${stage}`);
  if (!pan?.riGanZhi) throw new RangeError('没有排好的盘');
  const say = chooser([kind, stage, input.sex ?? '', input.ref ?? '', input.date, pan.riGanZhi, pan.ju, pan.zhouYe].join('|'));
  const zz = look(kind, pan, input), two = byLeiShen(pan, input), second = !!zz.none, r = second ? { ...zz, level: two.level, notice: ['find', 'split'].includes(stage) ? JIE[stage] : null } : zz, v = V[r.level];
  const end = t => t + '。';

  // 第二套：每一处的短话。选了有没有人推荐的，话要对得上；「时候正好」这种谁都能说的，排在最后
  const self = stage === 'up' && H.SELF_REF[input.ref] || H.SELF[stage];
  const word = x => x.key === 'self' ? self[x.v > 0 ? 0 : 1] : (H.LOOK[stage] ?? H.LOOK[kind])[x.key][x.v > 0 ? 0 : 1];
  const vague = x => x.key === 'wang' && kind !== 'cai' && stage !== 'keep', solid = l => [...l.filter(x => !vague(x)), ...l.filter(vague)];
  const up = solid(two.signs.filter(x => x.v > 0)), down = solid(two.signs.filter(x => x.v < 0)), side = v === 'go' ? up : down;
  const close = v === 'no' ? { marry: '日子先别急着定', split: '眼下谈和好，时候不对' }[stage] : null, most = close ? 1 : 2;
  const seen = signs(kind, pan, input, v), used = [];

  // 为什么，先定下来，第二行好避开同一句。原文只有几个字、说出来等于重复标题的，换成这个盘里看到的那一处
  const bare = !second && H.BARE[kind].includes(r.say);
  const plain = () => { const t = say(r.say[0] === '=' ? H.POOL_AT[stage]?.[r.say.slice(1)] ?? H.POOL[kind][r.say.slice(1)] : [r.say], 'why'); return stage === 'split' ? t.replace('有希望成', '有希望说开').replace('能成', '能说开') : input.ref === false ? t.replace(/^有人(?=推荐|肯帮|催|暗)/, '会有人').replace('推荐你的人', '来帮忙的人') : t; };
  const whyText = (() => {
    if (!second && !bare) return plain();
    const a = up[0], b = down[0], ok = x => x && !vague(x);
    if (v === 'half') {
      if (a && b) { used.push(a, b); return `${word(a)}，可${word(b)}`; }
      if (!ok(a ?? b)) return plain();
      used.push(a ?? b); return a ? `${word(a)}，可还差一点` : `${word(b)}，可也不算坏`;
    }
    if (side.length && (second || ok(side[0]))) { used.push(...side.slice(0, close ? 1 : 2)); return [...used.map(word), ...(close ? [close] : [])].join('，'); }
    if (seen.length) { used.push(seen[0]); return [say(seen[0].list, seen[0].key), ...(close ? [close] : [])].join('，'); }
    // 这一边看不出具体的，就把另一边看到的说出来，结论照《直指》
    if (v === 'go' && ok(b)) { used.push(b); return `${word(b)}，可大体是顺的`; }
    if (v === 'no' && ok(a)) { used.push(a); return `${word(a)}，可${close ?? '眼下还不顺'}`; }
    return plain();
  })(), why = end(whyText);

  // 一、行不行
  const got = v === 'no' && /先有|到手也|刚进来|开头|能得|做不长|守不住/.test(why);                 // 说了先得到过，就不说得不到
  const fit = l => { const ok = l.filter(t => !['是顺的', '有点晃'].some(w => t.includes(w) && why.includes(w)) && !(got && /提不成|不如意|指望不上|要不到/.test(t))); return ok.length ? ok : l; };
  const headline = `${H.WORD[v]}，${say(H.TAIL[kind][stage][v], 'tail')}`;
  const sub = say(fit(H.SUB[kind][stage][v]), 'sub');
  const notice = [r.notice, kind === 'cai' && stage === 'other' ? '别照这个去投钱。' : ''].filter(Boolean).join('') || null;

  // 三、会是什么情况：先说这种情况自己该看的那一处，再看盘面，最多两条
  const told = [], own = two.signs.find(x => x.key === 'self');
  const tell = (text, src) => { if (told.length < most && !told.some(t => t.text === text)) told.push({ text, src }); };
  if (r.d?.hou && !second) tell(r.d.hou, { book: Z, quote: r.d.cite ?? r.d.quote });
  // 自己该看的那一处要是跟结论相反，得先说出来，不能只藏在出处里
  if (own && !used.includes(own) && (second || bare || !H.SELF_SAID[stage].test(whyText + told.map(t => t.text).join()))) {
    const good = own.v > 0;
    if (v === 'go') tell(self[good ? 0 : 2], own); else if (v === 'no') { if (good || !second && !bare) tell(self[good ? 3 : 1], own); } else if (!second) tell(self[good ? 0 : 2], own);
  }
  if (second && v !== 'half' && !close && side[2] && !vague(side[2]) && !told.length) tell(word(side[2]), side[2]);
  for (const s of seen) {
    const shown = [whyText, sub, ...told.map(t => t.text)].join();               // 说过的意思不再说
    if (!used.includes(s) && !s.re?.test(shown) && !told.some(t => s.list.includes(t.text))) tell(say(s.list, s.key), s);
  }
  if (!told.length && !close) { const x = side.find(x => !used.includes(x) && !vague(x)); if (x && v !== 'half') tell(word(x), x); }
  if (!told.length) { const x = (v === 'go' ? down : v === 'no' ? up : [...up, ...down]).find(x => x !== own && !used.includes(x) && !vague(x)); if (x) tell(H.OTHER_SIDE[v] + word(x), x); }
  if (!told.length) tell(say(H.PLAIN[stage]?.any ?? H.PLAIN[stage]?.[v] ?? H.PLAIN[kind][v], 'plain'), null);
  const happen = told.map(t => end(t.text));

  // 四、怎么做：原文带着劝告的先用，再给一件平常的小事
  const push = /^(早|主动)$/.test(r.d?.adv ?? '') && v === 'no';                    // 说了先别动，就不再催人马上去
  const from = !second && r.d.adv && !push ? H.ADV[r.d.adv] : null, told1 = typeof from === 'string' ? from : from?.[stage] ?? from?.[kind] ?? null;
  const small = say(H.DO[kind][stage][v], 'do'), alone = /^(早|缓|慢|主动|守|稳|等|挑)$/.test(r.d?.adv ?? '');
  const advice = { title: H.DO_TITLE[v], text: told1 ? (alone ? told1 : told1 + small) : small };

  // 五、什么时候再看
  const again = say(v === 'no' && H.AGAIN_NO[stage] || H.AGAIN[kind][stage], 'again') + say(H.ONCE, 'once');

  // 六、出处
  const sources = [], cite = (book, quote, forWhat) => { if (!sources.some(s => s.book === book && s.quote === quote && s.forWhat === forWhat)) sources.push({ book, quote, forWhat }); };
  const none = t => cite('没有出处', '', t), what = ASK[stage];
  if (second) {
    // 没用上的原文也摆出来，让人看得见书里到底写了什么；讲老规矩、说人不好听的不摆
    if (r.d) cite(Z, r.d.cite ?? r.d.quote, `${r.where}写的是这句，跟「${what}」对不上，没有拿来用`);
    for (const x of two.signs) cite(x.book, x.quote, `${what}，用的是第二种看法（类神和三传）：${word(x)}${v !== 'half' && (x.v > 0) !== (v === 'go') ? '。这一处跟结论相反，比下来占少数' : ''}`);
    cite(Q.duoShao.book, Q.duoShao.quote, `第二种看法看了${two.signs.length}处，${up.length}处说好，${down.length}处说不好，照这句比多少`);
    none('把每一处换成平常话，是我们归纳的。第二种看法跟《六壬直指御定》对过，说得一样的只比乱猜多一点，当个参考');
    if (r.notice) none(`把这种看法用到「${what}」上，是我们类推的，书里没有直接讲`);
  } else {
    const q = r.d.cite ?? r.d.quote, part = r.d.cite ? '，只取了能用的半句' : '', borrow = r.d.from ? `，这一局没有求财条，借用同一局里的「${r.d.from}」` : '';
    cite(Z, q, `${what}（${r.where}${part}${borrow}）`);
    if (r.notice) none(`把这一条用到「${what}」上，是我们类推的，书里没有直接讲`);
    if (r.d.cases?.some(c => c.if.dui) && input.sex) none('你选的是男是女，我们就看说对方的那半句，这一步是我们归纳的');
  }
  for (const x of used) if (!second) cite(x.book, x.quote, two.signs.includes(x) ? `为什么里说的那一处，用的是第二种看法（类神和三传）：${word(x)}` : '为什么里说的那一处，换成平常话是我们归纳的');
  for (const t of told) if (second && two.signs.includes(t.src)) continue; else if (t.src) cite(t.src.book, t.src.quote, '会是什么情况，换成平常话是我们归纳的'); else none('会是什么情况：这句书里没有，是我们归纳的');
  if (told1) cite(Z, r.d.cite ?? r.d.quote, '怎么做：照原文的意思说的');
  none(told1 ? (alone ? '什么时候再看：书里没有，是我们归纳的' : '怎么做的后一句、什么时候再看：书里没有，是我们归纳的') : '怎么做、什么时候再看：书里没有，是我们归纳的');

  return { verdict: v, headline, sub, notice, why, happen, advice, again, sources };
}
