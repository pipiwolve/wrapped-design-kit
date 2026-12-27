# 02 · 设计令牌与 16 套主题配色

## 1. 设计令牌的存放与同步

所有设计令牌的**单一事实来源**是 [`tokens/tokens.json`](../tokens/tokens.json)，包含五类：

- `themes`：16 套章节主题预设（供 `THEMES` / `LOOKS` 引用）
- `shareCardPalettes`：分享卡色板（与主题不同，专门为静态海报对比度调过）
- `motion`：缓动曲线、各动画时长、默认逐行延迟（stagger）
- `typography`：字体栈、标题字重、字距、行高
- `radius` / `spacing`：圆角与安全边距规则

**改动流程**：修改 `tokens/tokens.json` → 运行 `npm run build` → 构建脚本会自动把 `themes` 注入 `src/looks.js` 并重新生成 `dist/wrapped-kit.js`。

## 2. 一个主题对象的 7 个角色（外加元数据）

```json
{
  "bg": "#0F1117",
  "ink": "#FFFFFF",
  "dim": "rgba(255,255,255,.68)",
  "accent": "#F08A5D",
  "onAccent": "#1A0D08",
  "chrome": "#F5F6F8",
  "dark": true
}
```

| 角色 | 用途 | 为什么不能乱填 |
|---|---|---|
| `bg` | 页面背景色；幕布转场时也是幕布颜色 | 切页瞬间幕布色若取错，会出现闪白/闪黑 |
| `ink` | 标题（`.sl-title`）、加粗正文（`b`）、卡片标题（`.b-card h4`） | 必须与 `bg` 对比度 ≥ 7（AAA） |
| `dim` | 副标题（`.sl-line`）、说明文字、标签、次级图例 | 建议与 `bg` 对比度 ≥ 4.5（AA），用半透明 `rgba` 让浅底/深底都通透 |
| `accent` | 强调词 `.acc`、数字 `.key`、kicker 横条、进度条、主按钮底色 | 在 `bg` 上要醒目；作大字时对比度 ≥ 3 即可 |
| `onAccent` | **`accent` 底色上的文字颜色**（按钮字、药丸字、选中气泡字） | **最容易踩的坑**：亮黄/荧光绿/薄荷绿做按钮底时，字必须深（如 `#05241B`），写死白色会完全看不清 |
| `chrome` | 顶部细进度条轨道、分段条、卡片边框混合色、底部胶囊按钮文字、目录色点描边 | 通常取接近 `ink` 的颜色（深底取 `#F5F6F8`，浅底取深色），组件用它跟 `bg` 做 `color-mix()` |
| `dark` | 布尔标记：是否暗底主题（用于图表、卡片等需要知道明暗的场景） | 自定义主题时按背景亮度设置 |

## 3. 卡片与边框是怎么自动适配主题的？

组件库不在每个主题里写死卡片背景色，而是用现代 CSS `color-mix()` 动态混合：

- 普通卡片 `.cardbox`：`color-mix(in srgb, var(--hg-bg) 88%, var(--hg-chrome))`
  - 在浅底（`bg=#F3F0E8, chrome=#0E1015`）上，它会自动变成**略深一点的暖灰米白**，自然浮出。
  - 在深底（`bg=#0F1117, chrome=#F5F6F8`）上，它会自动变成**略亮一点的深灰蓝**，像毛玻璃面板。
- 强调卡片 `.cardbox.strong`：混合比例改为 `76%`，对比更强。
- 边框：`1px solid color-mix(in srgb, var(--hg-chrome) 13%, transparent)`，不需要阴影就能勾出清晰轮廓。

所以写组件时**优先用 `.cardbox` 而不是自己写 `background:#fff`**——后者在深底主题下会直接变成刺眼的白块，文字也跟着看不见。

## 4. 16 套内置主题预设速查表

在 JS 中通过 `WrappedKit.THEMES['主题ID']`（或别名 `LOOKS`）使用：

| 主题 ID | 中文名 | 背景 `bg` | 强调 `accent` | 按钮字 `onAccent` | 明暗 | 推荐场景 |
|---|---|---|---|---|---|---|
| `ivory-cobalt` | 象牙白 × 钴蓝 | `#F3F0E8` | `#153CC6` | `#FFFFFF` | 浅 | 封面开场、主结论 |
| `midnight-coral` | 午夜黑 × 珊瑚橙 | `#0F1117` | `#F08A5D` | `#1A0D08` | 深 | 核心 KPI、链路断点 |
| `periwinkle-rust` | 浅长春花蓝 × 铁锈红 | `#E4E9F7` | `#B4461F` | `#FFFFFF` | 浅 | 占比与结构分析 |
| `cream-burnt-orange` | 奶油杏 × 焦橙 | `#FFF3E2` | `#C2410C` | `#FFFFFF` | 浅 | 作息节奏、温和提醒 |
| `cobalt-cyan` | 克莱因蓝 × 冰青 | `#153CC6` | `#7DE3FF` | `#06203F` | 深 | 第 1 章节分隔页 |
| `ivory-royal` | 象牙白 × 宝蓝 | `#F3F0E8` | `#1B33D1` | `#FFFFFF` | 浅 | 卡片矩阵、长列表 |
| `deep-forest-mint` | 深林墨绿 × 薄荷绿 | `#082A20` | `#6EE7B7` | `#05241B` | 深 | 容量、配额、资源瓶颈 |
| `vermilion-apricot` | 朱砂红 × 杏黄 | `#B81D0C` | `#FFD9A0` | `#2A0B02` | 深 | 风险警告、红色警报 |
| `royal-violet-lilac` | 皇家紫 × 丁香粉 | `#2B1166` | `#F5C2FF` | `#2B1166` | 深 | 紧急章节分隔页 |
| `butter-cobalt` | 奶油明黄 × 宝蓝 | `#FFD02E` | `#1B33D1` | `#FFFFFF` | 浅 | 明日必办、沟通话术 |
| `emerald-mint` | 祖母绿 × 荧光薄荷 | `#04392C` | `#7CF3C2` | `#04392C` | 深 | 耗时复盘章节页 |
| `mint-forest` | 薄荷底 × 森绿 | `#BDF5D6` | `#0A7A52` | `#FFFFFF` | 浅 | 时间账单、成本排行 |
| `pink-berry` | 樱花粉 × 浆果红 | `#FFB8DA` | `#C4005F` | `#FFFFFF` | 浅 | 对话冲突、协作张力 |
| `sky-cobalt` | 晴空蓝 × 钴蓝 | `#8FD3FF` | `#1B33D1` | `#FFFFFF` | 浅 | 时间线对账、真相还原 |
| `indigo-lime` | 靛紫 × 荧光青柠 | `#3D1BA8` | `#DDFB4B` | `#2A115C` | 深 | 专属称号、城市画布 |
| `lavender-purple` | 薰衣草紫 × 深紫 | `#D5C4FF` | `#3B1A9E` | `#FFFFFF` | 浅 | 结尾分享、行动清单 |

## 5. 只给背景与强调色：`applyLook` 与 `deriveLook`

如果你只想给一个自定义品牌色试试效果，不必凑齐 7 个字段：

```js
const { applyLook, deriveLook } = window.WrappedKit;

// 只传 bg 和 accent，ink/dim/chrome/onAccent 会根据背景亮度自动推导
applyLook(stageEl, { bg: '#0B1E3D', accent: '#FFD02E' });

// 也可以直接拿完整的主题对象自己微调
const myLook = deriveLook('#FFF8E7', '#E11D48');
applyLook(stageEl, myLook);
```

**重要实现细节**：`applyLook` 会同时把 `--hg-*` 和 `--hz-m` 写到**传入的容器以及它的 `.hz-root` 父容器**上。这是因为顶部工具栏 `.st-top` 和底部 `.hz-transport` 是挂在 `.hz-root` 下的，而正文 `.sl-body` 在 `.hz-canvas`（stage）下。如果两个层级只更新一个，会出现「正文变成深色主题了，但底部胶囊按钮还是白底白字隐身」的现象（详见 [09 · 踩坑手册](09-pitfalls-and-lessons.md)）。

## 6. 对比度自检工具

库内置了 `contrastRatio(bg, fg)`，返回 WCAG 2.x 比值（黑白为 `21`）：

```js
contrastRatio('#0F1117', '#FFFFFF'); // 18.88
contrastRatio('#6EE7B7', '#05241B'); // ~10+（荧光绿配深字才合格）
```

判断标准：正文 AA 需 `≥ 4.5`，AAA 需 `≥ 7`；大号标题（≥24px）与图形元素 AA 需 `≥ 3`。组件陈列馆的色板墙上每张卡都实时计算并显示了这三个比值徽章。
