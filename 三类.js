// 问件事分三类，每类几种情况。英文名是跟 src/answer/wenshi.js 说好的，别改
export const KIND = {
  cai: { name: '求财', stage: { debt: '把钱要回来', biz: '做生意、合伙', other: '别的进账' } },
  qing: { name: '感情', stage: { pre: '还没在一起', dating: '正在谈', marry: '准备结婚', split: '闹矛盾、分开了' } },
  gong: { name: '工作', stage: { find: '找新工作', up: '想往上走', keep: '想留住现在的' } },
};
export const stageText = r => `${KIND[r.kind].name}，${KIND[r.kind].stage[r.stage]}`;
