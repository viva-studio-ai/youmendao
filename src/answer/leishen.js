// 第二套看法：《直指》那一局没有对得上的话时用。不查表，每个盘都能看。
// 五处各看一眼：类神有没有、旺不旺、跟日干什么关系、这种情况自己该看的地方、三传最后往哪走。
// 次序听《壬归》「四课定人我之情，三传决始终之要；类神类将，指事而专求」；好的多还是坏的多，听《六壬指南》
// 「还是生我者多，克我者多……宜详察」。每一条的书名原文见各处，总说明见 docs/问事怎么下结论.md。
import { xing, ke, yueZhi } from './panduan.js';
import { GAN, ZHI, JIANG, tianJiang, liuQin } from '../pan/liuren.js';

const at = z => ZHI.indexOf(z), mod = (a, n) => ((a % n) + n) % n;
const JI = Object.fromEntries([...GAN].map((g, i) => [g, '寅辰巳未巳未申戌亥丑'[i]]));     // 十干寄宫
const LU = Object.fromEntries([...GAN].map((g, i) => [g, '寅卯巳午巳午申酉亥子'[i]]));     // 日禄
const DE = Object.fromEntries([...GAN].map((g, i) => [g, '寅申巳亥巳寅申巳亥巳'[i]]));     // 日德
const JI_JIANG = ['贵人', '六合', '青龙', '太常', '太阴', '天后'];
const XING3 = Object.fromEntries([...ZHI].map((z, i) => [z, '卯戌巳子辰申午丑寅酉未亥'[i]]));
const ZHANG = { 0: '亥', 1: '寅', 3: '巳', 4: '申' };                                       // 木火金水的长生

// 每一处用的原文
export const Q = {
  duoShao: { book: '六壬指南', quote: '还是生我者多，克我者多。' },
  houSheng: { book: '六壬大全', quote: '占婚，宜后与日相生，及三六合者成，反此不成。' },
  houKe: { book: '六壬银河櫂', quote: '又视天后所乘神，旺相与日干相生，则成，相克则否。' },
  faYong: { book: '六壬银河櫂', quote: '财临发用则易，为末传则难。' },
  linGan: { book: '六壬银河櫂', quote: '财临干则易，干临财则难。' },
  renWoSheng: { book: '壬归', quote: '日动为我，辰静为人……我往干人，动象也，故为干，生合则吉。' },
  renWoKe: { book: '壬归', quote: '日动为我，辰静为人……战克则凶。' },
  suozhai: { book: '六壬银河櫂', quote: '正时为欠债人，时上神生日，日上神生辰，或俱比和，或俱乘吉将，或辰上神克时上神，或类神发用索之即得。反此则无。' },
  jiaohe: { book: '六壬大全', quote: '或上下交互相合，交关求财大利。或相生宜合本营生。' },
  xingchong: { book: '壬归', quote: '相刑则不投，相冲则难合，害则有阻，破则无成。' },
  luDe: { book: '六壬银河櫂', quote: '日德日禄发用皆易；伏吟返吟入课并难。' },
  ganKeHou: { book: '六壬大全', quote: '日干克天后，男贪女，而女不肯。' },
  houKeGan: { book: '六壬大全', quote: '天后克日干，女贪，男不肯。' },
  huhe: { book: '壬归', quote: '喜其互合交生，恶其明刑暗克。' },
  chuMo: { book: '壬归', quote: '初男末女，亦喜相生。' },
  yeGui: { book: '六壬银河櫂', quote: '谒贵须视天乙与日辰相生，贵人喜；与日辰相克，贵人怒。' },
  kong: { book: '壬归', quote: '空则靡象，吉凶无成。' },
  diSheng: { book: '六壬银河櫂', quote: '三传递生而生日干，乘吉神，不空陷……吉。' },
  suoJi: { book: '六壬银河櫂', quote: '所忌者，空、败、冲、墓、刑、害之类。' },
  suoYong: { book: '六壬银河櫂', quote: '所用者，日官……日禄……日德……印绶。' },
  luMa: { book: '六壬粹言', quote: '财官禄马视前程，最喜加临生旺地。如逢墓绝与空亡，应知筮仕最为忌。' },
  hu: { book: '六壬银河櫂', quote: '白虎克日者被黜。' },
  wangLu: { book: '六壬大全', quote: '旺禄临身徒妄作。' },
  caiDuo: { book: '六壬大全', quote: '传财太旺反财亏。' },
  jian: { book: '六壬银河櫂', quote: '类神见则多，伏则少。' },
  caiKong: { book: '六壬银河櫂', quote: '神将生吉如上例而落空亡……皆主无财。' },
  chunZi: { book: '六壬指南', quote: '三传纯子孙不求财而财自至。' },
  caiWang: { book: '六壬银河櫂', quote: '财神旺相则多。休囚则少。' },
  longKong: { book: '六壬大全', quote: '青龙乘金神内战，又值空亡，无财。' },
  longKe: { book: '六壬大全', quote: '若青龙克日，主破财。' },
  longSheng: { book: '六壬大全', quote: '求财以青龙为主，要乘旺相气，临旺相乡，与日辰相生，或作三合、六合者吉。' },
  houQi: { book: '壬归', quote: '至于后得乘临，亦不休囚空墓，且逢上下生合。' },
  biHe: { book: '六壬指南', quote: '占婚姻视天后妻财与日辰比和。' },
  ganZhi: { book: '六壬银河櫂', quote: '日上所得之神相生相合，则谐；刑害冲克者，不谐。' },
  guan: { book: '六壬指南', quote: '传见官鬼有两途，病讼畏兮官位显。' },
  zi: { book: '六壬指南', quote: '子孙动而求官不吉。' },
  keZei: { book: '六壬粹言', quote: '克贼空亡大不祥。' },
  xiu: { book: '六壬粹言', quote: '欲识前程有与无，日辰休旺定荣枯。' },
  erJiang: { book: '六壬心镜', quote: '二将与日辰相生相合，主得官。如刑冲克害者，不得也。' },
  xiangSheng: { book: '六壬大全', quote: '三传相生，干支有情，官逢荐擢，士获科名，婚姻合和，财利生成。' },
  huKe: { book: '六壬大全', quote: '三传互克众人欺。' },
  moKong: { book: '壬归', quote: '末为底止之乡，式中所系……空则靡象，吉凶无成。' },
  moSheng: { book: '壬归', quote: '末为底止之乡，式中所系……吉于日者，我获其功。' },
  moKe: { book: '壬归', quote: '末为底止之乡，式中所系……而末克日干者，用虽生干，不可恃也。' },
  caiMo: { book: '壬归', quote: '凡事有成。盖不惟从力相扶，而且财在末也。' },
  xiong: { book: '六壬指南', quote: '兄弟动则妻财有损。' },
};

const sheng = (a, b) => (xing(a) + 1) % 5 === xing(b);
const he6 = (a, b) => mod(at(a) + at(b), 12) === 1;
const he3 = (a, b) => a !== b && mod(at(a) - at(b), 4) === 0;
const chong = (a, b) => mod(at(a) - at(b), 12) === 6, hai = (a, b) => mod(at(a) + at(b), 12) === 7;
const po = (a, b) => ['子酉', '丑辰', '寅亥', '卯午', '巳申', '未戌'].some(p => p === a + b || p === b + a);
const xing3 = (a, b) => XING3[a] === b || XING3[b] === a;
/** 两支之间：1 生合比和，-1 刑冲克害破，0 又合又刑害 */
function between(a, b) {
  const bad = xing3(a, b) || chong(a, b) || hai(a, b) || (po(a, b) && !he6(a, b));
  if (he6(a, b) || he3(a, b)) return bad ? 0 : 1;
  if (bad || ke(a, b) || ke(b, a)) return -1;
  return 1;
}
/** 一支跟日干：生合 1，克 -1，比和 0（要不要算好，各条自己定） */
const toGan = (z, gan) => he6(z, JI[gan]) || he3(z, JI[gan]) || sheng(z, gan) || sheng(gan, z) ? 1 : ke(z, gan) || ke(gan, z) ? -1 : 0;
/** 当令没有：跟月份同类的旺，月份生的相，别的休囚 */
const wang = (wx, yue) => { const m = xing(yue); return wx === m || wx === (m + 1) % 5; };

/** 从局数还原天盘：每一支临在地盘哪一宫，乘什么天将 */
function plate(pan) {
  const off = mod(1 - pan.ju, 12), T = tianJiang(GAN.indexOf(pan.riGanZhi[0]), off, pan.zhouYe === '昼');
  return { on: z => ZHI[(at(z) + off) % 12], under: z => ZHI[mod(at(z) - off, 12)], ride: j => ZHI[T.indexOf(j)], jiang: z => T[at(z)] };
}

/** 五处各看一眼，返回 [{ key, v: 1 | -1, book, quote }]，看不出的不放进来 */
export function look5(pan, { kind, stage, sex, date }) {
  const gan = pan.riGanZhi[0], zhi = pan.riGanZhi[1], P = plate(pan), kong = z => pan.xunKong.includes(z), out = [];
  const ganUp = P.on(JI[gan]), zhiUp = P.on(zhi), ke4 = [ganUp, P.on(ganUp), zhiUp, P.on(zhiUp)], C = pan.sanChuan.map(c => c.zhi), [chu, zhong, mo] = C, all = [...ke4, ...C];
  const qin = z => liuQin(GAN.indexOf(gan), at(z)), yue = yueZhi(date);
  const add = (key, v, src) => { if (v) out.push({ key, v: v > 0 ? 1 : -1, ...src }); };

  // 这种情况自己该看的地方，放在最前，说话时先说它
  const self = {
    debt() {                                                                             // 对方给不给
      const shi = P.on(pan.shiZhi), good = z => JI_JIANG.includes(P.jiang(z));
      const yes = (sheng(shi, gan) && sheng(ganUp, zhi)) || (xing(shi) === xing(gan) && xing(ganUp) === xing(zhi)) || (good(shi) && good(ganUp)) || ke(zhiUp, shi) || qin(chu) === '妻财';
      add('self', yes ? 1 : -1, Q.suozhai);
    },
    biz() {                                                                              // 两边合不合
      const r = between(ganUp, zhiUp);
      if (r > 0) add('self', 1, Q.jiaohe); else add('self', r, Q.xingchong);
    },
    other() {                                                                            // 来得易不易
      const first = qin(chu) === '妻财', easy = first || qin(ganUp) === '妻财';
      if (easy) add('self', 1, first ? Q.faYong : Q.linGan);
      else if (chu === LU[gan] || chu === DE[gan]) add('self', 1, Q.luDe);
      else if (pan.ju === 1 || pan.ju === 7) add('self', -1, Q.luDe);
      else if (qin(mo) === '妻财') add('self', -1, Q.faYong);
    },
    pre() {                                                                              // 对方有没有意
      const hou = P.ride('天后');
      if (sex && ke(gan, hou)) return add('self', sex === 'm' ? -1 : 1, Q.ganKeHou);
      if (sex && ke(hou, gan)) return add('self', sex === 'm' ? 1 : -1, Q.houKeGan);
      self.split();
    },
    split() { const r = toGan(zhiUp, gan); add('self', r, r > 0 ? Q.renWoSheng : Q.renWoKe); },
    dating() { add('self', between(ganUp, zhi) + between(zhiUp, JI[gan]), Q.huhe); },   // 两边互相怎么样
    marry() { add('self', between(chu, mo), Q.chuMo); },                  // 末尾成不成
    find() { const g = P.ride('贵人'); if (!kong(g)) add('self', toGan(g, gan), Q.yeGui); else add('self', -1, Q.kong); },   // 用人的那头乐不乐意
    up() {                                                                               // 有没有推动
      if (sheng(chu, zhong) && sheng(zhong, mo) && sheng(mo, gan)) return add('self', 1, Q.diSheng);
      if (kong(chu) || qin(chu) === '子孙') return add('self', -1, Q.suoJi);
      if (ke(chu, gan) || sheng(chu, gan) || chu === LU[gan] || chu === DE[gan]) add('self', 1, Q.suoYong);
    },
    keep() {                                                                             // 位子稳不稳
      const hu = P.ride(JIANG[7]), lu = LU[gan], home = P.under(lu), step = mod(at(home) - at(ZHANG[xing(lu)]), 12);
      if (kong(lu)) return add('self', -1, Q.luMa);
      if (all.includes(hu) && ke(hu, gan) && !kong(hu)) return add('self', -1, Q.hu);
      if (ganUp === lu) return add('self', 1, Q.wangLu);
      if ([0, 3, 4].includes(step)) add('self', 1, Q.luMa);
      else if ([8, 9].includes(step)) add('self', -1, Q.luMa);
    },
  };
  self[stage]();

  // 类神：有没有、旺不旺、跟日干什么关系
  if (kind === 'cai') {
    const cai = all.filter(z => qin(z) === '妻财');
    if (C.every(z => qin(z) === '妻财')) add('you', -1, Q.caiDuo);
    else if (cai.some(z => !kong(z))) add('you', 1, Q.jian);
    else if (cai.length) add('kong', -1, Q.caiKong);
    else if (C.every(z => qin(z) === '子孙')) add('you', 1, Q.chunZi);
    else add('you', -1, Q.jian);
    add('wang', wang((xing(gan) + 2) % 5, yue) ? 1 : -1, Q.caiWang);
    const long = P.ride('青龙');
    if (all.includes(long)) {
      if (kong(long) || xing(long) === 3) add('long', -1, Q.longKong);
      else if (ke(long, gan)) add('long', -1, Q.longKe);
      else if (toGan(long, gan) > 0) add('long', 1, Q.longSheng);
    }
  } else if (kind === 'qing') {
    const hou = P.ride('天后'), r = toGan(hou, gan);
    add(kong(hou) ? 'kong' : 'wang', !kong(hou) && wang(xing(hou), yue) ? 1 : -1, Q.houQi);
    if (r) add('hou', r, r > 0 ? Q.houSheng : Q.houKe); else add('hou', 1, Q.biHe);
    add('liang', between(ganUp, zhiUp), Q.ganZhi);
  } else {
    const guan = all.filter(z => qin(z) === '官鬼'), zi = C.some(z => qin(z) === '子孙' && !kong(z));
    if (guan.some(z => !kong(z))) { if (!zi) add('you', 1, Q.guan); }
    else if (zi) add('zi', -1, Q.zi);
    else if (guan.length) add('kong', -1, Q.keZei);
    add('wang', wang((xing(gan) + 3) % 5, yue) ? 1 : -1, Q.xiu);
    const long = P.ride('青龙'), r = toGan(long, gan);
    if (kong(long)) add('long', -1, Q.keZei); else add('long', r, Q.erJiang);
  }

  // 三传最后往哪走
  const q = qin(mo);
  if (sheng(chu, zhong) && sheng(zhong, mo)) add('mo', 1, Q.xiangSheng);
  else if ((ke(chu, zhong) && ke(zhong, mo)) || (ke(mo, zhong) && ke(zhong, chu))) add('mo', -1, Q.huKe);
  else if (kong(mo)) add('mo', -1, Q.moKong);
  else if (sheng(mo, gan) || he6(mo, JI[gan])) add('mo', 1, Q.moSheng);
  else if (q === '官鬼' && kind !== 'gong') add('mo', -1, Q.moKe);
  else if (kind === 'cai' && q === '妻财') add('mo', 1, Q.caiMo);
  else if (kind === 'cai' && q === '兄弟') add('mo', -1, Q.xiong);
  else if (kind === 'gong' && q === '子孙') add('mo', -1, Q.zi);
  return out;
}

/** 好的多就好，坏的多就坏，一样多才是一半一半 */
export function byLeiShen(pan, input) {
  const signs = look5(pan, input), sum = signs.reduce((s, x) => s + x.v, 0);
  return { level: sum > 0 ? 'good' : sum < 0 ? 'bad' : 'mixed', signs };
}
