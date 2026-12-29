// 只看出来的话，不看程序内部的标记：给每句话定口气，再看同一段时间前后说的是不是一回事。
import { fmtTime } from '../../src/answer/time.js';

// 说输赢的六种口气，前面的先认。规则认不准的那些，读过以后一句一句标在 BY_HAND 里
const LINE = [
  ['平手', /两边都没占|谁(也|都)没(赢|占)|打平|平手|不输不赢/],
  ['两头', /有赢有输|有输有赢|说不准|一半一半|没个准$|能不能赢|不太牢靠|不是全没机会|也有机会赢一点|输赢(由|都不大|来回)|赢赢输输|会输一些|赢输各|赢一(阵|把)输一(阵|把)|顺一阵|有来有不来|有几把(能赢|看着大)|不如晚上|才好赢|现钱|小输小赢|大进大出|进出|手里还是那些钱|两头平平/],
  ['赢不到', /^看着(能赢|有|多|满桌|热闹|机会)[^。]*(落空|落不到|赢不到|难赢|不到手|不好赢|越亏)|本钱都|赢不到，还惹|一场空|开头赢不到/],
  ['能赢一点', /能赢(一点|薄薄|的很少|也很薄)|赢得(很少|薄|不多$|少$|还少|费劲|辛苦|很薄|不容易|不安稳|安稳|不太)|只能赢|小赢|赚头(很?薄|很小|不大|薄)|没多大赚头|赢是赢|落手就少|(?<!看着)(能赢|赢得到|赢到手|赢到|帮你赢|有得赢|赢了|很顺|赢得(多|痛快)|容易见钱|进账|送钱|前几把顺)[^。]*(但|可|只是|就是|就怕|防着|看好|怕又|怕惹|怕有|要看|小心|晚了|拖|输(掉|回去|出去)|由不得|却|也来|会卡|要费|心里|美中|不圆满|提心|拿多了|麻烦|硬要|追着|看紧|出去的)|(但|可|才|也要|会|倒也|好在)[^。]*(能赢|赢得到|赢到手|有人帮)|还赢不到手|守不住|来得(晚|慢)|没有大赢|难有大牌|兴许|平平常常|破财的时候|会有破费|硬(撑|等|要赢)|不顺当|走走再打/],
  ['惹事', /惹(祸|麻烦|事)|出事|出岔子|别碰|别去碰|不碰|吵起来|不是赢钱的时候|怕谈钱|伤着|吃亏$|就有麻烦|变成麻烦|也跟着来|也是麻烦|闹出事|不踏实$|不太平/],
  ['留不住', /留不住|吐|还回去|又(会|要)?(输|丢|花)|(也|是)没了|没了$|马上|转眼|转头|都?输回去|送给别人|替别人花|又出去|越打越少|翻回去|最后亏|也要丢|一点甜头|没剩多少|赔本$|赢得少输得多|出去得多|出去的多|回到家|钱留不住|补不上前面|不够填|当不得真/],
  ['赢不到', /(?<!能)赢不|(难|不好|不容易|没什么|没有|找不[^，]*|看不[^，]*|一点|哪|别想|别想着|顾不上|别硬去)赢|想赢[^，]*(亏|不到|落空)|硬去赢|去赢又险|赢面都没有|没有?赢面|不出赢面|没赚头|赚头，见|没什么赚头|看不出有什么赚头|(没|没有|没什么|没有实在)好处|没什么指望|别抱指望|落空|落不|轮不到|不到手|到不了手|抓不着|够不着|没进账|难开张|不开张|不容易见钱|都不见钱|见不着|差(一|那么一)(口气|步|点)|往外(掏|漏|输|丢)|亏|折|破财|白(跑|费|忙|担|打)|打也没用|没你?的份|没一份|不去也罢|不如不去|不去最好|不值得|两手空空|凑不齐|不顺手|急也没用|总不来|等不来|别人手里|伸手就没|半天没动静|牌不顺|不往你这边来|手气不在|只有输|被人抢走|填不上|不划算|越容易输|反而输|搭进去更多|两边都没|不会有|反倒没有|不好$|不好拿|防着输钱|别去打|进不了自己兜里/],
  ['能赢', /赢|送钱|给你送|钱肯|进账|赚头|顺|见钱|有钱进来|转到你|手气(正|很|最|向着)|到手|攒|女牌友|让着你|当中那阵来$/],
];
const BY_HAND = {
  能赢: ['有指望多赢些', '有指望多赢些，拿的时候要有数', '不用硬追，有指望赢', '不用硬追，赢面在你这边', '顺着打有指望赢，不用硬追', '顺着打有指望赢，别硬追', '手气活，不用硬追也有指望赢', '有赚头，中间有点小惊小怕', '见了钱早点收，别拖', '开头紧一点，后面松快', '有指望赢，只是没看着那么多', '就算赢，也是不声不响的', '有指望赢，就是桌上话多，少说两句', '每把赢得不多，凑起来还行', '好机会来得快，走得也快', '早去晚去差不多，打够了就走', '有人让着你，别得意', '场面不热闹，手气倒像是顺的', '开头平平，后面比前面顺', '手顺也别贪，够了就走', '别的指不上，赢钱倒有指望', '该你赢的那份，有指望到手', '打到当中手气旺些', '这几个钟头手气像是不错，打够就回'],
  能赢一点: ['小打小闹还行，别贪大', '有一点赢头，别贪', '小的能赢一点，大的没有', '要费点力，能赢到', '照老样子打要吃亏，换个打法能赢', '有人给你送钱，也有人来分', '赢得轻松，输出去也容易', '能赢女牌友一点钱，怕留后患', '满桌是钱，老有风波，赢不安稳', '好牌来得快，去得也快', '赢是容易，输回去也快', '去远点打才有，出大力赢小钱', '赢的和输的差不多', '输多赢少，碰上年轻牌友还好些', '输了又赢，赢了又输，来回倒', '这边赢进来，那边输出去', '大的留不住，该你赢的那点能到手', '能赢，看好自己的钱', '有人让着你，也有人来争', '赢了又输，来来去去剩不多',
    '费老大劲赢一点，旺不起来', '快打快收能赢，拖久了伤自己', '看准了赶快赢，别舍不得走', '有得赢，赢着很险', '赢里有输，输里有赢', '要出大力，才赢一点', '有本事的人带着，能赚一点', '送上门的能赢，追着要就不行', '仗着势头能赢，也容易全吐出来', '钱来来去去，一直在桌上转', '先见钱，拖久了要吐回去',
    '一贪心就要往回吐', '顺着来还行，硬追要吃亏', '有顺的时候，也有背的时候', '说不上好也说不上坏，小打就行', '赢的钱不好留，转手又出去一些', '桌上容易争起来，少说两句', '容易拌嘴，少说两句', '打着打着容易心慌', '有人帮衬，也别全指望', '小打小闹反而顺手', '钱来得晚，也来得少，别硬等', '开头没什么，后面也只有一点', '看着能赢，小心落个空', '有人送钱，拿多了怕惹事，别贪', '有得赢，但要看紧，防人动手脚'],
  赢不到: ['这回没有你的份', '抢的人多，防着输钱', '最后一场空，还要防着惹麻烦', '越打本钱越少', '场面看着大，到自己手里反倒没有', '钱在险处，不好赢', '不好赢，翻来翻去没个准'],
  惹事: ['桌上容易争起来，坐着不踏实', '不见得能赢，赢了也是麻烦', '硬去赢，自己要吃亏', '硬去赢，要惹祸', '不顺，硬赢惹麻烦', '不打就是赚，硬赢惹麻烦'],
  留不住: ['赢到手的又会输出去', '就算赢了，马上又输掉', '赢了也要输回去', '钱来得不踏实，弄不好还赔本', '赢不到什么，有一点也留不住', '难赢，赢一点也要丢', '桌上赢一点，回到家就花光，留不住', '开头有点赢头，最后都输回去', '不好赢，赢了也马上花掉', '钱进来得少，出去得多', '进来的少，出去的多，别去了', '赢一点也留不住，别去了'],
};
const HAND = Object.fromEntries(Object.entries(BY_HAND).flatMap(([t, xs]) => xs.map(x => [x, t])));
const GROUP = { 平手: 'mixed', 能赢: 'good', 两头: 'mixed', 能赢一点: 'mixed', 赢不到: 'bad', 留不住: 'bad', 惹事: 'bad' };
export const lineTone = t => HAND[t] ?? LINE.find(([, re]) => re.test(t))?.[0] ?? null;
export const toneLevel = t => GROUP[t];

// 说该怎么打的口气
const SMALL = /小点打|打小|手放慢|手紧|小打|往大了打|少打几圈|稳着打|恋战|就收，|收好|小赢就收|顺两把|慢慢来|别贪/;
const REST = /歇|别打|别去(?!早)|别碰|别(硬)?坐|别上桌|别当真/;
const WIN = /赢面(大|最大|才)|手气好|手气才|好时候|是好的|才是时候|才好|能打/;
const STOP = /就收|收好|就走|恋战|送回去|歇一歇/;
const LOSE = /不顺|赢不到|往外掏|后面都|就紧了/;
const WEAK = /差一些|松一|好一点|好些|还行/;

function scopes(sentence, slots, main) {
  // 句子里先出现的钟点定出主角，「前面、后面、别的时候」都相对它
  const at = {}; for (const s of slots) { at[fmtTime(s.startMin)] = s.startMin; at[fmtTime(s.endMin)] = s.endMin; }
  const T = '(\\d+点(?:一刻|三刻|半)?)', pick = (a, b) => slots.filter(s => s.startMin >= a && s.endMin <= b);
  const ref = c => {
    const got = [];                       // 一句里可以并排报几段
    let r = c.replace(new RegExp(`${T}到${T}`, 'g'), (_, a, b) => (got.push(...pick(at[a], at[b])), ''));
    r = r.replace(new RegExp(`${T}以前|只到${T}`, 'g'), (_, a, b) => (got.push(...pick(-1, at[a ?? b])), ''));
    r.replace(new RegExp(`${T}(?:以后|再|才)`, 'g'), (_, a) => (got.push(...pick(at[a], 1e9)), ''));
    return got.length ? got : null;
  };
  const label = { '「别打」': 'bad', '「有赢有输」': 'mixed' };
  const clauses = sentence.split('，'), hero = clauses.map(ref).find(Boolean) ?? main;
  const before = slots.filter(s => s.endMin <= hero[0]?.startMin), after = slots.filter(s => s.startMin >= hero.at(-1)?.endMin), others = slots.filter(s => !hero.includes(s));
  let cur = slots.length === 1 ? slots : null;
  return clauses.flatMap(c => {
    const own = ref(c);
    const tag = Object.keys(label).find(k => c.includes(k));
    if (tag) return [{ c: c.replace(tag, ''), s: slots.filter(s => s.level === label[tag]) }];
    if (own) cur = own;
    else if (/过了就收|打完就走|到点就走/.test(c)) return [{ c: '歇', s: after }];
    else if (/别的时候|其余/.test(c)) cur = others;
    else if (/前后/.test(c)) cur = others;
    else if (/前面/.test(c)) cur = before;
    else if (/后面|坐久了/.test(c)) cur = after;
    else if (/中间/.test(c)) cur = slots.slice(1, -1).filter(s => s.level !== main[0].level);
    const more = /再上桌|再坐下/.test(c) && own ? [{ c: '歇', s: before }] : [];
    return cur ? [{ c, s: cur }, ...more] : more;
  });
}

/** 找出一份答案里前后打架的地方，没有就是空的 */
export function clashes(a) {
  const { slots } = a, bad = [], add = (why, text) => bad.push(`${why}：${text}`);
  const R = { bad: 0, mixed: 1, good: 2 }, top = Math.max(...slots.map(s => R[s.level])), main = [slots.filter(s => R[s.level] === top).sort((x, y) => (y.endMin - y.startMin) - (x.endMin - x.startMin))[0]];
  // 一、怎么打：别打的不说小点打、不说能赢；能打的不说歇；有赢有输的不说歇
  const advise = (text, stuck) => {
    for (const st of text.split('。').filter(Boolean)) {
      if (/输完就走|输到了就起身|先停一两把/.test(st)) continue;
      if (st.includes('实在走不开') && stuck) continue;
      if (/^只打/.test(st)) { const m = scopes(st.slice(2), slots, main).flatMap(x => x.s); if (st.includes('或者') ? false : m.some(s => s.level === 'bad')) add('叫人去打别打的时段', st); continue; }
      for (const { c, s } of scopes(st, slots, main)) for (const x of s) {
        if (x.level === 'mixed' && STOP.test(c) && slots.some(y => y.level === 'good' && y.startMin >= x.endMin)) add('后面还有好时候，前面却叫人收', st);
        if (x.level === 'bad' && SMALL.test(c)) add('别打的时段说小点打', st);
        else if (x.level === 'bad' && WEAK.test(c)) add('别打的时段说还行', st);
        else if (x.level === 'mixed' && REST.test(c)) add('有赢有输的时段说歇着', st);
        else if (x.level === 'good' && (REST.test(c) || SMALL.test(c) || LOSE.test(c))) add('能打的时段说别打', st);
        else if (x.level === 'mixed' && LOSE.test(c)) add('有赢有输的时段说不顺', st);
        else if (x.level === 'bad' && WIN.test(c) && !/太短|别当真|没这么好/.test(c) && !s.some(y => y.level === 'good')) add('别打的时段说赢面', st);
      }
    }
  };
  if (/零碎|零零碎碎/.test(a.sub) && slots.some(s => R[s.level] === top && s.endMin - s.startMin >= 60)) add('说零碎，可有一段够一小时', a.sub);
  if (slots.length > 1) advise(a.sub, false);
  advise(a.fallback.text, true);
  // 第一屏在时间条上面，不能提时间条上的标记
  for (const t of [a.headline ?? '', a.sub, a.why]) if (/标|「/.test(t)) add('时间条还没出现就提标记', t);
  // 二、整场不合适，不配听着像能赢的话
  if (a.verdict === 'no') for (const t of [a.sub, a.fallback.text, ...a.happen, a.why]) if (/收好|见好就收|就收|守[^，。]{0,4}本钱|保住本/.test(t)) add('不合适却像能赢', t);
  // 三、同一段的为什么、会是什么情况、那行大字，口气一致
  const said = slots.map(() => []);
  const lines = [...a.why.split('。'), ...a.happen.flatMap(h => h.split('。'))].filter(Boolean);
  if (slots.length === 1) lines.push(a.sub.replace('。', ''));
  for (const l of lines) {
    let m, i = 0, t = l;
    if (slots.length > 1) {
      m = /^(?:早上|中午|下午|晚上|半夜|凌晨)?(\d+点(?:一刻|三刻|半)?)(以前|以后|到[^，\d]*\d+点(?:一刻|三刻|半)?|那段)，?/.exec(l);
      if (!m) { add('没说是哪一段', l); continue; }
      t = l.slice(m[0].length);
      i = m[2] === '以前' ? 0 : m[2] === '以后' ? slots.length - 1 : slots.findIndex(s => fmtTime(s.startMin) === m[1]);
      if (m[2] === '那段') add('时间没头没尾', l);
    }
    const tone = lineTone(t);
    if (!tone) { said[i].push(['认不出', t]); continue; }
    if (toneLevel(tone) !== slots[i].level) add(`标${slots[i].label}，话像${tone}`, l);
    said[i].push([tone, t]);
  }
  said.forEach((x, i) => { if (slots[i].level === 'bad' && new Set(x.map(y => y[0]).filter(y => y !== '认不出')).size > 1) add('同一段两种说法', x.map(y => y[1]).join(' ／ ')); });
  return [...new Set(bad)];
}
