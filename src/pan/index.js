// 起课的算盘：把一段北京时间按真太阳时切成时辰，每段排一课。口径和出处见 docs/算法.md。
import { GAN, ZHI, siKe, sanChuan, tianJiang, liuQin, xunKong } from './liuren.js';
import { ZHONG_QI } from './zhongqi.js';

const DAY = 1440, RAD = Math.PI / 180;
const mod = (a, n) => ((a % n) + n) % n;
const dayNo = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5;   // 1970-01-01 是第 0 天，辛巳日
const EPOCH_1900 = dayNo(1900, 1, 1);

// 一年里的角度（Spencer 1971），均时差和太阳赤纬都从它来
function yearAngle(day, hour) {
  const y = new Date(day * 864e5).getUTCFullYear();
  return 2 * Math.PI / 365 * (day - dayNo(y, 1, 1) + (hour - 12) / 24);
}
/** 均时差，分钟 */
function equationOfTime(day, hour) {
  const g = yearAngle(day, hour);
  return 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
}
/** 真太阳时 day 日第 min 分钟，太阳上缘在不在地平线上（含大气折射） */
function sunUp(day, min, lat) {
  const g = yearAngle(day, Math.floor(min / 60));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const sinAlt = Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos((min - 720) / 4 * RAD);
  return Math.asin(sinAlt) / RAD > -0.833;
}
/** 月将：过了哪个中气用哪个。冬至丑、大寒子、雨水亥，往下逆数 */
function yueJiang(minute1900) {
  let lo = 0, hi = ZHONG_QI.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (ZHONG_QI[m] <= minute1900) lo = m; else hi = m - 1; }
  return mod(1 - lo, 12);                                    // 表里第一个是冬至
}

/** 北京时间 → 这一分钟起课要用的几样东西 */
function moment(day, min, lng, lat) {
  const bjDay = day + Math.floor(min / DAY), hour = Math.floor(mod(min, DAY) / 60);
  const t = Math.floor(min + (lng - 120) * 4 + equationOfTime(bjDay, hour) + 0.5);
  const d = day + Math.floor(t / DAY), m = mod(t, DAY);      // 真太阳时的日期和分钟
  const shi = Math.floor((m + 60) / 120) % 12;
  const byLight = lat != null && (shi === 2 || shi === 9 || shi === 10);
  return {
    shi,
    ri: mod(d + 17 + (m >= 23 * 60 ? 1 : 0), 60),            // 23 点换日
    jiang: yueJiang((day - EPOCH_1900) * DAY + min),         // 中气时刻是北京时间，就拿北京时间比
    zhou: byLight ? sunUp(d, m, lat) : shi >= 3 && shi <= 8,
  };
}

function chart({ shi, ri, jiang, zhou }) {
  const gan = ri % 10, zhiDay = ri % 12, off = mod(jiang - shi, 12);
  const jiangOf = tianJiang(gan, off, zhou), kong = xunKong(ri);
  const shiGan = (gan % 5 * 2 + shi) % 10;                   // 五鼠遁
  const gu = xunKong(mod(6 * shiGan - 5 * shi, 60));         // 时辰的旬空为孤，对冲为虚
  return {
    shiZhi: ZHI[shi],
    riGanZhi: GAN[gan] + ZHI[zhiDay],
    ju: mod(-off, 12) + 1,
    zhouYe: zhou ? '昼' : '夜',
    siKe: siKe(gan, zhiDay, off).map(k => ({ shang: ZHI[k.up], xia: k.low === null ? GAN[gan] : ZHI[k.low], tianJiang: jiangOf[k.up] })),
    sanChuan: sanChuan(gan, zhiDay, off).chuan.map(z => ({ zhi: ZHI[z], liuQin: liuQin(gan, z), tianJiang: jiangOf[z], kong: kong.includes(z) })),
    xunKong: kong.map(z => ZHI[z]),
    gu: gu.map(z => ZHI[z]),
    xu: gu.map(z => ZHI[(z + 6) % 12]),
  };
}

/**
 * 排盘。startMin、endMin 是北京时间从 date 当天 0 点起的分钟数，结束可以过半夜。
 * lng 东经度数，70 到 140；lat 北纬度数，0 到 55，可以不给。超出就报错：输入是北京时间，只管中国一带。
 */
export function paiPan({ date, startMin, endMin, lng, lat }) {
  const p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date ?? '')?.slice(1).map(Number);
  const day = p ? dayNo(...p) : NaN;
  if (!p || new Date(day * 864e5).toISOString().slice(0, 10) !== date) throw new RangeError(`日期不对：${date}`);
  if (p[0] < 1900 || p[0] > 2100) throw new RangeError(`只能算 1900 到 2100 年：${date}`);
  if (!Number.isInteger(startMin) || !Number.isInteger(endMin) || startMin < 0 || endMin <= startMin || endMin > 2 * DAY) {
    throw new RangeError(`起止时间不对：${startMin} 到 ${endMin}`);
  }
  if (!Number.isFinite(lng) || lng < 70 || lng > 140) throw new RangeError(`经度要在东经 70 到 140 度之间：${lng}`);
  if (lat != null && !(Number.isFinite(lat) && lat >= 0 && lat <= 55)) throw new RangeError(`纬度要在北纬 0 到 55 度之间：${lat}`);

  const out = [];
  let last = '';
  for (let m = startMin; m < endMin; m++) {
    const now = moment(day, m, lng, lat), key = `${now.ri}|${now.shi}|${now.jiang}|${now.zhou}`;
    if (key !== last) { out.push({ startMin: m, endMin: m, ...chart(now) }); last = key; }
    out.at(-1).endMin = m + 1;
  }
  return out;
}
