# 云渡守关 · 暮色枫林

[直接试玩](https://menghuaqy.github.io/yundu-td/)　·　[兼容模式](https://menghuaqy.github.io/yundu-td/?lite=1)　·　[玩法和操作](guide/PLAY.md)　·　[六派升阶图鉴](guide/ranks.jpg)

六派弟子共守云渡关。三章共 30 关，全程沿用暮色枫林的行军路线。可自由布阵、升阶、迁移和选择心法。三档难度，普通难度一倍速约半小时。

击杀即得银，过关不另发奖励。每派可升至九阶，三、六、九阶改变招式。六阶起可给低阶同门传功。点选弟子能对比伤害、射程和下一次突破，打开「六派演武」能预览全部 54 种造型。

![暮色枫林实战](guide/battle.jpg)

## 手机与离线试玩

扫一扫或用手机浏览器打开上面的链接。点门派再点路边草地布阵，双指缩放，单指拖动。没有 WebGL 2 的设备会切到预渲染兼容模式。进度存在当前浏览器中，更换网址、设备或浏览器不会同步进度。

<img src="guide/qr.png" alt="GitHub Pages 试玩二维码" width="170">

也可以下载 [独立 HTML](https://raw.githubusercontent.com/menghuaqy/yundu-td/main/docs/index.html) 到电脑，使用 Edge 或 Chrome 打开。引擎、模型、贴图、脚本和声音均已内嵌。

## 构建和测试

使用 Node.js 20 或更高版本。构建和数值测试无需安装依赖，直接在仓库根目录执行以下命令。

```sh
node tools/build.cjs
node tests/release.cjs
node tests/campaign.cjs
node tests/balance.cjs
```

最后一项在固定站位下比较各难度的培养方案，输出剩余耐久、漏敌、最终阶数、击杀收入和战斗用时。脚本只在关间消费，玩家可以在战斗中随时升阶。

| 目录 | 用途 |
| --- | --- |
| `src/data` | 六派属性、关卡编排、心法与难度 |
| `src/simulation` | 行军路径、经济和战斗模拟 |
| `src/render`、`src/models`、`src/effects` | 场景、角色、镜头、技能和声音 |
| `src/ui`、`src/main.js` | 布阵操作、进度、演武与主循环 |
| `assets`、`vendor` | 声音、预渲染贴图和 Three.js 引擎 |
| `tools`、`tests` | 构建清单、贴图生成、模拟测试与浏览器测试 |
| `docs` | GitHub Pages 发布目录，仅含独立 HTML 和 .nojekyll |
| `guide` | 玩家手册、配图、二维码和[素材来源](guide/CREDITS.md) |

浏览器测试默认查找 Edge 或 Chrome，也可用环境变量 `BROWSER_BIN` 指定浏览器可执行文件。测试使用独立配置目录，截图保存在 `.cache/reports`。

```sh
node tests/browser.cjs scenario
node tests/browser.cjs scenario mobile nogl
node tests/browser.cjs toggle
node tests/mobile.cjs https://menghuaqy.github.io/yundu-td/
node tests/mobile.cjs https://menghuaqy.github.io/yundu-td/?lite=1 nogl
```

## 更新试玩版

修改场景、角色或装备后，用支持 WebGL 2 的浏览器执行 `node tests/browser.cjs bake` 重新生成兼容模式贴图及图鉴。只改数值和界面时可以跳过这一步。

运行构建和测试，提交源码以及更新的 `docs/index.html`。推送到 `main` 后，GitHub Pages 会从 `/docs` 发布。不要直接修改生成的 HTML。
