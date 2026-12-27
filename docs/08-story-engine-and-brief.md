# 08 · Story 引擎、内嵌模式与简报打印

## 8.1 最小完整示例

`createStory(options)` 返回一个控制实例，封装了舞台 DOM、顶部进度条、目录抽屉、底部胶囊 transport、简报层以及所有事件监听。

```js
const story = window.WrappedKit.createStory({
  slides: [...],
  // 不传 root 时：非 inline 自动在 document.body 上创建全屏 .hz-root
  // inline: true 时传 container，在指定容器内创建播放器
});
```

## 8.2 配置参数全表

| 参数 | 类型 / 默认值 | 说明 |
|---|---|---|
| `slides` | `Array<Slide>`（必填） | 分镜数组，结构见下节 |
| `root` | `HTMLElement`（可选） | 复用已有的 `.hz-root` 容器；不传则自动创建 |
| `container` | `HTMLElement`（可选） | `inline: true` 时挂载到的父容器 |
| `inline` | `boolean`（默认 `false`） | 是否容器内嵌模式（加 `.wk-inline`，相对定位、`height:100%`） |
| `startIndex` | `number`（默认 `0`） | 初始页码（从 0 开始） |
| `autoplay` | `boolean`（默认 `true`） | 是否初始自动播放；系统开启 `prefers-reduced-motion` 时强制为 `false` |
| `defaultDur` | `number`（默认 `9500` ms） | 当某页没写 `dur` 时的默认停留时长 |
| `loop` | `boolean`（默认最后一页回封面） | 当前实现中最后一页点「下一页 / 重播」均回到第 0 页 |
| `coverLabel` / `prevLabel` / `nextLabel` / `replayLabel` | `string` | 自定义 transport 文案（默认 `封面` / `上一页` / `下一页` / `重播`） |
| `tagline` | `string` | 左上角默认眉标文字（优先显示当前 slide 的 `tagline` / `label`） |
| `menuButton` | `boolean`（默认 `true`） | 右上角是否显示「目录」按钮 |
| `menuTitle` | `string` | 目录抽屉顶部提示文字 |
| `keyboard` | `boolean`（默认 `true`） | 是否启用键盘导航 |
| `swipe` | `boolean`（默认 `true`） | 是否启用触屏左右滑动翻页 |
| `pauseOnHidden` | `boolean`（默认 `true`） | 切到其他浏览器标签页时是否暂停进度条 |
| `renderBrief` | `function(el, ctx)`（可选） | **传入后自动启用简报模式**并在右上角显示「完整简报」按钮；函数负责往 `el` 里填简报 HTML |
| `briefTitle` / `briefButtonLabel` / `briefNavHtml` | `string` | 简报左上角标题 / 右上角按钮文字 / 吸顶导航链接 HTML（如 `<a href="#b-plan">行动</a>`） |
| `storageNamespace` | `string`（默认 `'wdk-story'`） | 勾选清单 localStorage 命名空间 |
| `storageKey` | `string`（默认 `'checked'`） | 勾选状态存储键 |
| `storage` | `Store`（可选） | 传入自定义 `createStore()` 实例（用于多个播放器共享存储） |
| `onChange` | `function(index, slide)` | 每次翻页回调 |
| `onSlideMount` | `function(slide, ctx)` | **分镜 DOM 插入后调用**；可返回 `cleanup()` 函数，引擎在下次切页/销毁前自动调用（挂载 Canvas/ECharts 必用） |
| `onAction` | `function(action, target, ctx, event)` | 自定义 `data-action` 处理器。**返回 `true` 表示已消费**（阻止默认与冒泡），返回 `false`/`undefined` 继续走内置处理或外部监听 |

## 8.3 单个 Slide 对象结构

| 字段 | 说明 |
|---|---|
| `id` | 唯一标识字符串 |
| `label` | 在目录抽屉与顶部眉标显示的中文标题 |
| `chap` | 章节短标签（如 `'开场'`、`'01 卡点'`），显示在目录项右侧 |
| `dur` | 自动播放停留毫秒数；设为 `0` 或放在最后一页可关闭本页进度条 |
| `look` | 主题对象（直接写 `THEMES['ivory-cobalt']`，或自定义 `{ bg, accent, ... }`） |
| `hideTopProgress` | 布尔值：封面页设为 `true` 隐藏顶部分段细进度条（视觉更干净） |
| `tagline` | 可选：单独指定本页左上角眉标文字（覆盖 `label`） |
| `render(vp, ctx)` | 返回本页 HTML 字符串。`vp` 为 `slideMetrics` 结果；`ctx` 包含 `{ index, goTo, next, prev, openBrief, store, toast, copyText, ... }` |

## 8.4 返回值实例方法

| 方法 | 说明 |
|---|---|
| `story.goTo(i)` | 跳到第 `i` 页（带幕布转场动画） |
| `story.next()` / `story.prev()` | 下一页 / 上一页 |
| `story.togglePause()` / `story.pause()` / `story.play()` | 切换暂停 / 暂停 / 播放 |
| `story.openBrief(hash?)` / `story.closeBrief()` | 打开简报（可选锚点如 `'#b-plan'` 平滑滚动定位）/ 关闭简报 |
| `story.refresh()` | 无入场动画地重绘当前页（例如切换分享卡横竖版后调用） |
| `story.getChecks()` / `story.store` | 获取当前勾选状态对象 / 底层存储实例 |
| `story.destroy()` | **彻底销毁实例**：取消 rAF、调用当前页的 `onSlideMount` 清理函数、移除所有事件监听、移除自动创建的 DOM。SPA 路由离开时务必调用 |

## 8.5 全屏模式 vs 容器内嵌（`inline`）模式

| 维度 | 全屏模式（默认） | 内嵌模式（`inline: true`） |
|---|---|---|
| `.hz-root` 定位 | `position: fixed; inset: 0; z-index: 10` | `position: relative; width: 100%; height: 100%; border-radius: inherit` |
| 键盘方向键 | 全局响应（输入框聚焦时忽略） | **仅当鼠标悬停在播放器内，或键盘焦点在播放器内时才响应**（防止用户往下滚动博客时被方向键劫持） |
| 简报层 | 打开时隐藏故事层并锁 body 滚动 | 打开时故事层设透明并锁 body 滚动，简报全屏浮出，体验一致 |
| 容器高度要求 | 不需要 | 外层容器必须有明确高度（例如 `style="height:540px"`），否则 `height:100%` 为 0 |
| `slideMetrics` | 基于 stage 实际像素计算 | 同样基于 stage 实际像素计算；高度 `<480px` 自动进入 `tiny` 模式隐藏副标题 |

## 8.6 内置与自定义 `data-action` 一览

**内置（由 Story 引擎自动处理）**：

| `data-action` 值 | 作用与配套属性 |
|---|---|
| `wk-prev` / `wk-next` | 上一页 / 下一页 |
| `wk-jump` | 跳页，配 `data-idx="3"` |
| `wk-start` | 开始故事：取消暂停并跳到 `data-idx`（默认 `1`）指定的页 |
| `wk-toggle-pause` | 暂停 / 继续自动播放 |
| `wk-menu` | 开关右上角目录抽屉 |
| `wk-open-brief` / `wk-close-brief` | 打开简报（可选 `data-hash="#sec"`）/ 关闭简报 |
| `wk-print` | 调用 `window.print()` |
| `wk-toggle-card` | 展开/折叠最近的 `.b-card` |
| `wk-toggle-row` | 展开/折叠最近的 `.s-row` |
| `wk-check` | 切换最近的 `[data-check-wrap]` 勾选状态并持久化 |
| `wk-reset-checks` | 清空全部勾选并弹 Toast |
| `wk-copy` | 复制 `data-copy` 或 `data-copy-from`（CSS 选择器）指向元素的文本，配 `data-copy-toast` 自定义成功提示 |

**自定义 `data-action`**：
在你自己的元素上写 `data-action="my-export"`，然后在 `createStory({ onAction(action, target, ctx) { if (action === 'my-export') { ...; return true; } } })` 里处理即可。注意 `onAction` 对**所有** `data-action` 都会先触发一次，所以内置 action 的名字（`wk-*`）不要在你的回调里误拦截。

**注意全局外部监听去重**：如果你的页面在 `document` 上也写了兜底 `wk-copy` / `wk-check` 监听器（例如陈列馆中同时存在非 Story 的普通 HTML 区域），请先判断 `if (e.target.closest('.hz-root, .brief')) return;`，避免同一次点击在 Story 里和 document 里被处理两次。

## 8.7 键盘快捷键与手势

| 按键 / 手势 | 行为 |
|---|---|
| `→` / `PageDown` / 左滑（`dx < -44` 且横向为主） | 下一页 |
| `←` / `PageUp` / 右滑（`dx > 44` 且横向为主） | 上一页 |
| `Home` / `End` | 跳到封面 / 最后一页 |
| `Space`（空格，焦点不在按钮或输入框上时） | 暂停 / 继续自动播放 |
| `M` | 打开/关闭分镜目录抽屉 |
| `B` | 打开 / 关闭完整简报（未配置 `renderBrief` 时无效果） |
| `Esc` | 优先关目录抽屉 → 其次关简报 |
| 点顶部细进度分段 | 跳到对应分镜 |

## 8.8 简报模式与打印存 PDF

简报样式类全部以 `.b-` 开头，视觉上是米白纸感底 `#F6F4EE` + 黑色粗分割线 + 白卡片，非常像一份高级咨询报告：

- 骨架：`.b-hero`（`.b-eyebrow` 眉标、`h1`、`.sub` 导语、`.b-kpis > .b-kpi` 指标格）
- 章节：`.b-sec` + `.b-sec-h`（`h2` + `.tag` 胶囊标签）
- 速览三卡：`.b-tldr`（3 列，≤980px 自动变 1 列）
- 详情卡与双列：`.b-card-w`、`.b-grid-2`
- 表格：外层 `.b-table-wrap`（横向滚动保护），内层 `<table class="b-table">`
- 代码块：`pre.codebox`（深色底等宽字，横向滚动）
- 按钮：`.btn-dark`（黑底）、`.btn-light`（白底描边）

**打印样式已内置在 CSS 的 `@media print` 中**：
1. 隐藏 `.hz-root`、`.b-nav` 和带 `.no-print` 的元素；
2. 强制 `.brief` 展开为正常文档流（`position:static; overflow:visible`），背景纯白；
3. `.b-card-w`、`.b-kpi`、`.b-table tr` 设置 `break-inside: avoid`，避免卡片和表格行被打印分页拦腰截断。

用户点击简报右上角的「打印 / 存 PDF」按钮（`data-action="wk-print"`）后，在系统打印对话框里选「另存为 PDF」即可导出干净的文字版报告。
