# 05 · 组件手册（上）：数据可视化组件

本库的数据组件全部由纯 HTML + CSS 驱动（无 ECharts / D3 依赖），优点是：**秒开、矢量清晰、自动跟随主题色、截图/打印绝不模糊**。

## 5.1 KPI 滚动数字卡

适合 3–4 个核心数字并排展示。

- **CSS 类**：`.cardbox`（外框）+ 自定义大数字样式（参考 `showcase` 中的 `.kpi-big`：`font-size: clamp(30px,3.6vw,54px); font-weight:850; letter-spacing:-.045em; color:var(--hg-accent)`）+ `.key`（等宽数字 + 强调色）。
- **数字滚动工具**：`cnt(val, dec = 0, suffix = '', delayMs = 140, comma = false)`。

```js
// 生成：<span data-count="128.4" data-dec="1" data-suffix=" 万" data-ms="140">0</span>
cnt(128.4, 1, ' 万', 140);

// 带千分位：显示 1,284,500
cnt(1284500, 0, '', 140, true);
```

**网格写法**（务必用 `minmax(0,1fr)` 防横向撑破，竖屏降到 2 列）：

```js
const cols = vp.portrait ? 2 : 4;
const html = `<div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:${vp.portrait ? '10px' : '16px'}">
  <div class="cardbox">
    <div style="font-size:clamp(28px,3.6vw,54px);font-weight:850;letter-spacing:-.045em;color:var(--hg-accent)">${cnt(72.5, 1, ' 亿')}</div>
    <div style="font-size:14px;font-weight:800;margin-top:8px">累计处理量</div>
    <div style="font-size:12px;color:var(--hg-dim);margin-top:4px">含缓存命中数据</div>
  </div>
</div>`;
```

**注意**：`cnt()` 输出的是初始为 `0` 的占位 span，必须处于已插入文档的容器内才会被 `runCountUps` 激活（Story 引擎自动处理；手动使用时调 `runCountUps(containerEl)`）。因此 SSR 或纯静态阅读场景不适用，本库面向浏览器端交互展示。

---

## 5.2 堆叠占比条（`.wk-stack`）

适合展示 2–5 个分组的构成比例（如渠道占比、时间分配、模型占比）。

```html
<div class="wk-stack">
  <span style="flex:0 0 62%;background:#F08A5D"></span>
  <span style="flex:0 0 24%;background:#7DE3FF"></span>
  <span style="flex:0 0 14%;background:#C4B5FD"></span>
</div>
<!-- 图例单独放下方一行小字，带 8×8 色块 -->
```

- 宽度用 `flex: 0 0 XX%` 声明，切换不同口径的数据时只需改 `flex-basis`，自带 `.35s` 平滑过渡。
- 分段之间可以留 `2px` 缝隙（给子元素加 `margin-right:2px`）增强分割感。

---

## 5.3 横条排行（`.wk-bars`）

适合方案命中率、部门耗时占比等排行对比。

```html
<div class="wk-bars">
  <div class="wk-bar-row">
    <span>方案 A</span>
    <div class="wk-bar-track"><div class="wk-bar-fill" style="width:84%"></div></div>
    <b style="font-variant-numeric:tabular-nums">84%</b>
  </div>
</div>
```

- 三列网格：`minmax(90px,auto) 1fr auto`（标签列、弹性轨道列、数值列）。
- `.wk-bar-fill` 自带 `wrBar` 生长动画，用 `style="width:84%; --d:120ms"` 错开每行的启动时间（后面的行依次延迟 `120ms`、`240ms`），视觉上有层层推进的节奏感。

---

## 5.4 24 小时 / 周期柱图（`.wr-day`）

用弹性曲线 `cubic-bezier(.2,1.2,.4,1)` 从底部弹起的柱状图。

```js
const hours = [2, 1, 0, 1, 4, 12, 25, 38]; // 你的数值数组
const maxV = Math.max(...hours, 1);
const html = `<div style="display:flex;align-items:flex-end;gap:4px;height:120px">` +
  hours.map((v, i) => `<div style="flex:1;height:100%;display:flex;align-items:flex-end" title="第 ${i} 时段：${v}">
    <div class="wr-day" style="--d:${i * 24}ms;width:100%;height:${Math.max(3, (v / maxV) * 100)}%;background:${v > maxV * 0.7 ? 'var(--hg-accent)' : 'color-mix(in srgb, var(--hg-chrome) 28%, transparent)'};border-radius:4px 4px 0 0"></div>
  </div>`).join('') + `</div>`;
```

- `height` 百分比是相对于外层 flex 子项 `height:100%` 计算的，每个外层子项都必须写 `height:100%` 和 `display:flex;align-items:flex-end`。
- 最高值（峰值）或夜间时段用 `var(--hg-accent)` 上色，其余用半透明 `chrome` 色，一眼就能看到峰值。
- 柱图下方可配一行刻度标签（如 `0 时` `6 时` `12 时` `18 时` `24 时`），竖屏只放首尾与中间 3 个标签避免挤在一起。

---

## 5.5 可展开排行行（`.s-row`）

比 `.b-card` 更横向舒展的「Top N 成本/耗时黑洞」组件，左侧大序号、中间标题与进度条、右侧摘要，点开是三栏详情。

```html
<div class="s-row open" data-action="wk-toggle-row">
  <div class="s-row-top">
    <div class="s-rank">01</div>
    <div class="s-name">
      <h4>多轮方案反复重构</h4>
      <div class="s-track"><div class="s-fill" style="width:78%"></div></div>
    </div>
    <div class="s-meta">耗时占比 38%</div>
  </div>
  <div class="s-detail">
    <div><b>怎么花的</b>三次推翻技术路线重来。</div>
    <div><b>为什么</b>早期用模拟数据替代真实端到端验收。</div>
    <div><b>下次省法</b>第一天就用真实链路定验收标准。</div>
  </div>
</div>
```

- `data-action="wk-toggle-row"` 由 `createStory` 内置委托自动处理（在 Story 外部普通 HTML 区域使用时，自己写一行 `row.classList.toggle('open')` 即可）。
- 响应式：屏幕 ≤980px 时 `.s-detail` 自动变单列，右侧 `.s-meta` 自动隐藏，避免小屏拥挤。
- 详情里的三个小标题 `<b>` 会自动渲染为 `accent` 色大写感小标题，用「怎么发生的 / 根因 / 改进」或「现状 / 影响 / 动作」三段式结构非常清晰。
