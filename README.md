# Wrapped Design Kit · 叙事型报告设计材料库

> 把复杂的复盘、年报、发布回顾，做成像 **T3 Code Wrapped** 一样让人愿意一页页读完的故事。

仓库地址：<https://github.com/pipiwolve/wrapped-design-kit> · 设计知识库入口：[`docs/README.md`](docs/README.md)

![Wrapped Design Kit 预览](docs/assets/cover-preview.png)

一套 **零运行时依赖** 的 Vanilla CSS / JavaScript 设计系统与组件库。它把年度报告式叙事（章节独立配色、幕布对滑转场、逐行遮罩升起、底部胶囊自动播放、等距城市画布、分享卡 PNG 导出、双模式简报）沉淀成了可以直接拿来组装新报告的组件、设计令牌与知识库。

## 快速开始（30 秒跑起来）

不需要 `npm install`，没有任何第三方依赖。

### 方式一：双击即开（最省事，`file://` 离线可用）

直接复制 [`showcase/demo-report.html`](showcase/demo-report.html)，改里面的 `SLIDES` 数组就行：

```html
<link rel="stylesheet" href="./styles/wrapped-kit.css" />
<script src="./dist/wrapped-kit.js"></script>
<script>
  const { createStory, THEMES, shell, cnt } = window.WrappedKit;

  const story = createStory({
    slides: [
      {
        id: 'p1', label: '核心数字', dur: 9000,
        look: THEMES['midnight-coral'],
        render(vp) {
          return shell(vp, {
            kicker: 'ANNUAL WRAPPED',
            title: '这一年，<span class="acc">都在这了</span>。',
            body: `<div class="cardbox">产出 <b>${cnt(128.4, 1, ' 万')}</b></div>`
          });
        }
      }
    ]
  });
</script>
```

> 为什么有 `dist/wrapped-kit.js`？因为浏览器禁止在 `file://` 协议下直接 `import` ES Module（CORS 限制）。我们同时维护了标准 ESM 源码（`src/`）与离线单文件打包产物（`dist/wrapped-kit.js`，IIFE 挂载 `window.WrappedKit`），运行 `npm run build` 可从源码一键重新生成产物。

### 方式二：工程内引用（ES Module）

```js
import { createStory, THEMES, applyLook, createIsoCity, downloadSharePNG } from './src/story.js'; // 或按模块分别引入 src/*.js
```

### 本地预览与自检

```bash
# 重新构建 dist 并同步 tokens 到源码
npm run build

# 全量自检（JS/HTML 语法、Markdown 死链、敏感信息扫描、CSS 配平）
npm test

# 启动本地静态服务器：http://127.0.0.1:8787
npm run serve
```

## 两个直接可看的页面

| 文件 | 作用 | 打开方式 |
|---|---|---|
| [`showcase/index.html`](showcase/index.html) | **组件陈列馆**：12 大分区 live demo、16 套色板实时换肤与 WCAG 对比度徽章、inline 内嵌播放器、城市画布、话术复制、勾选持久化、分享卡实时预览下载 | 双击离线打开（或 `npm run serve`） |
| [`showcase/demo-report.html`](showcase/demo-report.html) | **全屏双模式报告模板**：7 页完整 Wrapped 分镜（含镜像封面、章节页、KPI、卡片、城市画布、分享卡）+ 完整简报模式 + 打印样式 | 双击离线打开（适合作为新报告起点） |

![组件陈列馆](docs/assets/showcase-palette.png)

![内嵌 Story 播放器](docs/assets/showcase-story-inline.png)

更多实拍效果：等距城市画布 [`docs/assets/demo-report-city.png`](docs/assets/demo-report-city.png) · 手机竖屏封面 [`docs/assets/mobile-cover.png`](docs/assets/mobile-cover.png) · 陈列馆城市画布 [`docs/assets/showcase-city.png`](docs/assets/showcase-city.png)

## 核心特性

- **16 套角色化主题色板（LOOKS）**：每套含 `bg / ink / dim / accent / onAccent / chrome / dark` 七个角色，荧光浅色按钮自动配深字（`onAccent`），一键切换整个分镜配色。
- **T3 同款幕布对滑转场**：480ms `cubic-bezier(.22,1,.36,1)`，幕布色取「切走前那一页的背景色」，内外层反向位移抵消视差。
- **逐行遮罩升起与生长动画**：`.hz-mask > .hz-up`、`.hz-fade`、`.wr-day` 弹性柱图、`.wk-bar-fill` 横条生长、`rAF` 数字滚动（支持千分位与小数位）。
- **Story 状态机引擎（`createStory`）**：自动播放与原地暂停续播、分段进度条跳页、底部胶囊 transport、目录抽屉、键盘（`←` `→` `Space` `M` `B` `Esc` `Home` `End`）、触屏滑动、切后台自动暂停、`prefers-reduced-motion` 降级。
- **既能全屏，也能内嵌**：`inline: true` 可把 Story 播放器嵌进文档卡片或网页版块，鼠标悬停时才响应方向键，绝不劫持页面滚动。
- **交互开箱即用**：展开卡（`.b-card`）、展开行（`.s-row`）、勾选记忆清单（localStorage + 内存兜底）、一键复制话术（双路径 + Toast）全部通过 `data-action` 声明式触发，无需自己写事件监听。
- **等距城市画布（`createIsoCity`）**：DPR 高清适配、画家算法遮挡、多边形命中检测、绿色平地休息日、单个荧光标签平滑跟随鼠标。
- **分享卡 PNG 导出（`buildShareSVG` / `downloadSharePNG`）**：横版 16:9（2400×1350 导出）与竖版 3:4（1800×2400 导出），内置文字宽度估算与自动缩字号防溢出，纯 Blob 渲染零跨域污染。
- **故事 + 简报双模式**：故事页抓注意力，简报页（`.brief` / `.b-card-w` / `.b-table` / `pre.codebox`）放证据与行动清单，支持一键打印存 PDF。

## 设计知识库（`docs/`）

完整设计规范、组件 API、踩坑经验与 AI Agent 组装指南沉淀在 **[`docs/`](docs/README.md)** 知识库中：

1. [设计哲学与叙事结构](docs/01-design-principles.md)
2. [设计令牌与 16 套主题配色](docs/02-tokens-and-color.md)
3. [字体层级与响应式版式](docs/03-typography-and-layout.md)
4. [动效编排与幕布转场原理](docs/04-motion-and-transitions.md)
5. [组件手册（上）：数据可视化组件](docs/05-components-data.md)
6. [组件手册（中）：卡片、标签、对话与行动组件](docs/06-components-cards-actions.md)
7. [组件手册（下）：封面镜像字、链路图、城市画布与分享卡](docs/07-components-visuals-export.md)
8. [Story 引擎、内嵌模式与简报打印](docs/08-story-engine-and-brief.md)
9. [实战踩坑手册（16 个真实浏览器调试坑的症状、根因与修法）](docs/09-pitfalls-and-lessons.md)
10. [AI Agent 组装与验收手册](docs/10-agent-playbook.md)

## 目录结构

```text
wrapped-design-kit/
├── styles/wrapped-kit.css      # 全部核心样式、动画、响应式、打印与 reduced-motion
├── tokens/tokens.json          # 设计令牌单一事实来源（主题、动效、圆角、分享卡色板）
├── src/                        # 标准 ESM 模块源码（8 个模块）
│   ├── utils.js                #   图标、esc/clamp、up/fade/cnt、shell、slideMetrics、styleAt
│   ├── looks.js                #   THEMES/LOOKS、applyLook、deriveLook、WCAG 对比度
│   ├── countup.js              #   rAF 数字滚动
│   ├── clipboard.js            #   剪贴板双路径、Toast、已复制按钮反馈
│   ├── storage.js              #   localStorage + 内存兜底存储
│   ├── city.js                 #   等距城市画布
│   ├── share-card.js           #   分享卡 SVG 生成与 2x PNG 导出
│   └── story.js                #   Story 引擎与通用交互委托
├── dist/wrapped-kit.js         # 构建产物（IIFE，挂 window.WrappedKit，file:// 可直接 script 引入）
├── showcase/                   # 组件陈列馆与全屏报告模板
├── docs/                       # 设计知识库与预览截图
└── scripts/                    # build.mjs（打包+校验）、check.mjs（自检+敏感信息闸）、serve.mjs
```

## 来源与许可

- 本仓库采用 **[MIT License](LICENSE)**。
- 视觉语言与动效编排灵感来自 [T3 Code](https://github.com/pingdotgg/t3code) 官方 `/wrapped` 页面（MIT License）。本仓库所有代码均为**独立的 Vanilla JS / CSS 重新实现与组件化扩展**，与 T3 Code 维护团队无隶属关系。
- `showcase/` 与文档中的所有示例数据均为**虚构演示数据**，不包含任何真实项目、内部 IP、账号或凭据信息。
