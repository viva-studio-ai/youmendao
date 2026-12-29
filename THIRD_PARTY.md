# 用了别人的什么

本项目自己写的代码、文档、白话和图片用 MIT 许可证，见 [LICENSE](LICENSE)。下面这些是别人的，各按各的规矩来。2026-12-29 逐项到官方页面或官方仓库核过，没核到的写明了。

## 跟着网页一起发出去的

| 东西 | 在哪 | 许可证 | 说明 |
|---|---|---|---|
| WDXL Lubrifont SC（滑油字） | `web/字体/标题.woff2`，门上和分享图上的大字 | [SIL OFL 1.1](https://github.com/google/fonts/blob/main/ofl/wdxllubrifontsc/OFL.txt) | 版权：2025 The WDXL Lubrifont Project Authors，2018-2020 The ZCOOL QingKe HuangYou Project Authors。[项目页](https://github.com/NightFurySL2001/WD-XL-font) |
| Noto Sans SC（思源黑体） | `web/字体/正文.woff2` | [SIL OFL 1.1](https://github.com/google/fonts/blob/main/ofl/notosanssc/OFL.txt) | 版权：2014-2021 Adobe，保留字体名「Source」 |
| Noto Serif SC（思源宋体） | `web/字体/古书.woff2` | [SIL OFL 1.1](https://github.com/google/fonts/blob/main/ofl/notoserifsc/OFL.txt) | 许可证文件写的版权是 2012 Google Inc.，字体文件里写的是 2017-2024 Adobe。两处不一样，都照抄在这里 |
| 361 个城市的经纬度 | `data/cities.json` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 取自 [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing)，2026-12-29 取的。不要求署名，这里照样写明 |
| 古书原文 | `data/`、`src/answer/` 里每句的出处 | 见下面「古书原文」 | |

三种字体都改过：只留网页会用到的字，正文和古书两种还收窄了粗细范围，再压成 woff2。改过的字体仍按 OFL 1.1，不能单独拿去卖。字体名里没有用「Source」。许可证全文在 `web/字体/`，打包时一起带上，和上面三个官方文件逐字比过，一样。

## 古书原文

| 用到的书 | 用在哪 |
|---|---|
| 六壬直指御定 | 主要依据，每个答案先查它 |
| 六壬大全、六壬银河櫂、六壬指南、六壬心镜、六壬粹言、壬归、六壬神将释 | 第二套看法、会是什么情况、为什么 |
| 奇门遁甲秘笈大全 | 坐哪里 |
| 壬占汇选 | 只用来核对盘排得对不对，书里的占例没有收进来 |

**电子本**来自「殆知阁」公开的文本：[daizhige-org/daizhigev20](https://github.com/daizhige-org/daizhigev20)，它接着 [garychowcmu/daizhigev20](https://github.com/garychowcmu/daizhigev20) 往下做。上面这些书的电子本，跟它网上现在的版本逐本比过，一字不差。

**许可证：两个仓库都没有许可证文件。** 前一个的说明里写：对公有领域古籍原文的忠实录入，依美国版权法不产生新的版权，文本仍属公有领域；现代人加的标点、校记算不算新的版权，它不提供法律建议，别的国家可能有不同。

所以这里的做法和拿不准的地方是：

- 只收用得到的断语和引文，不整本搬，也没有收现代人的讲义、注解。
- 古书年代久远，按公有领域引用。但电子本的标点是谁加的、有没有人主张权利，**查不到，不敢说一定没有**。
- MIT 许可证只管本项目自己写的白话和标注，不管古书原文，也不替电子本的录入者授权。
- 电子本有错字，有些照上下文改了，没有拿影印本核过。改了哪些见 `docs/怎么下结论.md` 和 `docs/问事的古文怎么标.md`。
- 谁对其中的文字有权利、不愿意放在这里，请开一条 issue，核实后拿掉。

## 只用来核对，没有收它们的代码或数据

节气时刻是算出来的数，存在 `src/pan/zhongqi.js`。

| 东西 | 用来做什么 | 许可证或使用条件 |
|---|---|---|
| [sxtwl（寿星天文历）](https://github.com/yuangu/sxtwl_cpp) 2.0.6 | 算出 2415 个中气时刻 | BSD 3-Clause，版权 2017-2022 元谷。只收了算出来的时刻，没有它的代码 |
| [PyEphem](https://github.com/brandon-rhodes/pyephem) | 算太阳位置，跟上面互相核对 | MIT |
| [香港天文台「二十四节气」](https://www.hko.gov.hk/en/gts/astronomy/Solar_Term.htm) | 核对 2019 到 2029 年 | [网站内容有版权，非商业使用要守它的条件](https://www.hko.gov.hk/en/readme/readme.htm)。这里只写了核对结果，没有收它的表；核对脚本运行时才去取 |
| [美国 JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | 核对 1900 到 2100 年 | 只写了核对结果，没有收它的数据。它的使用条件那一页没打开，没核到 |
| [liuren-ts-lib](https://github.com/look-fate/liuren-ts-lib) 3.1.0、[tyme4ts](https://github.com/6tail/tyme4ts) 1.5.7 | 比较过，最后没用 | Apache-2.0、MIT |

`tests/pan/` 里的标准盘，是用另一套独立写的程序排的，这里只有结果，没有那套程序的代码。

## 只在开发和测试时用，不会发出去

| 东西 | 用来做什么 | 许可证 |
|---|---|---|
| [Playwright（Python 版）](https://github.com/microsoft/playwright-python) | 开浏览器走查 | Apache-2.0 |
| [fontTools](https://github.com/fonttools/fonttools)、[Brotli](https://github.com/google/brotli) | 裁字体 | MIT |
| [jieba](https://github.com/fxsjy/jieba) | 测断行时当裁判 | MIT |
| [Blender](https://www.blender.org/about/license/) | 画屋子和门 | GPL。官方许可证页这次没打开，没核到 |

## 图片

屋子、门、牌桌、图标和分享图都是本项目自己写脚本做的，没有用人工智能生成，也没有用别人的照片、模型或贴图，跟代码一样用 MIT。
