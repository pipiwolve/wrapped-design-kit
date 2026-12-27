# 03 · 字体层级与响应式版式

## 1. 字体栈与排版参数

```css
--sans: "Inter Variable","Inter",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
--mono: "JetBrains Mono","SFMono-Regular",Consolas,"Cascadia Mono",monospace;
```

排版参数规范（继承 T3 Wrapped 的字体气质）：

- **标题 `.sl-title`**：`font-weight: 800`、`line-height: 1.08`、`letter-spacing: -0.035em`、`margin-left: -0.03em`（光学对齐左边，抵消粗体字形左侧留白）、`text-wrap: balance`。
- **封面主标题 / KPI 大数字**：字重 `850`（系统不支持可变字重时会自动回退到 800/900 最接近档），字距 `-0.045em` 到 `-0.06em`（英文与数字在负字距下才有海报感）。
- **kicker 眉标 `.sl-kicker`**：`12px / 700 / 大写 / letter-spacing: .08em`，左侧自带一条 `18px × 3px` 的 `accent` 色小横条。
- **副标题 `.sl-line`**：`14–20px / 500 / line-height 1.5 / color: var(--hg-dim)`，里面的 `<b>` 会自动变成 `var(--hg-ink)` 色，所以**在副标题里用 `<b>` 标重点**非常好看。
- **代码与 ID `.mono`**：使用等宽字体栈，字号 `0.88em`。

## 2. 响应式度量 `slideMetrics(w, h)`

不要在 slide 里自己写死 `top: 80px`，统一调用 `shell(vp, {...})`，`vp` 由 Story 引擎根据舞台实际宽高算好传给你：

```js
const vp = slideMetrics(width, height); // Story 引擎内部已自动调用
// 返回：{ w, h, m, portrait, compactH, tiny, top, bottom, hs }
```

| 字段 | 含义与计算规则 | 使用建议 |
|---|---|---|
| `portrait` | `w < h`（竖屏，如手机竖屏或竖版卡片） | 用来决定网格列数（竖屏 2 列或 1 列，桌面 4 列） |
| `compactH` | `h < 700`（矮屏笔记本或矮卡片） | 开启紧凑上下边距、缩小标题字号 |
| `tiny` | `h < 480`（主要用于 inline 小卡片播放器） | `shell` 自动隐藏副标题 `line`，防止小舞台溢出 |
| `m` | 页面左右安全边距：`clamp(20, w * 0.042, 72)` px | 已通过 `--hz-m` CSS 变量自动生效（`padding: 0 var(--hz-m)`） |
| `top` | 顶部安全区（给顶部分段进度条和按钮让位）：普通桌面 `96`、竖屏 `88`、compact `76`、`tiny` `62` | `shell` 自动用作 `.sl-wrap` 的 `top` |
| `bottom` | 底部安全区（给底部胶囊 transport 让位）：普通桌面 `82`、竖屏 `72`、compact `64`、`tiny` `60` | `shell` 自动用作 `.sl-wrap` 的 `bottom` |
| `hs` | 标题推荐字号：桌面 `clamp(28, min(3.9vw, 6.6vh), 60)`；竖屏上限 `44`；compact 上限 `36`；`tiny` 上限 `28` | 标题较长时可在 `hs` 基础上乘 `0.85` 手动再缩一点 |

## 3. `shell(vp, options)` 标准骨架

90% 的正文分镜都可以直接用 `shell()` 生成一致的布局结构：

```js
render(vp) {
  return shell(vp, {
    kicker: '01 · 多轮消歧',                       // 可选
    title: '问题不在代码，在<span class="acc">上下文</span>。', // 第 1 行（自动遮罩升起）
    title2: '第二行也很短。',                       // 可选第 2 行（延迟 210ms 升起）
    line: '追问的 TTS 不在模型上下文里，<b>第二轮它根本不记得自己问过什么</b>。', // 可选
    scroll: true,                                 // 默认 true：body 溢出时内部滚动并带底部渐隐提示
    body: '<div class="cardbox">...</div>'
  });
}
```

**结构**：`.sl-wrap`（绝对定位在 `top/bottom` 安全区内，flex 纵向布局）→ `.sl-head`（不收缩）+ `.sl-body.scroll-area`（`flex:1; min-height:0`）。

**为什么 `.sl-body` 要有 `min-height:0`？**
在 Flexbox 中，子元素的默认 `min-height` 是 `auto`（等于内容高度），不设置 `min-height:0` 的话，长内容会把卡片**撑破舞台底部、盖住 transport 按钮**，而不是在 `.scroll-area` 内部滚动。这是移动端卡片页最常见的事故之一。

## 4. 手机上放不下的内容怎么办？

1. **首选：减少内容或精简文案**，让一屏放得下（报告阅读体验最好）。
2. **次选：局部滚动 + 渐隐提示**。`shell` 默认给 `.sl-body` 加了 `scroll-area` 类，Story 引擎会自动检测 `scrollHeight > clientHeight`，并给超出滚动的区域加底部渐隐遮罩：
   `linear-gradient(#000 89%, rgba(0,0,0,.25) 100%)`，提示用户「下面还有内容可以滑」。
3. **横向绝不滚动**。写卡片网格统一用 `minmax(0,1fr)`（例如 `grid-template-columns: repeat(2, minmax(0,1fr))`），不要用 `repeat(2, 1fr)`——后者遇到长英文单词或长路径时会被最小内容宽度撑爆横向溢出。长路径/代码加 `word-break: break-all` 或放进 `.b-table-wrap`（横向滚动容器）。

## 5. 按钮与图标尺寸规范

- `.cta-btn`（主行动按钮）：高圆角 `14px`，`padding: 12px 22px`，内边距较宽，适合封面或结尾页。
- `.copy-btn`（次级/复制按钮）：`padding: 7px 13px`，适合卡片右上角「复制话术」。
- `.tp-btn`（底部 transport 胶囊）：高 `44px`（手机 `42px`），胶囊形，自带进度填充层 `.tp-prog`。
- **内嵌 SVG 图标铁律**：所有按钮里的 SVG 都必须在 CSS 里限制宽高（如 `.cta-btn svg { width:16px; height:16px; flex:none }`）。**不写宽高时浏览器给 SVG 的默认宽度是 300px**，会把按钮里的中文挤成竖排（见 [09 · 踩坑手册](09-pitfalls-and-lessons.md) 第 3 条）。
