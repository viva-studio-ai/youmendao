// 想不开、有人伤害你时，该打哪个电话。号码的官方来源在 docs/设计说明.md，改之前先核
const PLACE = {
  香港: { heart: ['18111', '香港的情绪支援热线，白天夜里都有人接。'], sos: '999' },
  澳门: { heart: ['28525222', '澳门明爱生命热线，白天夜里都有人接。'], sos: '999' },
  台湾: { heart: ['1925', '台湾的安心专线，白天夜里都有人接。'], sos: '119', police: '110' },
};
const MAIN = { heart: ['12356', '全国统一的心理援助热线。夜里要是没人接，就打 120。'], sos: '120', police: '110' };
const lines = prov => PLACE[prov] ?? MAIN;
/** 求助页：[[号码, 说明]] */
export function calls(prov) {
  const p = lines(prov), police = p.police ?? p.sos;
  return [[p.heart[0], '心里过不去，想不开，打这个。' + p.heart[1]], [police, '有人伤害你，打这个报警。'], ...(p.sos === police ? [] : [[p.sos, '受了伤、吃了药，打这个叫救护车。']])];
}
/** 每个答案最底下那一句 */
export const careful = prov => `大事别只看这个。看病找医生，打官司找律师。心里难受，打 ${lines(prov).heart[0]}，有人听你说。`;
