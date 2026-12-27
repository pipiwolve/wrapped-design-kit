# Wrapped Design Kit 设计知识库

这是本组件库的**知识库首页**。代码怎么写看仓库根目录 [`README.md`](../README.md)；**为什么这么设计、什么场景用哪个组件、改样式不能踩什么坑**，都沉淀在这里。

## 5 分钟上手路径

1. **先看** [`showcase/demo-report.html`](../showcase/demo-report.html)（双击浏览器打开），用 `←` `→` 翻页、`空格` 暂停、`B` 看简报、`M` 打开目录，建立整体体感。
2. **再逛** [`showcase/index.html`](../showcase/index.html)，在组件陈列馆里点一遍 16 套色板、内嵌播放器、卡片展开、勾选清单和分享卡导出。
3. **抄模板**：复制 `demo-report.html`，把 `SLIDES` 数组换成你的内容，每个页面用 `look: THEMES['主题名']` 选一套配色。
4. **查细节**：遇到具体组件怎么传参、怎么排版不溢出，查下面的分册。

## 知识库目录

| 篇目 | 解决什么问题 | 什么时候读 |
|---|---|---|
| [01 · 设计哲学与叙事结构](01-design-principles.md) | 为什么 Wrapped 不是 PPT，也不是 Dashboard；8 步叙事弧线与深浅交替节奏 | 准备动手写一份新报告前 |
| [02 · 设计令牌与主题配色](02-tokens-and-color.md) | 7 个颜色角色分别干什么、`onAccent` 深字规则、16 套预设色卡与对比度标准 | 选配色、改颜色、加新主题时 |
| [03 · 字体层级与响应式版式](03-typography-and-layout.md) | 负字距与字重规范、`slideMetrics` 字号公式表、安全区与滚动区用法 | 标题放不下、手机端字太小或重叠时 |
| [04 · 动效编排与幕布转场](04-motion-and-transitions.md) | 幕布对滑双层反向位移原理、`--d` 延迟编排、为什么暂停不能重渲染按钮 | 调动画、加自定义入场效果时 |
| [05 · 数据组件手册](05-components-data.md) | KPI 滚动数字、堆叠占比条、横条排行、24h 柱图、可展开排行行 `.s-row` | 做数字页、分布页、排行页时 |
| [06 · 卡片与行动组件手册](06-components-cards-actions.md) | 可展开卡 `.b-card`、标签 `.tagpill`/`.badge`、对话气泡、话术复制卡、勾选清单、Toast | 做观点论证页、话术页、行动清单页时 |
| [07 · 视觉与导出组件手册](07-components-visuals-export.md) | 镜像倒影封面、SVG 链路断点图、等距城市画布 `createIsoCity`、分享卡 PNG 导出 | 做封面、链路图、称号页、分享页时 |
| [08 · Story 引擎、内嵌与简报](08-story-engine-and-brief.md) | `createStory` 全参数表、全屏与 `inline` 区别、生命周期钩子、简报模式与打印 | 集成引擎、嵌入网页、定制简报时 |
| [09 · 实战踩坑手册](09-pitfalls-and-lessons.md) | 16 个真实浏览器调试里踩过并修好的坑（含症状、根因、正确写法） | **改样式/写新页前建议先扫一遍** |
| [10 · AI Agent 组装手册](10-agent-playbook.md) | 如何把一堆原始资料交给 AI，按标准流程产出合规 Wrapped 报告与验收清单 | 让 AI 帮你做报告、写自动化生成脚本时 |

## 组件速查矩阵（需求 → 用什么）

| 我想要…… | 用什么类 / 函数 | 详细文档 |
|---|---|---|
| 开场大字 + 底部色带镜像倒影 | `.sl-title` + `transform:scaleY(-1)` + 渐隐 mask | [07](07-components-visuals-export.md) |
| 一排会滚动变大的核心数字 | `cnt(val, dec, suffix, ms, comma)` + `.cardbox` | [05](05-components-data.md) |
| 多个方案占比对比 | `.wk-stack` 堆叠条 / `.wk-bars` 横条 | [05](05-components-data.md) |
| 6 个论点，默认只露一句话 | `.b-card` + `data-action="wk-toggle-card"` | [06](06-components-cards-actions.md) |
| 一张流程图指出「断在哪一环」 | 内联 `<svg>` + `.flow-line` + `.pulse-dot` | [07](07-components-visuals-export.md) |
| 一年/一月每天的热力城市楼群 | `createIsoCity(canvas, data, opts)` | [07](07-components-visuals-export.md) |
| 一键复制整段沟通话术 | `data-action="wk-copy"` + `data-copy` / `data-copy-from` | [06](06-components-cards-actions.md) |
| 行动清单可勾选且刷新不丢 | `.chk` + `data-check-wrap` + `data-action="wk-check"` | [06](06-components-cards-actions.md) |
| 让用户下载一张海报/分享图 | `downloadSharePNG('port' \| 'land', cfg)` | [07](07-components-visuals-export.md) |
| 长文证据、表格、代码块和打印 PDF | `renderBrief` + `.b-card-w` / `.b-table` / `pre.codebox` | [08](08-story-engine-and-brief.md) |
| 把播放器嵌进我的博客/文档里 | `createStory({ inline: true, container })` | [08](08-story-engine-and-brief.md) |

## 维护规范（后续往这个库里加东西时遵守）

1. **Tokens 只改 `tokens/tokens.json`**，然后跑 `npm run build` 同步到 `src/looks.js` 与 `dist/wrapped-kit.js`，不要只手改 `dist`。
2. **改完必跑 `npm test`**：它会校验 JS/HTML 语法、Markdown 相对链接（防止 GitHub 死链）以及敏感信息（内部 IP、APPID、密钥、手机号、密码），任一不过都会拒绝通过。
3. **新组件三件套**：CSS 类写进 `styles/wrapped-kit.css` → live demo 加进 `showcase/index.html` → 在对应 `docs/05~07` 分册补一行用法说明。
4. **不引外部 CDN**：本库最大的价值之一是「拷进内网或断网环境双击就能用」。任何外部字体、图标库、图表库都不要默认引入（图标用内联 SVG，见 `ICONS`）。
5. **每个截图素材**放 `docs/assets/`，Markdown 里用相对路径引用（如 `./assets/showcase-palette.png` 或根 README 的 `docs/assets/...`）。
