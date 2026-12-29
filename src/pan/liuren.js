// 六壬起课：日干支 + 月将加时的位移 + 昼夜 → 四课、三传、天将。
// 地支一律用 0（子）到 11（亥），天干用 0（甲）到 9（癸）。取法和出处见 docs/算法.md。

export const GAN = '甲乙丙丁戊己庚辛壬癸';
export const ZHI = '子丑寅卯辰巳午未申酉戌亥';
export const JIANG = ['贵人', '螣蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后'];

const mod = (a, n) => ((a % n) + n) % n;
const zhi = s => ZHI.indexOf(s);

// 五行按相生排：木0 火1 土2 金3 水4。往后一位是我生，往后两位是我克。
const ZHI_WX = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
const ganWx = g => g >> 1;
const LIU_QIN = ['兄弟', '子孙', '妻财', '官鬼', '父母'];
const ke = (a, b) => mod(b - a, 5) === 2;

const JI_GONG = [...'寅辰巳未巳未申戌亥丑'].map(zhi);            // 十干寄宫
const XING = [...'卯戌巳子辰申午丑寅酉未亥'].map(zhi);           // 三刑，辰午酉亥自刑
// 贵人，前昼后夜：甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸蛇兔藏，六辛逢马虎
const GUI_REN = ['丑未', '子申', '亥酉', '亥酉', '丑未', '子申', '丑未', '午寅', '巳卯', '巳卯'].map(s => [...s].map(zhi));

/** 某一旬空亡的两支。n 是六十甲子序号（甲子为 0）。 */
export const xunKong = n => { const first = mod(10 - Math.floor(n / 10) * 2, 12); return [first, first + 1]; };

export const liuQin = (gan, z) => LIU_QIN[mod(ZHI_WX[z] - ganWx(gan), 5)];

/** 天盘十二支各乘什么天将。返回数组，下标是天盘支。 */
export function tianJiang(gan, off, day) {
  const gui = GUI_REN[gan][day ? 0 : 1];
  const seat = mod(gui - off, 12);                 // 贵人落在地盘哪一宫
  const step = seat === 11 || seat <= 4 ? 1 : -1;  // 亥到辰顺布，巳到戌逆布
  const out = [];
  for (let i = 0; i < 12; i++) out[mod(gui + step * i, 12)] = JIANG[i];
  return out;
}

/** 四课：每课 { up 上神, low 下神（天干时为 null）, wx 下神五行, at 下神所在的地盘宫 } */
export function siKe(gan, zhiDay, off) {
  const over = z => (z + off) % 12;
  const home = JI_GONG[gan], a = over(home), c = over(zhiDay);
  return [
    { up: a, low: null, wx: ganWx(gan), at: home },
    { up: over(a), low: a, wx: ZHI_WX[a], at: a },
    { up: c, low: zhiDay, wx: ZHI_WX[zhiDay], at: zhiDay },
    { up: over(c), low: c, wx: ZHI_WX[c], at: c },
  ];
}

// 涉害深浅：从所临的地盘宫一路数回本家，路上的支和寄在那里的干，克一次算一重
function sheHaiDepth(up, off, zei) {
  const me = ZHI_WX[up];
  let n = 0;
  for (let p = mod(up - off, 12); p !== up; p = (p + 1) % 12) {
    const met = [ZHI_WX[p]];
    JI_GONG.forEach((h, g) => { if (h === p) met.push(ganWx(g)); });
    n += met.filter(w => (zei ? ke(w, me) : ke(me, w))).length;
  }
  return n;
}

const uniq = a => [...new Set(a)];

/** 三传，返回 { chuan: [初, 中, 末], keTi: 课体 } */
export function sanChuan(gan, zhiDay, off) {
  const over = z => (z + off) % 12;
  const kes = siKe(gan, zhiDay, off), yang = gan % 2 === 0;
  const ganUp = kes[0].up, zhiUp = kes[2].up;
  const follow = (z, keTi) => ({ chuan: [z, over(z), over(over(z))], keTi });
  const alike = list => list.filter(z => (z % 2 === 0) === yang);
  const kills = k => ke(ZHI_WX[k.up], k.wx), killed = k => ke(k.wx, ZHI_WX[k.up]);

  if (off === 0) {                                              // 伏吟
    const byGan = yang || kes.some(k => kills(k) || killed(k));
    const [mine, other] = byGan ? [ganUp, zhiUp] : [zhiUp, ganUp];
    const mid = XING[mine] === mine ? other : XING[mine];
    const last = XING[mid];
    return { chuan: [mine, mid, last === mid || last === mine ? (mid + 6) % 12 : last], keTi: '伏吟' };
  }

  // 贼克：先看下贼上，没有再看上克下
  const zeiList = uniq(kes.filter(killed).map(k => k.up));
  const zei = zeiList.length > 0;
  const hit = zei ? zeiList : uniq(kes.filter(kills).map(k => k.up));
  if (hit.length === 1) return follow(hit[0], zei ? '重审' : '元首');
  if (hit.length > 1) {
    const same = alike(hit);
    if (same.length === 1) return follow(same[0], '比用');
    // 涉害：先取临四孟的，次取临四仲的；还不止一个再比深浅；仍相等，阳日干上、阴日支上
    let left = same.length ? same : hit;
    for (const r of [2, 0]) {                                   // 宫数除以 3：余 2 是孟，余 0 是仲
      const t = left.filter(z => mod(z - off, 12) % 3 === r);
      if (t.length) { left = t; break; }
    }
    if (left.length > 1) {
      const d = left.map(z => sheHaiDepth(z, off, zei)), max = Math.max(...d);
      left = left.filter((_, i) => d[i] === max);
    }
    return follow(left.length === 1 ? left[0] : yang ? ganUp : zhiUp, '涉害');
  }

  if (off === 6) {                                              // 返吟无克：驿马发用，中支上，末干上
    const ma = [2, 11, 8, 5][zhiDay % 4];
    return { chuan: [ma, zhiUp, ganUp], keTi: '返吟' };
  }
  if (JI_GONG[gan] === zhiDay) {                                // 八专：阳日干上顺数三，阴日四课上神逆数三
    return { chuan: [yang ? (ganUp + 2) % 12 : mod(kes[3].up - 2, 12), ganUp, ganUp], keTi: '八专' };
  }

  // 遥克：先看二、三、四课上神克日干，没有再看日干克上神
  const far = kes.slice(1), me = ganWx(gan);
  const hao = uniq(far.filter(k => ke(ZHI_WX[k.up], me)).map(k => k.up));
  const yao = hao.length ? hao : uniq(far.filter(k => ke(me, ZHI_WX[k.up])).map(k => k.up));
  if (yao.length) return follow(yao.length > 1 ? alike(yao)[0] ?? yao[0] : yao[0], '遥克');

  if (new Set(kes.map(k => k.at)).size === 4) {                 // 昴星：阳日仰取酉上神，阴日俯取天盘酉所临
    return yang ? { chuan: [over(9), zhiUp, ganUp], keTi: '昴星' }
      : { chuan: [mod(9 - off, 12), ganUp, zhiUp], keTi: '昴星' };
  }
  // 别责：四课只有三课。阳日取干合所寄之上神，阴日取支三合的前一位
  return { chuan: [yang ? over(JI_GONG[(gan + 5) % 10]) : (zhiDay + 4) % 12, ganUp, ganUp], keTi: '别责' };
}
