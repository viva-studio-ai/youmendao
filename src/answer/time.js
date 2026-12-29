// 把从 0 点起的分钟数写成钟点：3点、3点一刻、3点半、3点三刻。12 小时说法，可以大于 1440。
export const QUARTER = 15;
export const toQuarter = min => Math.round(min / QUARTER) * QUARTER;

export function fmtTime(min) {
  const q = toQuarter(min), h = Math.floor(q / 60) % 12 || 12;
  return `${h}点${['', '一刻', '半', '三刻'][(q % 60) / QUARTER]}`;
}
