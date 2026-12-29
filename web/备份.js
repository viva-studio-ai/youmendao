// 存一份、读回来。能「分享」的手机走分享（苹果手机可以选「存储到文件」），不能的就下载。
const phone = matchMedia('(pointer:coarse)').matches;
/** 返回 'shared'、'cancel' 或 'download' */
export async function saveFile(str, date) {
  const file = new File([str], `有门道记录-${date}.json`, { type: 'application/json' });
  if (phone && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
  return 'download';
}
export async function readFile(file) { if (file.size > 2e7) throw new Error('太大'); return file.text(); }
