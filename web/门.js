// 门的画面：一串真实光影的画面连着放
export const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const wideQ = matchMedia('(min-width:960px)');
const M = (...a) => a.map(x => 'mj_' + x), W = (...a) => a.map(x => 'mjw_' + x), A = (...a) => a.map(x => 'ask_' + x), B = (...a) => a.map(x => 'askw_' + x);
const F = {
  home: { m: ['home_28_28'], w: ['homew_28_28'] },
  homeMj: { m: ['home_28_28', 'home_42_28', 'home_56_28', 'home_70_28', 'home_82_28'], w: ['homew_28_28', 'homew_54_28', 'homew_82_28'] },
  homeAsk: { m: ['home_28_28', 'home_28_42', 'home_28_56', 'home_28_70', 'home_28_82'], w: ['homew_28_28', 'homew_28_54', 'homew_28_82'] },
  go: { m: M('000', '004', '010', '018', '028', '038', '048', '058', '067', '075', '080', '084'), w: W('000', '010', '024', '038', '054', '070', '084'), ms: 1700 },
  half: { m: M('000', '004', '010', '018', '028', '038'), w: W('000', '010', '024', '038'), ms: 1200 },
  no: { m: M('028', '018', '010', '004', '000'), w: W('024', '010', '000'), ms: 1100 },
  // 问件事的蓝门
  'ask-go': { m: A('000', '006', '011', '017', '024', '038', '048', '058', '067', '075', '084'), w: B('000', '014', '024', '038', '054', '070', '084'), ms: 1700 },
  'ask-half': { m: A('000', '006', '011', '017', '024', '038'), w: B('000', '005', '014', '024', '038'), ms: 1200 },
  'ask-no': { m: A('024', '017', '011', '006', '002', '000'), w: B('024', '014', '005', '000'), ms: 1100 },
};
const cache = {};
const load = n => cache[n] ||= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `图/${n}.webp`; });
export const ready = k => Promise.all(F[k][wideQ.matches ? 'w' : 'm'].map(load)).then(a => a.filter(Boolean));
let run = 0;
export const stop = () => run++;
export async function play(cv, key, ms = F[key].ms ?? 0) {
  const me = ++run, imgs = await ready(key);
  if (!imgs.length || me !== run) return;
  const last = imgs[imgs.length - 1], c = cv.getContext('2d');
  cv.width = last.naturalWidth; cv.height = last.naturalHeight;
  const paint = p => {
    const x = p * (imgs.length - 1), i = Math.min(Math.floor(x), imgs.length - 1), f = x - i;
    c.globalAlpha = 1; c.drawImage(imgs[i], 0, 0);
    if (f > .01 && imgs[i + 1]) { c.globalAlpha = f; c.drawImage(imgs[i + 1], 0, 0); }
  };
  if (still || !ms || imgs.length < 2) return paint(1);
  paint(0);
  await new Promise(done => {
    let t0;
    const step = t => {
      if (me !== run) return done();
      t0 ??= t; const k = Math.min((t - t0) / ms, 1);
      paint(k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);   // 慢起慢收，像真的推门
      k < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  });
}
