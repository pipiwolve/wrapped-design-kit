# 04 · 动效编排与幕布转场原理

## 1. 动效令牌与时长表

| 动效 | CSS 类 / keyframes | 时长与曲线 | 触发方式 |
|---|---|---|---|
| 幕布对滑转场 | `.hg-curtain.next / .prev`（`hgNext` / `hgPrev`） | `480ms cubic-bezier(.22,1,.36,1)` | `story.goTo(idx)` 切页 |
| 逐行遮罩升起 | `.hz-mask > .hz-up`（`hzUp`） | `900ms cubic-bezier(.22,1,.36,1)`，初态 `translate3d(0,112%,0)` | 插入 DOM 自动播放，延迟由 `--d` 控制 |
| 淡入上浮 | `.hz-fade`（`hzFade`） | `700ms cubic-bezier(.22,1,.36,1)`，初态 `opacity:0; translateY(10px)` | 同上 |
| 纵向生长（柱图） | `.wr-day`（`wrDay`） | `620ms cubic-bezier(.2,1.2,.4,1)`（带回弹），从底部 `scaleY(0→1)` | 用于 24h 柱图、日历柱 |
| 横向生长（横条） | `.wr-bar` / `.wk-bar-fill`（`wrBar`） | `950ms cubic-bezier(.22,1,.36,1)`，从左侧 `scaleX(0→1)` | 用于横条排行、能力条 |
| 进度胶囊填充 | `.tp-prog.run`（`hzPillProg`） | `linear var(--dur)`，从左 `scaleX(0→1)` | 自动播放剩余时间可视化 |

统一缓动变量 `--ease-hz: cubic-bezier(.22,1,.36,1)`（俗称 easeOutExpo 变体）：起步干脆、收尾绵长柔和，是 Apple Keynote 与 T3 Wrapped 质感的核心。

## 2. 幕布对滑转场的实现原理（为什么要写两层 div？）

代码在 `createStory` 的 `goTo()` 中，结构如下：

```html
<div class="hg-curtain next" style="--curtain-bg: 旧页背景色">
  <div class="hg-curtain-inner"></div>
</div>
```

配合动画：
- 外层 `hgNext`：`translateX(0 → 100%)`（整块幕布向右滑走）
- 内层 `hgNextInner`：`translateX(0 → -100%)`（内容反向向左滑，抵消外层位移）

**为什么要这么设计？**
1. `goTo()` 会**立即**把新页面渲染出来（替换 `stage.innerHTML`），新页面自己身上的 `.hz-up` / `.hz-fade` 动画同时开始播放。
2. 与此同时，一块**旧页面背景色**的幕布覆盖在新页面上，向右滑走，露出底下正在动的新页面。
3. 内层反向位移（`hgNextInner`）保证幕布滑出时是**整体平移**而不是被挤压变形（这是 T3 官方 Wrapped 的经典细节）。本库幕布为纯色，内层位移保持兼容，如果你以后在幕布里放 logo 或章节大字，内层位移能防止文字被拉伸。
4. 反向翻页（`prev`）时方向完全镜像：幕布从右侧进来盖住旧页、向左滑出露出新页。

## 3. 逐行延迟编排（Stagger）建议

不要所有元素同时 `--d:0ms` 冲出来，也不要拖太久。推荐节奏（对应 `tokens.motion.stagger`）：

| 元素 | 推荐 `--d` | 工具函数 |
|---|---|---|
| 眉标 kicker | `40ms` | `fade(html, 40)` |
| 标题第 1 行 | `100ms` | `up(line1, 100)`（`shell` 已内置） |
| 标题第 2 行 | `210ms` | `up(line2, 210)`（`shell` 的 `title2` 已内置） |
| 副标题 line | `320ms` | `fade(html, 320)`（`shell` 已内置） |
| 第 1 组卡片/指标 | `360ms` 起，每张递增 `60–80ms` | `fade(cardHtml, 360 + i * 70)` |
| 底部 CTA 按钮组 | `600–640ms` | `styleAt(620, 'position:...')` |

**实用 API：`styleAt(ms, extraCss)`** —— 返回完整的 `style="--d:300ms;position:absolute;..."` 字符串。
当你给一个元素同时设置入场延迟和绝对定位时，**一定要用 `styleAt` 合成一个 `style` 属性**，千万不要写两个 `style="..."`！HTML 规范规定同名重复属性以**第一个**为准，第二个会被直接丢弃（详见 [09 · 踩坑手册](09-pitfalls-and-lessons.md) 第 1 条，这是原版实战中真实踩过的页面塌陷根因）。

## 4. 数字滚动 `runCountUps`

- 由 `cnt(val, dec, suffix, delayMs, comma)` 生成占位 `<span data-count="...">0</span>`，Story 引擎每次渲染分镜后自动调用 `runCountUps(stage)`。
- 使用 `requestAnimationFrame` + **四次方缓出**（`1 - Math.pow(1 - p, 4)`），默认时长 `1100ms`。
- 支持 `data-comma="1"` 千分位格式化（如 `1,284`）。
- 在 `prefers-reduced-motion: reduce` 下直接显示最终值，不做滚动。
- 手动在普通页面（非 Story 引擎）里用时，调用 `runCountUps(document.getElementById('容器'))` 即可；返回一个清理函数可取消未完成的动画帧。

## 5. 自动播放进度胶囊：暂停/恢复为什么不能重写 innerHTML？

原版踩过的坑：暂停按钮原本通过重写整个按钮的 `innerHTML` 来换图标，结果按钮里的 `<span class="tp-prog">` 被销毁重建，进度条动画**重新从 0 开始跑**——用户点一下暂停，剩余时间被重置成完整时长！

本库的正确做法（已内置在 `createStory` 的 `setPaused` 中）：

1. `.tp-prog` 节点保持不变，只 `classList.toggle('hold', state.paused)`，依靠 CSS `animation-play-state: paused` **原地冻结进度**。
2. 只更新旁边 `.tp-txt` 子容器的图标与文字（`播放` / `暂停`）。
3. 切页（`renderCurrent`）时才重建 transport，并给新页面的进度条设置 `--dur` 为本页 `slide.dur` 毫秒数；监听 `animationend`（且校验 `ev.animationName === 'hzPillProg'`）触发下一页。
4. 进入简报模式或浏览器标签切到后台（`visibilitychange`）时，给进度条加 `.hold` 类，回来后移除，自动续播。

## 6. 无障碍与降级（`prefers-reduced-motion`）

在 `styles/wrapped-kit.css` 底部：

- 当系统开启「减少动态效果」时，所有文字/幕布/生长动画时长强制缩至 `1ms`、延迟归零，流动虚线 `.flow-line` 与呼吸点 `.pulse-dot` 停止循环。
- JS 侧 `prefersReducedMotion()` 为 true 时：`createStory` 初始状态自动设为暂停（`paused: true`），不自动翻页；`goTo` 不插入幕布层；`runCountUps` 直接落最终数值；`createIsoCity` 建筑直接以最终高度绘制。
