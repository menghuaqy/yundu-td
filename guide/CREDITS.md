# 素材与许可

- 枫林关卡、亭桥、人物、战马、服装及招式动画由本工程制作。装备、地景与招式使用下列素材，头像、选关图和兼容模式贴图从同一套模型渲染。
- Three.js r160 使用 [MIT 许可](../vendor/LICENSE.txt)，许可文本已嵌入 HTML。
- Kenney 的 [Impact Sounds](https://kenney.nl/assets/impact-sounds) 和 [RPG Audio](https://kenney.nl/assets/rpg-audio) 提供冲击、玻璃、金属、木头、刀刃、钱币和警钟音色。取自 [CC0 镜像](https://github.com/Mcamento8/open-game-sfx-index/blob/34bbe8b525b5ceff3804915ea745532af11f6055/SOURCES.md) 的 impact-sounds 与 rpg-audio 目录。handleCoins.ogg 在工程内命名为 handleCoins1.ogg。
- artisticdude 的 [RPG Sound Pack](https://opengameart.org/content/rpg-sound-pack)，来自同一 CC0 镜像的 oga-rpg-pack，选用 coin2、magic1、spell、swing2 和 sword-unsheathe 五个 WAV 文件。

## 暮色枫林的美术和音乐

- 树石与草木取自 Kenney 的 [Nature Kit](https://kenney.nl/assets/nature-kit)，采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。工程保存了 [11 个 GLB 模型](../assets/nature)，来自 [shorepine/kenney 固定版本](https://github.com/shorepine/kenney/tree/3694c6879e487c108f55677be7dd2ca75b07cc3b/3d/nature)。构建时提取几何与材质分区，在场景中重塑树冠并按暮色光线重新配色。
- 招式中的光点、火焰、电光、斩痕、旋流等取自 Kenney Vleugels 的 [Particle Pack 1.1](https://kenney.nl/assets/particle-pack)。[原包许可及贡献者](../assets/particles/License.txt)为 CC0。九张透明贴图在游戏里按门派染色，配合剑阵、冰晶、掌风等程序动画使用。
- 配乐为 [neolein](https://freesound.org/people/neolein/)（voices of oblivion）的 [guzheng solo](https://freesound.org/people/neolein/sounds/472707/)，2019 年 5 月 25 日发布，作者标注 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。使用 Freesound 提供的立体声 [HQ MP3](https://cdn.freesound.org/previews/472/472707_4596312-hq.mp3)，时长约 85 秒。作者说明使用 iPad GarageBand 的古筝音色演奏。游戏内保留原录音，循环播放，调整音量与其他音效的相对响度。

## 角色装备

- 唐门的弩和箭囊、赤岭寨主与右护法的战斧取自 Kay Lousberg 的 [KayKit Adventurers](https://kaylousberg.itch.io/kaykit-adventurers)。使用作者发布的 [1.0 源文件](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/tree/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Assets/gltf) 中的 crossbow_2handed、quiver、axe_2handed 三组 glTF 和 BIN。
- 圆盾和长枪取自 Kenney 的 [Mini Dungeon](https://kenney.nl/assets/mini-dungeon)，使用 [GLB 镜像](https://github.com/shorepine/kenney/tree/main/3d/mini-dungeon) 中的 shield-round 和 weapon-spear。
- 两套均采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。用 `node tools/gear.cjs <模型所在文件夹>` 提取几何、合并顶点并重分材质，结果保存在 [gear.json](../assets/gear.json)。常规构建只读取该文件，无需下载原包。游戏中按门派和敌军分别配色、调整比例与握持位置。

## 圆脸小侠

正式版的头部曲面、刘海、眼睛和表情贴图均由本工程生成。角色的九阶造型共用面部资源。兼容模式的角色动画与头像从同一套三维模型渲染。
