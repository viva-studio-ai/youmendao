// 编造的答案，只在没合并时预览和测试页面用。网址里加 ?yang=名字 选一份
const S = (startMin, endMin, level, label) => ({ startMin, endMin, level, label });
const src = [
  { book: '奇门遁甲秘笈大全', quote: '孤上坐者胜，虚上坐者负', forWhat: '坐哪里' },
  { book: '六壬直指御定', quote: '必有所得，必有所失', forWhat: '3点半到5点半有赢有输' },
  { book: '', quote: '', forWhat: '穿什么：没有查到出处，图个彩头' },
];
const go = {
  verdict: 'go', headline: '能去，但别去早了', sub: '5点半以后再上桌，赢面才像样。',
  why: '下午那段钱留不住，赢的抵不过输的。傍晚以后转好，有人给你送钱。',
  slots: [S(780, 930, 'bad', '别打'), S(930, 1050, 'mixed', '有赢有输'), S(1050, 1260, 'good', '最好')],
  happen: ['3点半那段开头容易见钱，但守不住。', '7点半以后钱来得晚，前面没起色别急。'],
  seat: { sit: '东南', face: '西北', note: '整场不用换。', square: '桌子正着摆的话，坐东边或南边都行。' }, wear: { colors: ['黑', '深蓝'], note: '图个彩头' },
  fallback: { title: '要是非得早去怎么办', text: '照样坐东南角。3点半那段一见钱就收，别恋战。' }, sources: src,
};
const half = {
  verdict: 'half', headline: '一半一半，见好就收', sub: '能赢也能输，去了别打太久。',
  why: '钱会来，也会走。前面到手的，后面多半要吐出来一些。',
  slots: [S(1140, 1260, 'mixed', '有赢有输'), S(1260, 1380, 'good', '好一些')],
  happen: ['一开始手气不差，中间会卡住。', '有人情面上的钱要往外掏。'],
  seat: { sit: '东', face: '西', note: '' }, wear: { colors: ['红'], note: '' },
  fallback: { title: '去了怎么打', text: '先定好打几圈，赢了就走，输到数就停。' }, sources: src,
};
const no = {
  verdict: 'no', headline: '别去，这场难赢', sub: '从头到尾都是往外掏钱的样子。',
  why: '钱不在你这边，坐得越久，漏得越多。',
  slots: [S(780, 900, 'bad', '别打'), S(900, 1020, 'bad', '难见钱'), S(1020, 1080, 'bad', '别打')],
  happen: ['牌面看着有，最后总差一口气。'],
  seat: { sit: '北', face: '南', note: '整场不用换。' }, wear: { colors: ['白', '金'], note: '' },
  fallback: { title: '非去不可怎么办', text: '打小一点，早点回家。坐北边，脸朝南。' }, sources: src,
};
const L = ['bad', 'mixed', 'good', 'good', 'bad', 'mixed', 'mixed', 'good'], N = { bad: '别打', mixed: '有赢有输', good: '最好' };
const eight = { ...go, headline: '能去，挑着时候打', sub: '中午和晚上那两段最好，别的时候歇一歇。', slots: L.map((l, i) => S(540 + i * 105, 645 + i * 105, l, N[l])),
  happen: ['早上那段坐下就容易往外掏钱。', '中午手气上来，能赢就赢。', '夜里最后一段还能再赢一点，见好就收。'] };
const night = { ...half, headline: '有赢有输，早点散', slots: [S(1260, 1365, 'good', '最好'), S(1365, 1485, 'mixed', '有赢有输'), S(1485, 1605, 'bad', '别打'), S(1605, 1680, 'bad', '别打')],
  seat: { sit: '西南', face: '东北', note: '', square: '桌子正着摆的话，先坐西边或南边都行。', then: [{ startMin: 1485, sit: '西', face: '东' }] } };
const bare = { verdict: 'no', headline: '今天不合适', sub: '', why: '钱不在你这边。', slots: [S(780, 840, 'bad', '别打')], happen: [], seat: null, wear: null, fallback: null, sources: [] };
const longer = { ...half, headline: '要去可以，赢了钱就赶紧走', sub: '晚上十一点以后手气往下走，那之前散场最稳当。', why: '前半场有人给你送钱，后半场钱要往外走，赢来的守不住，拖得越晚越吃亏。', wear: { colors: ['黄', '棕', '绿'], note: '图个彩头，书里没有直接写打牌穿什么。' } };
const seat = (sit, face) => ({ ...go, seat: { sit, face, note: '整场不用换。' } });
export const samples = { go, half, no, eight, night, bare, longer,
  dong: seat('东', '西'), dongnan: go, nan: seat('南', '北'), xinan: seat('西南', '东北'), xi: seat('西', '东'), xibei: seat('西北', '东南'), bei: seat('北', '南'), dongbei: seat('东北', '西南') };
export const majiangAnswer = (pan, input) => (globalThis.__asked = { pan, input }) && ( samples[globalThis.location && new URLSearchParams(location.search).get('yang')] ?? go);
