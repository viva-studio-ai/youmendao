// 从 Wikidata（CC0）取全国地级行政区、直辖市、港澳台的经纬度，写成 data/cities.json。
// 用法：node tools/城市表.mjs   要连外网，只在更新城市表时跑，网页本身用不到。
import fs from 'node:fs';

const ask = async q => {
  const r = await fetch('https://query.wikidata.org/sparql?query=' + encodeURIComponent(q), {
    headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'open-data-script/1.0' }, signal: AbortSignal.timeout(55000) });
  if (!r.ok) throw new Error('Wikidata 返回 ' + r.status);
  return (await r.json()).results.bindings.map(b => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])));
};
const point = s => { const [lng, lat] = s.match(/-?[\d.]+/g).map(n => Math.round(n * 100) / 100); return { lng, lat }; };

const PROV = { 11: '北京', 12: '天津', 13: '河北', 14: '山西', 15: '内蒙古', 21: '辽宁', 22: '吉林', 23: '黑龙江', 31: '上海', 32: '江苏', 33: '浙江',
  34: '安徽', 35: '福建', 36: '江西', 37: '山东', 41: '河南', 42: '湖北', 43: '湖南', 44: '广东', 45: '广西', 46: '海南', 50: '重庆', 51: '四川',
  52: '贵州', 53: '云南', 54: '西藏', 61: '陕西', 62: '甘肃', 63: '青海', 64: '宁夏', 65: '新疆', 81: '香港', 82: '澳门' };
const WHOLE = ['11', '12', '31', '50', '81', '82'];          // 本身就是一座城市
// 自治州的叫法不能靠去掉尾巴得到，逐个写。青海的海南州留「州」字，免得和海南省混
const ZHOU = { 2224: '延边', 4228: '恩施', 4331: '湘西', 5132: '阿坝', 5133: '甘孜', 5134: '凉山', 5223: '黔西南', 5226: '黔东南', 5227: '黔南',
  5323: '楚雄', 5325: '红河', 5326: '文山', 5328: '西双版纳', 5329: '大理', 5331: '德宏', 5333: '怒江', 5334: '迪庆', 6229: '临夏', 6230: '甘南',
  6322: '海北', 6323: '黄南', 6325: '海南州', 6326: '果洛', 6327: '玉树', 6328: '海西', 6523: '昌吉', 6527: '博尔塔拉', 6528: '巴音郭楞',
  6530: '克孜勒苏', 6540: '伊犁' };
// 条目没有坐标，或者标在辖区中间、离城里太远的，改用市府（行署）所在区县的坐标
const SEAT = { 1506: '康巴什区', 2327: '加格达奇区', 3208: '清江浦区', 5405: '乃东区', 6212: '武都区', 6302: '乐都区' };
// 台湾 22 个县市：显示的名字 → 取坐标的条目（县用县治）
const TAIWAN = { 台北: '臺北市', 新北: '新北市', 桃园: '桃園市', 台中: '台中市', 台南: '臺南市', 高雄: '高雄市', 基隆: '基隆市', 新竹: '新竹市',
  嘉义: '嘉義市', 新竹县: '竹北市', 苗栗: '苗栗市', 彰化: '彰化市', 南投: '南投市', 云林: '斗六市', 嘉义县: '太保市', 屏东: '屏東市', 宜兰: '宜蘭市',
  花莲: '花蓮市', 台东: '臺東市', 澎湖: '馬公市', 金门: '金門縣', 马祖: '連江縣' };

const names = [...Object.values(SEAT), ...Object.values(TAIWAN)].map(n => `"${n}"@zh`).join(' ');
const [main, extra] = await Promise.all([
  ask(`SELECT ?code ?zh ?hans ?p WHERE { ?i wdt:P442 ?code. FILTER(REGEX(?code, "^[0-9]{2}( [0-9]{2})?$"))
    FILTER NOT EXISTS { ?i wdt:P576 ?gone } OPTIONAL { ?i wdt:P625 ?p } OPTIONAL { ?i rdfs:label ?zh FILTER(LANG(?zh) = "zh") }
    OPTIONAL { ?i rdfs:label ?hans FILTER(LANG(?hans) = "zh-hans") } }`),
  ask(`SELECT ?i ?name ?p WHERE { VALUES ?name { ${names} } ?i rdfs:label ?name; wdt:P625 ?p; wdt:P17 ?c. VALUES ?c { wd:Q148 wd:Q865 } }`),
]);
// 同名条目取编号最小的，那是城市本身，不是选区之类
const spot = {};
extra.sort((a, b) => a.i.split('/Q')[1] - b.i.split('/Q')[1]).forEach(x => { spot[x.name] ??= point(x.p); });

const seen = new Map();
for (const { code: raw, zh, hans, p } of main.sort((a, b) => a.code < b.code ? -1 : 1)) {
  const code = raw.replace(' ', ''), prov = PROV[code.slice(0, 2)];
  if (!prov || (code.length === 2 && !WHOLE.includes(code)) || code === '1331' || seen.has(code)) continue;   // 1331 雄安新区，不是地级市
  const name = code.length === 2 ? prov : ZHOU[code] ?? (hans ?? zh).replace(/(市|盟|地区)$/, '');
  const at = SEAT[code] ? spot[SEAT[code]] : p && point(p);
  if (!at) throw new Error('没有坐标：' + name);
  seen.set(code, { name, prov, ...at });
}
const list = [...seen].sort(([a], [b]) => (a.length - b.length) || a.localeCompare(b)).map(([, c]) => c);
for (const [name, from] of Object.entries(TAIWAN)) {
  if (!spot[from]) throw new Error('没有坐标：' + name);
  list.push({ name, prov: '台湾', ...spot[from] });
}
fs.writeFileSync(new URL('../data/cities.json', import.meta.url), '[\n' + list.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(`写了 ${list.length} 个`);
