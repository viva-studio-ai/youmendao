// 跟 src/answer/time.js 一样的说法，只在没合并时预览和测试页面用
export function fmtTime(min) {
  const q = Math.round(min / 15) * 15, h = Math.floor(q / 60) % 12 || 12;
  return `${h}点${['', '一刻', '半', '三刻'][q % 60 / 15]}`;
}
