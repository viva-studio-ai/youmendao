// 把算盘的一段和对照程序的一条标准都摊成同样的十二项，好逐项比
const SHORT = { 贵: '贵人', 蛇: '螣蛇', 朱: '朱雀', 合: '六合', 勾: '勾陈', 龙: '青龙', 空: '天空', 虎: '白虎', 常: '太常', 玄: '玄武', 阴: '太阴', 后: '天后' };
export const NAMES = ['时支', '日干支', '局数', '昼夜', '四课', '四课天将', '三传', '六亲', '三传天将', '日旬空', '孤', '虚'];
export const flat = p => [p.shiZhi, p.riGanZhi, p.ju, p.zhouYe, p.siKe.map(k => k.shang + k.xia).join(), p.siKe.map(k => k.tianJiang).join(),
  p.sanChuan.map(c => c.zhi).join(''), p.sanChuan.map(c => c.liuQin).join(), p.sanChuan.map(c => c.tianJiang).join(),
  p.xunKong.join(''), p.gu.join(''), p.xu.join('')];
export const plain = want => want.map((x, i) => i === 5 || i === 8 ? x.map(j => SHORT[j]).join() : Array.isArray(x) ? x.join() : x);
