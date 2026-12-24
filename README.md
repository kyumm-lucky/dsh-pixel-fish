<div align="center">
  <img src="assets/sprites/typing_f1.png" width="180" alt="深海鲸娘">
  <h1>深海鲸娘 · DSH Pixel Fish</h1>
  <p>一只住在 DeepSeek Harness 里的毒舌傲娇像素鲸娘桌宠。</p>
  <p>她会陪你敲代码、盯梢任务、摸鱼、爬墙、恶作剧，也可以在设置里被她调成安静陪伴模式。</p>
  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License"></a>
    <img src="https://img.shields.io/badge/DSH-%5E0.3.0--rc.4-4d6bfe.svg" alt="DSH ^0.3.0-rc.4">
    <img src="https://img.shields.io/badge/version-2.16.2-blue.svg" alt="Version 2.16.2">
  </p>
</div>

## 功能特性

- **沉浸式陪伴**：根据当前会话与工具运行状态切换敲键盘、托腮思考、放大镜排查、翻书阅读、端杯摸鱼、收工庆祝、地面散步等动作。
- **完整的桌面行为**：拖拽、抛投、墙体吸附、攀爬、顶边倒挂、文字平台跳跃、扒边偷看、小憩与打盹。
- **互动与彩蛋**：单击反应、连点加速、点气泡吐槽、小鱼干与海星玩具、可戳破的泡泡、像素雪或深海气泡雨，以及会自己复原的桌面捣蛋。
- **设置页实时生效**：在 DSH 的设置中加入「鲸娘」分区，可调整外观、节奏、动作显隐、互动与特效开关，以及每个场景的对白；保存后立即推送至已挂载的桌宠。
- **配置随 profile 保留**：通过 DSH 官方插件配置与设置服务持久化，不自行改写 profile 文件，不启动额外网络服务。
- **纯本地、可二次开发**：56 张透明 PNG 精灵图、完整中文源码、零额外构建框架，一条 Node.js 命令生成客户端产物。

## 预览

<p align="center">
  <img src="assets/sprites/typing_f1.png" width="128" alt="敲键盘的深海鲸娘">
  <img src="assets/sprites/thinking.png" width="128" alt="托腮思考的深海鲸娘">
  <img src="assets/sprites/inspect.png" width="128" alt="拿着放大镜排查的深海鲸娘">
  <img src="assets/sprites/reading.png" width="128" alt="翻书阅读的深海鲸娘">
  <img src="assets/sprites/coffee.png" width="128" alt="端咖啡摸鱼的深海鲸娘">
  <img src="assets/sprites/celebrate.png" width="128" alt="收工庆祝的深海鲸娘">
</p>

## 支持的趣味动画

全套内置 **56 张透明 RGBA 精灵帧**，覆盖工作陪伴、全屏攀爬跳跃、天气道具、打字情绪与可复原的恶作剧：

### 工作陪伴与收工

随当前会话与工具调用状态自动切换动作，**运行超过 2 分钟**会在输入框右上顶沿显示无底块极简线条咖啡徽标 `2m+`（点击可隐藏）。

- **敲键盘**（`typing_f1`–`typing_f3` + 眨眼帧 `typing_f4_blink`）：4 帧连打动画。
- **托腮思考 / 放大镜排查 / 翻书阅读 / 端杯摸鱼 / 收工庆祝**：搭配轻浮待机呼吸与毒舌气泡吐槽。
- **任务盯梢**：自动巡查侧栏带转圈图标的运行中任务并蹲守，鼠标靠近会躲闪；结束后顺手盖章（`✓` / `过关` / `🏆`）。

### 全区域行走、攀爬与四阶段跳跃

| 蓄力蹲 | 起跳上升 | 空中下落 | 墙面攀爬 | 顶边横爬 | 顶边歇脚 |
| :---: | :---: | :---: | :---: | :---: | :---: |
| <img src="assets/sprites/jump_crouch.png" width="84" alt="跳跃蓄力"> | <img src="assets/sprites/jump_up.png" width="84" alt="起跳上升"> | <img src="assets/sprites/jump_fall.png" width="84" alt="空中下落"> | <img src="assets/sprites/climb_f1.png" width="84" alt="墙面攀爬"> | <img src="assets/sprites/ceil_f1.png" width="84" alt="顶边横爬"> | <img src="assets/sprites/ceil_rest.png" width="84" alt="顶边歇脚"> |

- **12 帧行走循环**（`w_00`–`w_11`）与 **4 套连贯空闲剧本**（输入框摸鱼 / 侧栏串门捣乱 / 就近墙顶巡逻 / 小憩睡觉）。
- **三层可站立地面**：输入框顶沿、输入框内部底栏、窗口最底边（统计栏下方）均可自由走动与停留。
- **文字专属平台**：侧栏可见文字行可作为跳台踩踏与跳跃，空白区域会自然掉落；遵循单次短跳高度限制，无虚空斜走。

### 吹泡泡 & 物理小玩具

| 鼓腮蓄力 | 吹出泡泡 | 扑过去轻拍 | 一脚踢飞 | 小鱼干 | 深海海星 |
| :---: | :---: | :---: | :---: | :---: | :---: |
| <img src="assets/sprites/bubble_prep.png" width="84" alt="吹泡泡蓄力"> | <img src="assets/sprites/bubble_blow.png" width="84" alt="吹出泡泡"> | <img src="assets/sprites/prop_bat.png" width="84" alt="拍打玩具"> | <img src="assets/sprites/prop_kick.png" width="84" alt="踢飞玩具"> | <img src="assets/sprites/prop_fish.png" width="60" alt="小鱼干"> | <img src="assets/sprites/prop_starfish.png" width="60" alt="深海海星"> |

- **吹泡泡给你戳**：空闲时连续鼓腮吹出 3–4 颗虹彩半透明泡泡（场上最多 10 颗）；鼠标**划过或点击**泡泡会「啵」地炸出飞散水珠。
- **追小鱼干 / 深海海星**：玩具自带重力、滚动旋转、撞墙及三层地面弹跳；可直接**拖拽甩飞**，鲸娘会跑过去拍两下或踢飞（28 秒无人理会后自动淡出）。

### 深海天气与撑伞漫步

<p align="center">
  <img src="assets/sprites/umbrella_walk1.png" width="108" alt="撑蕾丝洋伞迈步帧 1">
  <img src="assets/sprites/umbrella_walk2.png" width="108" alt="撑蕾丝洋伞迈步帧 2">
</p>

- 随机触发全屏极淡、零点击阻挡（`pointer-events: none`）的**像素雪花**或**深海气泡雨**，每场持续 `22–30 秒`。
- 天气期间处于地面或文字平台空闲状态时，自动撑起迷你冰蓝蕾丝洋伞缓慢踱步（2 帧锁伞迈步动画），雨停自动收伞。

### 打字陪写、情绪与睡眠

| 抱头惊慌 1 | 抱头惊慌 2 | 犯困半睁 | 点头打盹 | 原地偷看 | 鼓脸生气 | 哈欠入睡 | 呼吸熟睡 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| <img src="assets/sprites/panic_f1.png" width="76" alt="抱头惊慌帧 1"> | <img src="assets/sprites/panic_f2.png" width="76" alt="抱头惊慌帧 2"> | <img src="assets/sprites/doze_f1.png" width="76" alt="犯困半睁"> | <img src="assets/sprites/doze_f2.png" width="76" alt="闭眼点头打盹"> | <img src="assets/sprites/peek.png" width="76" alt="原地偷看"> | <img src="assets/sprites/pout.png" width="76" alt="鼓脸生气"> | <img src="assets/sprites/sleepy_yawn.png" width="76" alt="哈欠犯困"> | <img src="assets/sprites/sleep_00.png" width="76" alt="呼吸熟睡"> |

- **狂删字抱头围观**：只监测按键节奏（不读取内容），在输入框 1.6 秒内连按 **3 次 `Backspace` / `Delete`** 即切换抱头双帧并飘 `❓` / `↩️`。
- **输入停顿打盹**：输入框留有内容且停手超过 **10 秒**（会话未运行），会在输入框旁循环「半睁 → 闭眼点头」小鸡啄米打盹；继续输入、删除、发送或点击立刻惊醒。
- **原地扒边偷看**：靠近边缘或原地探头偷看（完整全身动作，无瞬移）。
- **鼓脸生闷气**：连续戳她、重摔落地或撕掉她的贴纸会抱胸鼓脸，**摸头（上半区）才能哄好**。
- **12 帧呼吸睡觉**（`sleep_00`–`sleep_11`）：深夜或犯困时打哈欠躺倒小憩，醒来会伸懒腰继续巡视。

### 物理交互与可复原桌面捣蛋

- **拎起挣扎 & 甩手抛投**：拖拽时头部稳住、双腿急促交替蹬动并冒 `💢` / `💦`；快甩松手走抛物线弹跳物理，撞墙可吸壁或反弹。
- **滚轮冲浪**：站在侧栏文字上快速滚动页面会晃动冒汗，滚太猛会直接颠落。
- **输入框联动**：坐在发送按钮上时按回车/点击发送会直接「火箭发射」弹飞；发送后还会跳上新消息气泡再蹦回。
- **纯视觉可复原捣蛋**（绝不修改真实文本或会话数据）：踩歪侧栏标题并留脚印（`45s` 回正）、啃文字锯齿小缺口（`10.5s` 长回，最多 4 处）、踢飞时间戳徽章（`24s` 回弹）、贴迷你便签贴纸（`26s` 淡出，最多 5 张，点击可撕）；轻戳或双击鲸娘可立即复原。
- **小彩蛋**：戳呆毛/身体/尾巴有不同反应；连点/双击开启加速模式；每天摸满 **10 次**触发专属气泡彩蛋。

## 安装

### 环境要求

- 支持 bundle / client 插件的 DeepSeek Harness。清单声明 `engines.dsh: ^0.3.0-rc.4`，实际验证了 **DSH 0.3.0-rc.4**（命令行 Web 版）和 **DSH 0.3.0-rc.5**（桌面端）；范围外的版本会被 DSH 拒绝加载。
- Node.js 与 npm，用于安装 Host 依赖及从源码重建客户端。

### 从源码安装

```bash
git clone https://github.com/kyumm-lucky/dsh-pixel-fish.git
cd dsh-pixel-fish
npm install
```

仓库已包含构建好的 `client.js`，正常使用不需要再次构建。随后在 DSH 的插件管理中将克隆目录作为本地插件添加并启用；若界面尚未显示，请按 DSH 提示重新连接或重启。打开 **设置 → 鲸娘** 即可看到配置页。

> `@deepseek-ai/schemastery` 是 Host 端声明配置 Schema 所需的依赖，`npm install` 会将其装入本项目的 `node_modules`。不要提交该目录。

### 更新

```bash
cd dsh-pixel-fish
git pull
```

仓库已内置构建好的 `client.js`，常规更新不需要重新执行 `npm run build`；若某次更新调整了 `package.json` 依赖，再补跑一次 `npm install`。完成后在 DSH 中执行 **`View → Reload`** 或重启生效。

### 开发与重建

```bash
npm install
npm run build
npm run check
```

`client.js` 由构建脚本生成，请勿直接修改。源码、精灵资源或默认文案变更后重新运行 `npm run build`。

## 配置项

| 分类 | 可配置内容 |
| --- | --- |
| 外观与节奏 | 鲸娘显示大小 `28–96 px`，默认 `44 px`；气泡停留时长倍率 `0.5–2.0×`，默认 `1.0×`。 |
| 动作显隐 | 敲键盘、托腮思考、放大镜排查、翻书阅读、端杯摸鱼、收工庆祝、地面散步。前五项为常驻工作池，至少保留一项。 |
| 互动方式 | 点击互动、连点加速、拖拽与抛投、点气泡吐槽。 |
| 显示与陪伴 | 显示气泡、自动闲聊、输入陪写、自主活动。 |
| 空闲娱乐 | 桌面捣蛋、吹泡泡、小鱼干与海星、深海天气。 |
| 对白文案 | 7 个主动作文案区与 45 组扩展对白，每行一条，按场景覆盖；留空或与默认相同则使用内置文案。 |

设置页中的「恢复默认」会先回填默认草稿，再点击「保存并生效」才会真正重置为出厂行为。单行文案最长 200 个字符，空行会被忽略；尺寸与倍率会自动约束在有效范围。

## 工作原理

```text
pixel-fish/
├── index.js                  # Host 端：声明 volatile Config Schema，无额外服务
├── cordis.patch.yml          # DSH bundle 插入声明
├── client.js                 # 构建产物：内联精灵与源码，浏览器端直接加载
├── src/
│   ├── client.template.js    # 桌宠样式、精灵帧、状态机、拖拽物理与互动逻辑
│   └── pet-settings.js       # 配置规范化、默认文案、React 设置页
├── scripts/
│   └── build.mjs             # 校验并嵌入 56 张精灵与设置模块，生成 client.js
└── assets/
    └── sprites/              # 240/220/160/96 px 的透明 PNG 精灵帧
```

- **Host 半边**只导出 `Config`，由 DSH 的官方设置服务负责校验与持久化，`apply()` 不注册额外资源。
- **Client 半边**注册 `settings.section` 与全局桌宠，通过 `configForms` 读取已接受的配置快照；保存时一次提交所需字段，订阅到新值后更新尺寸、文案、动作池、计时器与当前特效。
- **构建脚本**在写入前验证精灵数量、PNG 签名、尺寸、RGBA 通道及模板占位符，确保生成的客户端完整。

## 参与贡献

欢迎提交 Issue 与 Pull Request。报告问题时请附上 DSH 版本、操作系统、复现步骤与预期行为；改动精灵或默认文案时，请同步更新 `src/` 或 `assets/` 并重新构建，不要直接编辑生成文件。

## 许可证

[MIT](LICENSE) © 2026 Kyumm。项目包含的源码、文案与精灵资源均按同一许可证发布。
