// 编造的问事答案，只在没合并时预览和测试页面用。网址里加 ?wen=名字 选一份，不加就按类给
const cite = (book, quote, forWhat) => ({ book, quote, forWhat });
const src = [cite('六壬直指御定', '可得贵人之财', '行不行'), cite('没有出处', '', '什么时候再看，是我们归纳的，书里没有')];
const go = {
  verdict: 'go', headline: '合适，可以往前走', sub: '这件事现在顺，该谈的可以谈。', notice: null,
  why: '眼下帮忙的人多，对方也有这个意思，事情往你这边靠。', happen: ['开头有点慢，谈开了就快。', '中间会有人来搭把手。'],
  advice: { title: '怎么做更好', text: '话先说清楚，钱怎么分写在纸上，再动手。' }, again: '谈妥了，或者对方变了主意，再来问一次。', sources: src,
};
const half = {
  verdict: 'half', headline: '一半一半，先别急', sub: '有机会，也有卡住的地方。', notice: '书里讲的是求官，没讲换工作，这里拿来做个参考。',
  why: '有人愿意拉你一把，可位子还没空出来。', happen: ['消息来得慢，中间会断一阵。'],
  advice: { title: '怎么做更好', text: '手上的事先做稳，多跟说得上话的人走动。' }, again: '等有了准信再问。', sources: src,
};
const no = {
  verdict: 'no', headline: '不合适，先别定', sub: '这件事现在不顺，硬往前推，卡住的地方会更多。', notice: null,
  why: '阻力还多，两边都还没拿定主意。', happen: ['容易反反复复，今天说好，明天又犹豫。', '麻烦多半从小事、从身边人的话里起来。'],
  advice: { title: '不顺的时候怎么办', text: '别赶着见家长、领证。先把最放心不下的那件事当面谈清楚，看清了再决定。' }, again: '等事情有了新变化，再来问一次。同一件事别一天问好几遍。', sources: src,
};
const split = { ...no, headline: '不合适，先放一放', notice: '书里没讲闹矛盾、分开了怎么办，只讲成不成亲。下面拿那一条来参考，别当准话。' };
const long = { ...half, headline: '一半一半，得有人从中说话', sub: '机会是有，可要等人家先松口，急也没用。', notice: '书里讲的是求官，没讲找新工作。沾边的只有求人推荐这一条，拿来做个参考，别当准话。',
  why: '有人愿意拉你一把，可位子还没空出来。对方也还在看别人，一时半会儿定不下来。', happen: ['消息来得慢，中间会断一阵，别以为没戏了。', '到后头会突然催你，得提前把东西备好。', '有人在背后说闲话，别往心里去。'],
  advice: { title: '怎么做更好', text: '手上的事先做稳，别裸辞。把做过的事写成一张纸，托说得上话的人递过去。约好了面谈，头一天把问题过一遍。' }, sources: [...src, cite('六壬大全', '末传午加申，助其初传之戌土而作甲干之财者，凡占值此，必暗有人以财相助也。如占博奕，宜此末助初为财者作例。', '为什么')] };
const bare = { verdict: 'go', headline: '合适，去吧', sub: '', notice: null, why: '眼下顺。', happen: [], advice: null, again: '', sources: [] };
export const wen = { go, half, no, split, long, bare };
export const wenshiAnswer = (pan, input) => (globalThis.__wen = { pan, input }) && (wen[globalThis.location && new URLSearchParams(location.search).get('wen')] ?? (input.stage === 'split' ? split : { cai: go, gong: half, qing: no }[input.kind]));
