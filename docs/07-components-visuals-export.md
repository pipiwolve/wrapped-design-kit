# 07 · 组件手册（下）：封面镜像字、链路图、城市画布与分享卡

## 7.1 封面巨型字与色带镜像倒影

Wrapped 开场页最出效果的视觉：浅色背景上放一句态度文案，下方是超大号日期/代号，底部横贯一条紫色色带，色带里放同字号的**镜像倒影字**，并用渐变遮罩让倒影向下慢慢消失。

完整可直接套用的代码（已在 `demo-report.html` 封面中使用）：

```js
render(vp) {
  const mark = vp.portrait ? 'font-size:clamp(64px,24vw,120px)' : 'font-size:clamp(96px,18vw,260px)';
  return `<div style="position:absolute;inset:0;overflow:hidden">
    <!-- 上半部分：标题文案 -->
    <div style="position:absolute;left:var(--hz-m);right:var(--hz-m);top:92px">
      ${fade('<div class="sl-kicker">ANNUAL WRAPPED · 2026</div>', 60)}
      <h1 class="sl-title" style="font-size:clamp(42px,6.2vw,92px)">${up('这一年，', 120)}${up('没有白走的路。', 240)}</h1>
    </div>
    <!-- 主字标 -->
    <div class="hz-fade" ${styleAt(300, 'position:absolute;left:var(--hz-m);right:var(--hz-m);bottom:26%;overflow:hidden')}>
      <div class="sl-title" style="${mark};color:#153CC6;line-height:.86">2026</div>
    </div>
    <!-- 色带与镜像倒影 -->
    <div style="position:absolute;left:0;right:0;top:74%;bottom:0;border-top:3px solid #3B1A9E;background:#C6B1FA;overflow:hidden">
      <div class="hz-fade" ${styleAt(360, 'padding:6px 0 0 var(--hz-m);-webkit-mask-image:linear-gradient(rgba(0,0,0,.34),transparent 66%);mask-image:linear-gradient(rgba(0,0,0,.34),transparent 66%)')}>
        <div class="sl-title" style="${mark};color:#3B1A9E;transform:scaleY(-1);line-height:.86">2026</div>
      </div>
    </div>
  </div>`;
}
```

**三个关键点（都是踩坑换来的）**：
1. 倒影用 `transform: scaleY(-1)`，**绝对不要加 `transform-origin: top`**！默认 `transform-origin: center` 时元素原地上下翻转，刚好贴在色带顶边；如果绕顶边翻转，整个字会翻到色带上方被外层 `overflow:hidden` 裁掉，导致倒影完全看不见。
2. 渐变遮罩 `mask-image: linear-gradient(rgba(0,0,0,.34), transparent 66%)` 让倒影顶部只有 34% 不透明度并向下渐隐，有水面倒影的真实感。
3. 容器定位样式用 `styleAt(360, '...')` 合并写进一个 `style` 属性。

---

## 7.2 SVG 流程与断点示意图

适合把「链路卡在哪一环」画成一眼看懂的图。

内置三个 SVG 辅助类：
- `.flow-line`：`stroke-dasharray: 6 6` + 流动动画，表示数据正在流通的通路。
- `.pulse-dot`：缩放缓冲动画（注意 CSS 里加了 `transform-box: fill-box; transform-origin: center`，否则圆点会围绕 SVG 画布左上角 `(0,0)` 缩放而乱跑）。
- 断点连线：用橙色/珊瑚色 `#F08A5D` + 静态短虚线 `stroke-dasharray="4 5"` 与流动线区分。

**排版规范（防重叠）**：
1. **桌面横排**：建议 `viewBox="0 0 960 210"`，4 个节点框宽 `180–200`，节点间距 `60–75` 放连接线，框内主标题 17px（如 `① 用户指令`）、副标签 13px（如 `返回追问 TTS`）。
2. **手机竖屏 / 窄容器**：**不要把长英文标识（如 `functionCall` + 参数串）硬塞进窄框**。改成双行短文案：第 1 行中文主标签（如 `追问环节`），第 2 行精简短语（如 `TTS 未入上下文`），框宽至少 `160px`，或者干脆在 `vp.portrait` 下改用 HTML 纵向卡片链路（上下排列 + 向下箭头），比在窄屏硬挤 SVG 清晰得多。
3. 断点结论用底部圆角胶囊总结（深色文字配高亮底色，如 `#F08A5D` 底 + `#1A0D08` 字），让观众一眼知道「所以根因在这里」。

---

## 7.3 等距城市画布 `createIsoCity(canvas, data, options)`

把每天的活跃度画成一座 3D 等距城市：忙碌的日子高楼林立，峰值楼特殊高亮，休息日是绿色平地。

```js
import { createIsoCity } from './src/city.js';

const days = [
  { label: '12/01', value: 22, note: '条指令' },
  { label: '12/02', value: 45, note: '条指令' },
  { label: '12/03', value: 0,  note: '全天休息', rest: true }, // value 为 0 或 rest:true 自动画成绿色平地
  // ...任意条数，默认按 4 列排布（≤6 条时 3 列）
];

const city = createIsoCity(document.querySelector('canvas'), days, {
  unitLabel: '条指令',               // 浮标副文案后缀
  defaultIndex: 1,                   // 未悬停时浮标默认指向第几栋楼（默认自动选最大值楼）
  caption: '每栋楼 = 当日指令量 · 绿色平地 = 休息日',
  onHover(idx, item) { /* 可选：悬停回调 */ },
  onSelect(idx, item) { /* 可选：点击某栋楼回调 */ }
});

// 切换分镜离开时务必销毁（停止 rAF 和解除事件监听）：
city.destroy();
```

### Options 完整参数

| 参数 | 类型 / 默认值 | 说明 |
|---|---|---|
| `cols` | `number`（默认 `data.length <= 6 ? 3 : 4`） | 城市网格列数 |
| `maxValue` | `number`（默认取 data 中最大值） | 最高楼归一化基准 |
| `defaultIndex` | `number`（默认最大值的索引） | 空闲时悬浮标签默认指向的楼 |
| `unitLabel` | `string`（默认 `''`） | 浮标副文案中的单位（`label · note` 或 `label · unitLabel`） |
| `caption` | `string` | 画布底部居中的图例说明（自动缩字号适配宽度，超长不溢出）；传 `''` 隐藏 |
| `floorStep` | `number`（默认 `14`） | 楼体楼层横线的间隔像素 |
| `centerXRatio` | `number`（默认 `0.67`） | 横屏时城市中心 X 占画布宽度比例（左侧留给大标题文案） |
| `portraitCenterY` / `desktopCenterY` | `number`（默认 `h*0.635` / `h*0.56`） | 城市中心的垂直偏移 |
| `stars` | `number \| false`（默认 `42`） | 背景漂浮星点数量，`false` 关闭 |
| `colors` | `object` | 覆盖默认建筑配色（`faceTop`、`faceLeft`、`faceRight`、`faceTopPeak`、`tagBg`、`tagInk`、`restTop` 等，见 `src/city.js` 的 `theme` 默认值） |

### 设计细节说明

- **为什么是「单个悬浮标签」而不是每栋楼一个小标签？**
  原版最初给 12 栋楼各放一个小日期药丸，结果相邻标签互相重叠、盖住楼顶，视觉非常乱。改为 T3 官方原版 `wr-tag` 方案——**只画一个荧光色圆角大标签，默认指在峰值楼上，鼠标移到哪栋楼就以 `0.24` 插值系数平滑跟到哪栋楼**——画面瞬间干净高级。
- **命中检测**：每栋楼实时保存一个由楼顶与底座关键点构成的 5 点多边形 `hull`，用射线法（ray casting）做 `pointInPoly` 判断，并从前往后（`gx + gy` 降序）遍历，保证前排高楼挡住后排时不误选后排。
- **在 Story 中挂载**：分镜的 `render()` 只输出 `<canvas id="reportCity" style="position:absolute;inset:0;width:100%;height:100%"></canvas>` 和叠加在上面的文字标题（标题容器加 `pointer-events:none` 防止挡住鼠标悬停），然后在 `createStory({ onSlideMount(slide, ctx) { ... return () => inst.destroy(); } })` 中创建并返回销毁函数。引擎切页时自动帮你销毁上一个城市实例，杜绝内存泄漏和多 rAF 并发。
- **浮标防裁切**：`bx` 被夹在 `[8, w - boxW - 8]` 内，竖屏下 `by` 最低限制在城市上半部区域以下（`h * 0.48`），避免浮标压到顶部标题文字。

---

## 7.4 分享卡生成与 PNG 导出

```js
import { buildShareSVG, downloadSharePNG } from './src/share-card.js';

const cfg = {
  palette: 'lavender', // 'lavender' | 'ivory' | 'mint' | 'sky' | 'dark'，或自定义 { bg, soft, ink, accent }
  eyebrow: 'WORK WRAPPED · 2026',
  title: '这两周，没白忙。',
  subtitle: '专属称号：问题终结者',
  metrics: [
    { v: '126h', l: '累计投入机时' },
    { v: '98%', l: '目标达成率' },
    { v: '4.2×', l: '效率提升' },
    { v: '0', l: '延期天数' }
  ],
  blocks: [
    { k: '01 亮点', t: '核心链路打通', s: '一句话补充说明' },
    { k: '02 聚焦', t: '砍掉低价值事项', s: '一句话补充说明' },
    { k: '03 下周', t: '冲刺端到端验收', s: '一句话补充说明' }
  ],
  footerLeft: '下周见。',
  footerRight: '数据来源已脱敏'
};

// 1. 拿 SVG 字符串做实时预览（把固定宽高替换成自适应）
const svg = buildShareSVG('port', cfg);
previewEl.innerHTML = svg.replace(/width="\d+" height="\d+"/, 'style="width:100%;height:auto;display:block"');

// 2. 下载 2 倍高清 PNG（竖版导出 1800×2400，横版导出 2400×1350）
const bytes = await downloadSharePNG('port', cfg, 'my-wrapped.png');
```

### 版式与防溢出设计

- **横版 `land`（1200×675，16:9）**：左侧/顶部为大标题区，中间 4 个指标卡横排（右侧预留 270px 给背景装饰圆环），下方 3 个要点卡三列横排。
- **竖版 `port`（900×1200，3:4）**：指标卡 4 列横排（略矮），要点卡最多 4 张竖向排列，卡片高度按可用空间自动计算。
- **自动缩字号 `fitSvgFontSize`**：`estimateTextWidth` 按字符类型估算宽度（中文/CJK 按 `1em`，大写字母与数字按 `0.62em`，空格 `0.32em`，其余小写字母 `0.54em`）。当估算宽度超出容器最大宽度时，自动按比例缩小 `font-size`（有最小字号下限，如卡片标题最低 13px）。
  - 即便如此，**文案本身还是要短**：建议卡片标题 `t` 控制在 13–16 个汉字以内（横版建议 ≤13 字），副文案 `s` 控制在 10–14 字以内，这样字号缩得少、视觉更统一。
- **零跨域污染（Canvas Taint Free）**：SVG 字符串通过 `new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })` 生成 `ObjectURL` 喂给 `new Image()`，再画到 `<canvas>` 上 `toBlob('image/png')` 下载。**整个过程没有 `<img src="外链图片">`，没有外部 CSS 字体，因此 canvas 永远不会被污染（SecurityError）**，离线 `file://` 下也能顺利导出。
- **隐私习惯**：分享卡是要发出去给别人看的图。`footerRight`、指标、文案里不要放内部 IP、客户名、密钥或未脱敏的个人信息。
