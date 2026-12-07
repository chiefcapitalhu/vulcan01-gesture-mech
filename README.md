<div align="center">

# VULCAN-01 · 四形态隔空手势机甲体感舱

**打开摄像头，用四个手势隔空操控哑光黑碳纤维超跑变身重装机甲、拔出熔岩橙烈焰巨剑与等离子重炮（含完整前端源码、成品素材与从 0 到 1 创作提示词）**

[![License: MIT](https://img.shields.io/badge/License-MIT-ff6a1a.svg)](LICENSE)
[![Stack: React 19 + Vite](https://img.shields.io/badge/Stack-React%2019%20%2B%20TypeScript%20%2B%20Vite-1b1d22.svg)](package.json)
[![Hand Tracking: Offline](https://img.shields.io/badge/Hand%20Tracking-MediaPipe%20Offline-2c3038.svg)](public/vendor/mediapipe)
[![Prompts Included](https://img.shields.io/badge/Workflow-Full%20Prompts%20Included-d94f04.svg)](PROMPTS.md)

<p>
  <a href="#-10-秒本地运行">10 秒运行</a> ·
  <a href="#-四形态实机画面">四形态画面</a> ·
  <a href="#-四手势与快捷键">手势与快捷键</a> ·
  <a href="#-核心实现拆解">核心实现拆解</a> ·
  <a href="#-制作环境与完整提示词">完整提示词</a> ·
  <a href="#-目录结构">目录结构</a>
</p>

<img src="docs/preview/04-gun.jpg" alt="VULCAN-01 重装机甲等离子重炮开火实机画面" width="100%" />

</div>

---

## ✨ 项目简介

`vulcan01-gesture-mech` 是一个运行在浏览器里的**电影级四形态隔空手势交互网页**。

传统纯代码在网页里从零捏 3D 变形机甲，很容易出现塑料感重、穿模僵硬、写完调不动的问题。本项目换了一条更轻巧、视觉上限更高的工程思路——**固定机位 AI 首尾帧变形视频 + 网页多视频无缝叠层状态机 + 本地离线手部骨骼追踪**：

- **全程 100% 离线可跑**：所有高清视频、海报、音效与 MediaPipe 手部识别 WASM/模型均已内置在 `public/`，克隆后不依赖外部 CDN 或外网模型下载，10 秒即可本地开玩。
- **隐私安全不露脸**：开启摄像头后，页面**绝不显示任何原始人脸视频画面**，只在右下角保留一块暗黑熔岩橙 **HAND RADAR 手部线框雷达**，仅实时绘制 21 个镜像手部关节点与识别状态。
- **丝滑无缝切播**：采用递增 `z-index` 叠层切换（新视频确认起播推进后再显层，旧层垫底不漏底图），高频手势雷达读条直接操作 DOM 与 React 视频舞台解耦，避免换形态跳帧卡顿。
- **干脆利落的能量闪切与声效**：取消违和的武器倒放，从巨剑/重炮切换其他形态时触发 `0.3s` 熔岩橙能量闪切与机械收束音效；超跑落地定格或待机原地触发时附带 `1.8s` 低沉超跑引擎轰鸣。
- **附带完整从 0 到 1 提示词与排坑记录**：见 [PROMPTS.md](PROMPTS.md)，包含真实返工过程与最后用纯大白话完成的 6 项体验精修指令。

---

## 🖼️ 四形态实机画面

| 握拳 (`1`) · 哑光碳纤维宽体超跑 | 张掌 (`2`) · 重装机甲中枢形态 |
| :---: | :---: |
| ![超跑形态](docs/preview/01-car.jpg) | ![重装机甲形态](docs/preview/02-mech.jpg) |

| 剑指 (`3`) · 熔岩橙烈焰巨剑挥斩 | 指枪 (`4`) · 重型等离子脉冲重炮 |
| :---: | :---: |
| ![烈焰巨剑挥斩](docs/preview/03-sword.jpg) | ![等离子重炮开火](docs/preview/04-gun.jpg) |

<details>
<summary>点击查看超跑 → 机甲刚性机械变形中段画面</summary>
<br />
<img src="docs/preview/05-transform.jpg" alt="超跑原地刚性机械翻折变形瞬间" width="100%" />
</details>

---

## 🚀 10 秒本地运行

只需 Node.js `>= 18` 与支持 WebGL / 摄像头的现代浏览器（Chrome / Edge / Safari 均可）：

```bash
git clone https://github.com/chiefcapitalhu/vulcan01-gesture-mech.git
cd vulcan01-gesture-mech
npm install
npm run dev
```

启动后访问终端输出的地址（默认 `http://localhost:5173`）即可体验：
- 没有摄像头也能直接用鼠标点击底部四形态按钮或按键盘 `1 / 2 / 3 / 4` 完整试玩；
- 点击右上角 **「开启体感手势」** 并授权摄像头权限，即可对着屏幕隔空比手势控制（页面仅绘制右下角手部线框，不会展示人脸画面）。

---

## 🖐️ 四手势与快捷键

| 形态 | 隔空手势 | 识别判定逻辑（防误触且宽松好触发） | 键盘快捷键 | 特殊彩蛋 / 说明 |
| :--- | :--- | :--- | :---: | :--- |
| **超跑 (`CAR`)** | **握拳** | 0 根手指伸直（稳住 `0.2s` 触发） | `1` | 开屏默认形态；停在超跑时再按 `1` 或点按钮可**原地轰一脚油门** |
| **机甲 (`MECH`)** | **张掌** | 任意 ≥ 3 根手指伸直（无需绷死五指） | `2` | 变形中心枢纽，所有跨形态流转自动收敛到此状态 |
| **烈焰巨剑 (`SWORD`)** | **剑指** | 食指 + 中指伸直，其余手指收拢 | `3` | 已在巨剑形态时再按 `3` / 点按钮可再放一遍挥斩动作 |
| **等离子重炮 (`GUN`)** | **指枪** | 食指单独伸直，中指/无名指/小指收拢（不死卡拇指角度） | `4` | 已在重炮形态时再按 `4` / 点按钮可再放一遍开火动作 |

其他常用控制：
- **`H` 键** / 右上角按钮：切换**纯净模式**（隐藏全部边框与 HUD，16:9 满屏欣赏）
- **原片音效开关**：默认开启（若浏览器首次拦截自动播放会自动静默降级，首次点击/按键即恢复声音）
- **全屏按钮**：一键进入 16:9 全屏沉浸展示

---

## ⚙️ 核心实现拆解

1. **固定机位锚点与 0.0px 顶灯锁死**
   - 生成超跑与机甲两张 2K 基准图时，在画面上方约 14% 处锁死一条水平冷白线性灯带作为视觉锚点，两张图顶灯像素误差 `< 0.4%`。
   - 对变形短片中段出现的 `5～10px` 轻微顶灯漂移，使用本地 `ffmpeg` 提取首帧顶部静态洁净板（下沿 12px 羽化）覆盖锁死，实现全程零漂移。
2. **无缝叠层多视频中枢（`src/hooks/use-video-hub.ts`）**
   - 4 条 H.264 视频全部预加载在 `isolation: isolate` 的同一舞台容器内。
   - 切播时旧画面稳垫底层不提前降透明度，新视频分配更高 `z-index`、起播并推进过首帧（`currentTime > 0.018`）后才显层淡入，完全盖实后再隐藏旧视频并静默复位于开头待命。
3. **快速防抖手势识别与渲染隔离（`src/hooks/use-hand-control.ts` & `src/lib/gesture.ts`）**
   - 关节夹角判定（`> 128°` 记为伸直）+ `200ms` 锁定阈值 + `170ms` 抖动宽容窗，兼顾跟手度与防误触。
   - 摄像头逐帧识别结果直接写入 Canvas 雷达与 HUD DOM 节点，不触发视频舞台 React 重渲染。
4. **能量闪切与合成声效（`src/hooks/use-audio-cues.ts`）**
   - 从 `SWORD` / `GUN` 切出时不再播放违和的倒放视频，而是触发 `~265ms` 滤色（`mix-blend-mode: screen`）熔岩橙能量闪切配合 `energy_cut.wav` 收束声。
   - 机甲变回超跑落地定格或超跑待机互动时，触发 `engine_roar.wav` 超跑引擎轰鸣。

---

## 📝 制作环境与完整提示词

本项目全部视觉素材、音视频本地处理与前端交互代码，均在 **豆包电脑版 · 豆包工作（游戏制作工作台）** 环境中，通过串联 **「创意设计」「创意视频」「应用生成」** 技能与本地 `ffmpeg` 协作多轮迭代产出。

从零开始的全部真实对话提示词（包含超跑去标、机甲避让顶灯与朝向修正、消除视频中段武器穿帮、顶灯锁定，以及最后零代码术语的 **6 条纯大白话体验精修指令**）已完整整理在：

👉 **[查看完整分步提示词与排坑实录 · `PROMPTS.md`](PROMPTS.md)**

---

## 📁 目录结构

```text
vulcan01-gesture-mech/
├── README.md                    # 项目介绍、运行说明与实机画廊
├── PROMPTS.md                   # 完整可复现的分步提示词与排坑实录
├── LICENSE                      # MIT 开源协议
├── index.html                   # 页面入口
├── package.json                 # 依赖与脚本配置
├── vite.config.ts               # Vite + React + Tailwind v4 构建配置
├── docs/
│   └── preview/                 # README 展示用高清预览图
├── public/
│   ├── media/
│   │   ├── videos/              # 4 条 H.264 固定机位高清变形与出招短片
│   │   ├── images/              # 超跑与机甲 2K 定格底图
│   │   └── audio/               # 超跑引擎轰鸣与能量收束音效
│   └── vendor/
│       └── mediapipe/           # 离线 MediaPipe WASM 与手部骨骼模型
└── src/
    ├── hooks/
    │   ├── use-video-hub.ts     # 无缝叠层多视频中枢状态机
    │   ├── use-hand-control.ts  # 离线摄像头手势追踪与防抖锁定
    │   └── use-audio-cues.ts    # 引擎轰鸣与能量闪切音效管理
    ├── lib/
    │   ├── vulcan.ts            # 四形态配置与中枢路径规划
    │   ├── gesture.ts           # 关节夹角四手势分类器
    │   └── radar-draw.ts        # 右下角隐私手部骨骼线框雷达绘制
    └── pages/HomePage/
        ├── HomePage.tsx         # 主体感舱页面与快捷键/纯净模式控制
        └── sections/            # VideoStage / FormDock / HandRadar / Hud
```

---

## 📄 License

- 本项目源码与文档基于 [MIT License](LICENSE) 开源，欢迎自由二次创作或替换为你自己的原创角色与视频素材。
- `public/vendor/mediapipe/` 内置离线模型与运行库归 Google MediaPipe 所有，遵循其目录内附带的 [Apache-2.0 LICENSE](public/vendor/mediapipe/LICENSE) 与 [NOTICE](public/vendor/mediapipe/NOTICE)。
