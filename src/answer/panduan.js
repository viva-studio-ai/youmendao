// 一段时间能不能赢：先查《六壬直指御定》求财那一条，再看有没有明显相反的依据。规则和出处见 docs/怎么下结论.md
import DATA from './zhiduan.js';

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const XING = { 甲: 0, 乙: 0, 丙: 1, 丁: 1, 戊: 2, 己: 2, 庚: 3, 辛: 3, 壬: 4, 癸: 4,
  寅: 0, 卯: 0, 巳: 1, 午: 1, 辰: 2, 戌: 2, 丑: 2, 未: 2, 申: 3, 酉: 3, 子: 4, 亥: 4 };   // 木火土金水
export const xing = c => XING[c];
const sheng = (a, b) => (XING[a] + 1) % 5 === XING[b];
export const ke = (a, b) => (XING[a] + 2) % 5 === XING[b];

/** 日期落在哪个月（按节气，约数，交节那一两天可能差一天） */
export function yueZhi(date) {
  const m = /^\d{4}-(\d\d)-(\d\d)$/.exec(date ?? '');
  if (!m) return null;
  const jie = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7], mon = +m[1];      // 小寒、立春……大雪大约在几号
  return ZHI[(mon + (+m[2] >= jie[mon - 1] ? 0 : 11)) % 12];
}
const nianZhi = year => /^\d{4}$/.test(String(year ?? '')) ? ZHI[(year - 4) % 12] : null;

function pickCase(cases, seg, input) {
  const yue = yueZhi(input.date), nian = nianZhi(input.year);
  return cases.find(({ if: c }) => (!c.zhouYe || c.zhouYe === seg.zhouYe) && (!c.yue || (yue && c.yue.includes(yue)))
    && (!c.sui || c.sui.includes(nianZhi(String(input.date ?? '').slice(0, 4)) ?? '无'))
    && (!c.nian || (nian && c.nian.includes(nian)))) ?? { level: 'mixed', unsure: true, say: ['各人运气不同，输赢说不准'] };
}

const YHZ = '六壬银河櫂';
/** 跟「能得」明显相反 */
function against(seg) {
  const chuan = seg.sanChuan, gan = seg.riGanZhi[0], ke4 = seg.siKe ?? [];
  const cai = chuan.filter(c => c.liuQin === '妻财');
  const keCai = ke4.some(k => ke(gan, k.shang) && !seg.xunKong.includes(k.shang));
  if (cai.length && cai.every(c => c.kong) && !keCai) return { book: YHZ, quote: '神将生吉如上例而落空亡……皆主无财。' };
  if (chuan[0].liuQin === '妻财' && chuan[0].tianJiang === '天空') return { book: YHZ, quote: '发用是日财，而将是天空，财因奴仆者反不成……皆主无财。' };
  return null;
}
/** 跟「不得」明显相反 */
function forIt(seg) {
  const [a, b, c] = seg.sanChuan, gan = seg.riGanZhi[0], ke4 = seg.siKe;
  if (a.liuQin === '妻财' && !a.kong) {
    if (sheng(c.zhi, a.zhi) && !c.kong) return { book: '六壬大全', quote: '末传午加申，助其初传之戌土而作甲干之财者，凡占值此，必暗有人以财相助也。如占博奕，宜此末助初为财者作例。' };
    if (ke(a.zhi, b.zhi) && ke(b.zhi, c.zhi)) return { book: YHZ, quote: '或日克初而三传递克……皆主求财必得。' };
  }
  if (ke4 && [a, b, c].every(x => x.liuQin === '子孙') && [a, b, c].some(x => !x.kong) && !ke4.some(k => ke(gan, k.shang)))
    return { book: YHZ, quote: '或课传无财，而三传为伤官食神……皆主求财必得。' };
  return null;
}

const NONE = { level: 'mixed', unsure: true, none: true, say: ['没什么准话，输赢说不准', '看不出好坏，只能算一半一半'] };

export function judge(seg, input = {}) {
  const id = DATA.ju[seg.riGanZhi]?.[seg.ju - 1], where = `${seg.riGanZhi}日第${seg.ju}局`;
  if (id === undefined) throw new RangeError(`断语里查不到：${where}`);
  if (DATA.cunyi[seg.riGanZhi + seg.ju]) {
    return { ...NONE, none: false, where, quote: DATA.duan[id].quote, cunyi: true, tags: '', seg, say: ['两种说法对不上，输赢说不准'] };
  }
  if (id === null) return { ...NONE, where, tags: '', seg };
  const d = DATA.duan[id], hit = d.cases ? pickCase(d.cases, seg, input) : d;
  const r = { level: hit.level, unsure: !!hit.unsure, say: hit.say, tags: hit.tags ?? '', kind: hit.kind, quote: d.quote, from: d.from, where, seg };
  const other = r.level === 'good' ? against(seg) : r.level === 'bad' ? forIt(seg) : null;
  return other ? { ...r, level: 'mixed', other, was: r.level } : r;
}
