# 云渡守关 · 暮色枫林

[在线试玩](https://menghuaqy.github.io/yundu-td/)　·　[兼容模式](https://menghuaqy.github.io/yundu-td/?lite=1)　·　[玩法和操作](guide/PLAY.md)　·　[六派升阶图鉴](guide/ranks.jpg)

本地最新版试玩请直接打开 [docs/index.html](docs/index.html)。全部 30 关统一从主道起点出兵，战斗倍速由玩家控制。选中弟子可以指定辅助、首领或密集目标。关后展开战报查看漏敌路径和残余生命。当前经济规则见[银两怎么花](guide/PLAY.md#银两怎么花)。历史对照见[第三阶段初版历史测试](guide/phase-3-results.md)，另有[第二阶段对照](guide/phase-2-results.md)。

开局四选二，Q / W 施放绝学。每名弟子独立出招。常规胜利后可带原阵再守 50 波。常规与无尽分别续关。

六派弟子共守云渡关。三章共 30 关，全程沿用暮色枫林的行军路线。可自由布阵、升阶、迁移和选择心法。三档难度，普通难度一倍速约半小时。

常规战役击杀即得银，每关守住后按结余的 5% 结息，向下取整，最多 100 银（结余 2,000 银封顶）。心法界面、过关提示与战报列出结余、利息和到账后余额。每派可升至九阶，三阶习得招式，六阶选择分支，八阶强化，九阶解锁宗师绝学。每名弟子单独选择，关间可重修。36 种心法，每局可刷新两次。六阶起可给低阶同门传功。点选弟子能对比伤害、射程和下一次突破，打开「六派演武」能预览全部 54 种造型。

![暮色枫林实战](guide/battle.jpg)

## 1.5.1 无尽守关

无尽现在按结余 5% 计息，每波最多 100 银。提高小怪强度与击杀赏金，详情见[实测](guide/endless-151.md)。

## 1.5.0 第四阶段

关注升阶（R）、重试并关注、弟子贡献战报、众志成城、掌门传功与无尽九次选卷已加入本地版。见[第四阶段实测](guide/phase-4-results.md)和[练习路线](guide/PLAY.md#可复玩路线)。

在根目录运行 `node tools/build.cjs` 和 `npm test`。运行 `node tests/phase4-browser.cjs` 和加上 `nogl` 的同一命令检查四种尺寸。运行 `node tests/phase4-practice.cjs` 在 .cache/reports 生成独立进度的 p4-poison、p4-E9、p4-E12、p4-endless 四份离线 HTML。数值复测命令见报告。

## 手机与离线试玩

打开上方试玩链接或扫描二维码进入游戏。点门派再点路边草地布阵，双指缩放，单指拖动。没有 WebGL 2 的设备会切到预渲染兼容模式。进度存在当前浏览器中，更换网址、设备或浏览器不会同步进度。

<img src="guide/qr.png" alt="GitHub Pages 试玩二维码" width="170">

也可以下载 [独立 HTML](https://raw.githubusercontent.com/menghuaqy/yundu-td/main/docs/index.html) 到电脑，使用 Edge 或 Chrome 打开。引擎、模型、贴图、脚本和声音均已内嵌。

## 构建和测试

使用 Node.js 20 或更高版本。构建和数值测试无需安装依赖，直接在仓库根目录执行以下命令。

```sh
node tools/build.cjs
npm test
node tests/release.cjs
node tests/campaign.cjs
node tests/phase1.cjs
node tests/phase2.cjs
node tests/matchups.cjs
node tests/balance.cjs --quick
node tests/balance.cjs --full
```

快速测试覆盖机制和战役样例。全量测试对普通、困难各跑不施法和自动施法两组，每组覆盖 729 条固定旧心法路径。另跑 180 个十二人阵型样本和 90 个五人阵型样本，使用真实抽卡。另有 396 局绝学、利息与无尽对照，可单跑 node tests/endgame-balance.cjs。报告在 `.cache/reports/`。用 `node tests/lineups.cjs` 查看旧版多阵容对照。上述旧测试只在关间消费，实战可以随时升阶。

| 目录 | 用途 |
| --- | --- |
| `src/data` | 六派属性、关卡编排、心法与难度 |
| `src/simulation` | 行军路径、经济和战斗模拟 |
| `src/render`、`src/models`、`src/effects` | 场景、角色、镜头、技能和声音 |
| `src/ui`、`src/main.js` | 布阵操作、进度、演武与主循环 |
| `assets`、`vendor` | 音乐和音效、地景模型、粒子、预渲染贴图和 Three.js 引擎 |
| `tools`、`tests` | 构建清单、贴图生成、模拟测试与浏览器测试 |
| `docs` | GitHub Pages 发布目录，仅含独立 HTML 和 .nojekyll |
| `guide` | 玩家手册、配图、二维码和[素材来源](guide/CREDITS.md) |

浏览器测试默认查找 Edge 或 Chrome，也可用环境变量 `BROWSER_BIN` 指定浏览器可执行文件。测试使用独立配置目录，截图保存在 `.cache/reports`。

```sh
node tests/browser.cjs scenario
node tests/browser.cjs scenario mobile nogl
node tests/browser.cjs toggle
node tests/actions.cjs
node tests/actions.cjs mobile nogl
node tests/replay.cjs
node tests/mobile.cjs
node tests/mobile.cjs nogl
```

用 `node tests/replay.cjs` 在 `.cache/reports/` 生成并验证第 13、27、30 关的练习页，文件名为 `wave-关号.html`。另有 `wave-control.html`、`wave-poison.html` 和桥头布阵的 `wave-bridge.html`。每次打开都可以从同一个关前状态重试，使用独立存档键。

## 更新试玩版

修改场景、角色或装备后，用支持 WebGL 2 的浏览器执行 `node tests/browser.cjs bake` 重新生成兼容模式贴图及图鉴。只改数值和界面时可以跳过这一步。

运行构建和测试，提交源码以及更新的 `docs/index.html`。推送到 `main` 后，GitHub Pages 会从 `/docs` 发布。不要直接修改生成的 HTML。

## 本地美术与声音检查

[素材及许可](guide/CREDITS.md) · [六派升阶图鉴](guide/ranks.jpg) · [试听和演武](guide/PLAY.md#试听和对比招式)

修改角色或场景后先运行 `node tests/browser.cjs bake` 更新头像、图鉴、选关和兼容模式贴图，再运行 `node tools/build.cjs` 生成本地独立 HTML。

- `node tests/heroes.cjs` 输出六派一、四、九阶模型预览。
- `node tests/skills.cjs` 检查 78 种门派、等级和分支组合，输出招式对照图。加 `nogl` 检查兼容模式。
- `node tests/art.cjs final` 检查全景、河岸、渲染统计、音轨信号、循环、静音及独立音量。使用 `node tests/art.cjs lite nogl` 检查兼容模式。
- `node tests/replay.cjs` 生成并验证后期练习局。以上输出均在 `.cache/reports/`，不会写入正式存档。
