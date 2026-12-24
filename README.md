<div align="center">
  <img src="assets/sprites/typing_f1.png" width="180" alt="深海鲸娘">
  <h1>深海鲸娘 · DSH Pixel Fish</h1>
  <p>一只住在 DeepSeek Harness 里的毒舌傲娇像素鲸娘桌宠。</p>
  <p>她会陪你敲代码、盯梢任务、摸鱼、爬墙、恶作剧，也可以在设置里被她调成安静陪伴模式。</p>
  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License"></a>
    <img src="https://img.shields.io/badge/DSH-0.3.0--rc.5-4d6bfe.svg" alt="DSH 0.3.0-rc.5">
    <img src="https://img.shields.io/badge/version-2.16.0-blue.svg" alt="Version 2.16.0">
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
  <img src="assets/sprites/typing_f1.png" width="144" alt="敲键盘的深海鲸娘">
  <img src="assets/sprites/thinking.png" width="144" alt="托腮思考的深海鲸娘">
  <img src="assets/sprites/inspect.png" width="144" alt="拿着放大镜排查的深海鲸娘">
  <img src="assets/sprites/coffee.png" width="144" alt="端咖啡摸鱼的深海鲸娘">
</p>

## 安装

### 环境要求

- 支持 bundle / client 插件的 DeepSeek Harness。本项目在 **DSH 0.3.0-rc.5** 上开发与验证，其他版本可能因插件 API 变化而不兼容。
- Node.js 与 npm，用于安装 Host 依赖及从源码重建客户端。

### 从源码安装

```bash
git clone https://github.com/kyumm-lucky/dsh-pixel-fish.git
cd dsh-pixel-fish
npm install
```

仓库已包含构建好的 `client.js`，正常使用不需要再次构建。随后在 DSH 的插件管理中将克隆目录作为本地插件添加并启用；若界面尚未显示，请按 DSH 提示重新连接或重启。打开 **设置 → 鲸娘** 即可看到配置页。

> `@deepseek-ai/schemastery` 是 Host 端声明配置 Schema 所需的依赖，`npm install` 会将其装入本项目的 `node_modules`。不要提交该目录。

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
