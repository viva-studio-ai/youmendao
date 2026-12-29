# 怎么一起改

第一次来先看 [README.md](README.md)。这里写给想改代码、改句子的人，也写给帮忙写代码的程序。

「有门道」是手机上打开就能用的网页，用的人不懂术数，一打开就要看到一句大白话答案。

- **打麻将**：选日期、时段、城市，回答能不能去、为什么、哪个时间段好、会是什么情况、坐哪里、穿什么、非去不可怎么办。
- **问件事**：分求财、感情、工作三类，先点哪一类、哪种情况，用问的那一刻起课，回答行不行、为什么、会是什么情况、怎么做更好、什么时候再看。

## 做事的原则

**照实说**

- 准不准没有验证过，答案第一屏就写明，不许挪到看不见的地方。
- 不说「必赢」「一定成」，说好也要留余地。不劝人下注，不劝人投钱。
- 每句判断要能查到出处，或者标明没有出处。不编规则补空白。
- 没试过的写「没试过」。

**结论怎么来**

- 古书说法打架时，先听《六壬直指御定》里的那一条；打麻将时别的依据明显相反，降为「有赢有输」。
- 坐哪里用孤虚法（坐孤向虚）。穿什么没有直接的古籍依据，照给，标明「图个彩头」。
- 页面不出现六壬术语，出处收在「为什么这么说」里。
- 答案在起课时锁定，事后只点结果；「有赢有输」「一半一半」单独统计；满 30 次才显示说中几次。
- 问件事同一天、同一类、同一种情况，只给一份答案。记录跟打麻将分开放、分开算。
- 问件事不收用户写的字：程序读不懂，收了反倒让人以为看懂了。看病、怀孕、打官司的事不答；想不开、有人伤害的，填写页上点进去就有当地电话。

**隐私和来源**

- 全在浏览器里算，不要服务器，不连外网，不接 AI，不要账号。记录只存在用户自己的手机里，用户可以自己存一份、读回来。
- 仓库里不放真人的姓名、出生资料、对局记录。例子用编造的。
- 没有授权的现代讲义、白话译文一律不用。用了别人的东西，写进 [THIRD_PARTY.md](THIRD_PARTY.md)。

**代码**

- 用原生 ES 模块，能不加依赖就不加。要加就固定版本，许可证要允许公开。
- 打成一个文件夹，放到任何静态网站上都能打开。
- 界面用 `web/` 里这一套（老屋的门），样子和理由见 [docs/设计说明.md](docs/设计说明.md)。

## 目录和接口

| 目录 | 放什么 |
|---|---|
| `web/` | 网页 |
| `src/pan/` | 排盘，只管算 |
| `src/answer/` | 把盘说成人话 |
| `data/` | 断语数据和城市表 |
| `tests/` | 测试 |
| `tools/` | 打包、裁字体、断行、画图的脚本 |
| `docs/` | 怎么算、怎么下结论、页面怎么做的 |

- `src/pan/index.js`：只管算。`export function paiPan({date:'YYYY-MM-DD', startMin, endMin, lng, lat})` 返回按时间排好的数组，每段 `{startMin, endMin, shiZhi, riGanZhi, ju, zhouYe, siKe, sanChuan:[{zhi, liuQin, tianJiang, kong}], xunKong:[], gu:[], xu:[]}`。startMin、endMin 是北京时间从 0 点起的分钟数，时辰按真太阳时切，结束可以过半夜（大于 1440）。
  - `lng` 东经度数，必填，70 到 140。`lat` 北纬度数，可选，0 到 55，超出都抛 `RangeError`。`lat` 给了，寅、酉、戌三个时辰按太阳在不在地平线上分昼夜；不给，一律卯到申算昼、其余算夜。`data/cities.json` 两个都有，页面都传。
  - 一个时辰可能有两段：时辰中间日出日落，或者换了月将，就在那一分钟切开，两段 `shiZhi` 相同。不要假定一个时辰只有一段。
  - 取值：`ju` 是 1 到 12 的数字，跟《六壬直指御定》的「第几局」一致；`zhouYe` 是「昼」或「夜」；`siKe` 是四个 `{shang, xia, tianJiang}`，一课到四课；`liuQin` 是父母、兄弟、子孙、妻财、官鬼；`tianJiang` 是贵人、螣蛇、朱雀、六合、勾陈、青龙、天空、白虎、太常、玄武、太阴、天后；`kong` 是真假，指落没落日旬空亡；`xunKong` 是日旬空亡的两个地支；`gu`、`xu` 各是两个地支，按时辰的旬取。
- `src/answer/index.js`：只管说人话。`export function majiangAnswer(pan, input)` 返回 `{verdict:'go'|'half'|'no', headline, sub, why, slots:[{startMin, endMin, level:'good'|'mixed'|'bad', label}], happen:[], seat:{sit, face, note}, wear:{colors:[], note}, fallback:{title, text}, sources:[{book, quote, forWhat}]}`。
  - `seat` 可以带 `then:[{startMin, sit, face}]`，表示中途从哪一刻起换座，最多一次。`sit`、`face` 用八个方向词：东、南、西、北、东南、东北、西南、西北。座位是斜方向时另有 `square`，一句「桌子正着摆的话坐哪边」，页面放在座位图下面。`seat` 和 `wear` 可以是 `null`。
- `src/answer/wenshi.js`：`export function wenshiAnswer(pan, input)`。`pan` 是 `paiPan` 排出来的那一段，`input` 是 `{kind:'cai'|'qing'|'gong', stage, sex:'m'|'f'|null, ref:true|false|null, date, minute}`，`stage` 的取值见 `web/三类.js`。返回 `{verdict:'go'|'half'|'no', headline, sub, notice, why, happen:[], advice:{title, text}, again, sources:[{book, quote, forWhat}]}`，`headline` 逗号前是「合适」「一半一半」「不合适」。
- `src/answer/time.js`：`export function fmtTime(min)`，把分钟数写成人话的钟点，页面和答案共用。
- `data/cities.json`：`[{name:'杭州', prov:'浙江', lng, lat}]`，`name` 不带「市」字，直辖市和港澳台的 `prov` 照常填。

`data/` 里的断语改了以后，跑一次 `node data/转成模块.mjs`，网页用的是它生成的 `src/answer/zhiduan.js` 和 `src/answer/wenshi-data.js`。

## 怎么跑测试

```sh
node tools/预览.mjs            # 边改边看
node --test tests/web/*.test.mjs tests/answer/*.test.mjs tests/pan/*.test.mjs tests/ask/*.test.mjs
```

改了页面文字或答案的句子，先做两件事，不然测试会报错：

```sh
node tools/断词/生成词表.mjs     # 列出还没标断行的长句，标在 tools/断词/断句.txt 里再跑一次
python3 tools/字体/裁字体.py     # 重裁字体，要先装 fonttools 和 brotli，并下载三个原字体，见文件开头
```

开浏览器走一遍的四项测试，装法和命令在 [README.md](README.md) 的「想改代码」一节，chromium 和 webkit 都要过。手机上（390 宽、844 高）整页不超过 3 屏。

## 交上来之前

- 上面的测试全过。
- 改了规则的，把 `docs/` 里对应的说明一起改。
- 说清改了什么、为什么，哪些没试过。
