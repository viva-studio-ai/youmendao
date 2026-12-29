# 有门道

去不去，行不行，推门看看。

手机上打开就能用的小网页。想去打麻将，或者心里有件事拿不准，点几下，它照古书的说法，用大白话给你一句：能去、不合适，还是一半一半，再说说为什么。

<table>
<tr>
<td><img src="docs/截图/首页.jpg" width="250" alt="首页：一红一蓝两扇门，红门打麻将，蓝门问件事"></td>
<td><img src="docs/截图/麻将.jpg" width="250" alt="打麻将的答案：不合适，这场先别去，门关着"></td>
<td><img src="docs/截图/问事.jpg" width="250" alt="问件事的答案：合适，可以去试，门开着"></td>
</tr>
<tr><td align="center">两扇门，两种问法</td><td align="center">不合适，门关着</td><td align="center">合适，门开着</td></tr>
</table>

图里的日期和城市都是随便编的。

## 先说清楚

- **这是古书的说法，准不准没有验证过。**
- 问件事里，有的盘书上没有直接的话，就用另一套古法来断。拿两套都有话说的盘对过：**方向一致的占 39.5%，乱猜也有 35.5%**，只强一点点。这只说明两套说法像不像，不说明准不准。
- **不能当投钱、赌钱、看病、打官司的依据。** 看病、怀孕、打官司的事它也不答。
- 想不开，或者有人伤害你，别在这里找答案。「问件事」的填写页上有当地的求助电话，直接打。

## 怎么用

打开 <https://viva-studio-ai.github.io/youmendao/> 就能用。

**打麻将**，点红门：

1. 选哪天、几点到几点、在哪个城市。
2. 看答案：能不能去、哪段时间好、会是什么情况、坐哪里、穿什么、非去不可怎么办。
3. 打完回来点一下赢了、输了还是打平。

**问件事**，点蓝门：

1. 选求财、感情还是工作，再选是哪种情况。
2. 看答案：行不行、为什么、怎么做更好、什么时候再看。同一件事一天只给一个答案。
3. 有结果了，回来点说中了没有。

每个答案底下都有「为什么这么说」，点开能看到是哪本书、哪句原文。书上没有、我们自己归纳的，也会写明。

点过的结果满 30 次，才告诉你它说中了几次。

**记录只存在你自己的手机里**，不用注册，不上传，算的时候也不连网。清浏览器会把记录清掉，苹果手机一个星期没点过也可能自己清，所以记录页有「存一份」和「读回来」。

## 在自己电脑上打开

要先装 [Node.js](https://nodejs.org/) 20.12 以上（我们用 26 跑的，更老的没试过）和 Python 3，不用装别的包。

```sh
git clone https://github.com/viva-studio-ai/youmendao.git
cd youmendao
node tools/build.mjs                   # 打包，出来一个 dist 文件夹
python3 -m http.server 8000 --bind 127.0.0.1 -d dist    # 然后用浏览器打开 http://127.0.0.1:8000
```

不能直接双击 `index.html`，要像上面这样开。

## 自己放一份到网上

`dist` 文件夹里是普通的静态文件，放到哪个静态网站都行，放在哪一层目录都能打开。

放到 GitHub Pages 的话，先把这个仓库 fork 到自己名下，克隆下来，再做这几步。把 `你的名字` 换成你的 GitHub 用户名：

```sh
node tools/build.mjs --网址 https://你的名字.github.io/youmendao/
node tools/网页分支.mjs        # 把 dist 存进本机的 gh-pages 分支，这一步不上传
git push origin gh-pages       # 上传，这一步之后别人就看得到了
```

再到 GitHub 上你的仓库里：Settings → Pages → Build and deployment，Source 选 **Deploy from a branch**，分支选 **gh-pages**，文件夹选 **/ (root)**，保存。等几分钟，再打开上面那个地址。

以后改了东西，把这三条命令再跑一遍就行。

- `--网址` 只管分享到聊天里时显示的标题和图，写错了不影响打开。
- 打包时会放一个空的 `.nojekyll`，让 GitHub 原样放出文件，别删。
- 没有用 GitHub Actions，不用给额外的权限。

## 答案怎么来的

1. 按日期、时间和城市的经纬度，算出那一刻的六壬盘。六壬是一种古代的占法，盘怎么排是固定的，不靠人发挥，也没有接 AI。
2. 拿盘去查古书《六壬直指御定》里对应的那一条，换成大白话。
3. 打麻将时，别的依据跟它明显相反，就降成「有赢有输」。
4. 问件事时，书里没有直接的话，才用另外几本书合起来的第二套看法。
5. 打麻将坐哪里，用的是《奇门遁甲秘笈大全》里讲博戏的一句。穿什么书上没有，写明了「图个彩头」。

书里的话换成大白话、标成好还是不好，是我们自己读了标的，会有看错的地方。

| 想看什么 | 在哪 |
|---|---|
| 盘怎么算，跟谁核对过 | [docs/算法.md](docs/算法.md) |
| 打麻将怎么下结论 | [docs/怎么下结论.md](docs/怎么下结论.md) |
| 问件事怎么下结论，39.5% 怎么来的 | [docs/问事怎么下结论.md](docs/问事怎么下结论.md) |
| 古文怎么标的 | [docs/问事的古文怎么标.md](docs/问事的古文怎么标.md) |
| 页面怎么做的，还有哪些没试过 | [docs/设计说明.md](docs/设计说明.md) |

## 想改代码

网页在 `web/`，排盘在 `src/pan/`，答案在 `src/answer/`，古书的断语在 `data/`。没有用框架，也没有要装的 npm 包。规矩和接口写在 [AGENTS.md](AGENTS.md)。

```sh
node tools/预览.mjs            # 边改边看
node --test tests/web/*.test.mjs tests/answer/*.test.mjs tests/pan/*.test.mjs tests/ask/*.test.mjs
```

开浏览器走一遍的测试，要多装两样：

```sh
python3 -m venv .venv
.venv/bin/pip install playwright==1.65.2 jieba==0.42.1
.venv/bin/playwright install chromium webkit
node tools/build.mjs
.venv/bin/python tests/web/页面.py --dist     # 每一页走一遍
.venv/bin/python tests/web/放大.py --dist     # 手机把字放大
.venv/bin/python tests/web/空隙.py --dist     # 各种宽度的空隙
.venv/bin/python tests/web/断行.py --dist     # 一千份答案的断行
```

没在真手机上试过，只在电脑里用手机的宽度，拿 Chromium 和 WebKit 两种浏览器走过。

## 许可证

自己写的代码、文字和图片用 [MIT](LICENSE)。字体、城市数据、古书电子本是别人的，各有各的规矩，写在 [THIRD_PARTY.md](THIRD_PARTY.md)。

---

## In English

**有门道** (*Yǒu Méndào*, roughly "there's a way in") is a small mobile web page, in Chinese only. It answers two kinds of questions in plain words: whether to go and play mahjong, and how something in money, love or work looks right now. Answers come from classical Chinese divination texts (*Da Liu Ren*), and each one shows the passage it is based on.

**Its accuracy has not been verified.** Where our two sets of classical rules could be compared, they agreed 39.5% of the time, against 35.5% by chance. Do not use it for investing, gambling, medical or legal decisions.

Everything runs in the browser: no server, no account, no AI, no tracking. Records stay on your own device. To build it, run `node tools/build.mjs` and serve the `dist` folder from any static host. For GitHub Pages, `node tools/网页分支.mjs` puts `dist` on a local `gh-pages` branch, which you then push yourself.

Our own code, text and images are under the MIT license. Fonts, city coordinates and the source texts are covered in [THIRD_PARTY.md](THIRD_PARTY.md).
