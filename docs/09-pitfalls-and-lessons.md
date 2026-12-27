# 09 · 实战踩坑手册（真实浏览器调试中的坑、根因与修法）

下面这些坑全部来自这套组件库从原型到组件化落地过程中的真实浏览器调试记录。每一个都曾在真实页面上造成肉眼可见的 bug。

---

## 坑 1：同一元素写两个 `style` 属性，导致整页布局塌陷

- **症状**：封面页用了绝对定位的巨型数字与色带位置错乱，像没加样式一样堆在顶部。
- **根因**：字符串拼接时先写了 `class="hz-fade" style="--d:300ms"`，后面又拼了 `style="position:absolute;..."`。根据 HTML5 解析规范，**重复属性保留第一个、忽略后续所有同名属性**，于是 `position:absolute` 被解析器直接丢弃了。使用 `<div class="sl-title">` 的静态 CSS 还好，靠内联 `position` 定位的元素就会立刻「塌方」。
- **修法**：合并为一个 `style`。**本库已提供 `styleAt(ms, extraCss)`**：
  ```js
  // ❌ 错误
  '<div class="hz-fade" ' + d(300) + ' style="position:absolute;left:0">'
  // ✅ 正确
  '<div class="hz-fade" ' + styleAt(300, 'position:absolute;left:0') + '>'
  ```
- **预防**：写完后全局搜索 HTML 字符串模板里是否有 `style=.*style=` 模式。

---

## 坑 2：主题 CSS 变量只更新到 `stage`，浅底/深底页按钮「隐身」

- **症状**：切到深色背景页后，顶部「目录」按钮或底部胶囊按钮变成白字配白底（或深字配深底），完全看不见；只有正文颜色是对的。
- **根因**：顶部 `.st-top` 和底部 `.hz-transport` 挂载在 `.hz-root` 下，不在 `.hz-canvas`（stage）内。CSS 自定义属性是沿 DOM 树向下继承的，只给 stage 设 `--hg-bg` / `--hg-chrome`，stage 外面的按钮读到的还是初始根节点的颜色变量。
- **修法**：`applyLook()` 同时给 `[root, stage]` 设置所有 `--hg-*` 与 `--hz-m` 变量（本库 `applyLook` 已强制这么做，若传进来的元素带有 `.hz-root` 祖先也会自动补上）。

---

## 坑 3：按钮里的内联 SVG 没写宽高，默认 300px 宽把中文挤成竖排

- **症状**：「开始复盘 →」按钮变得又宽又高，中文一字一行竖着排列。
- **根因**：`<svg viewBox="0 0 24 24">` 如果不写 `width` / `height` 属性，浏览器按 CSS 默认替换元素尺寸处理为 **`300px × 150px`**！按钮 `display:inline-flex` 容器里的文字空间瞬间被吃光，汉字只能逐字换行。
- **修法**：在 CSS 里为每种按钮下的 svg 明确限定尺寸并禁止收缩：
  ```css
  .cta-btn svg { width: 16px; height: 16px; flex: none; display: inline-block; }
  .tp-btn svg  { width: 15px; height: 15px; position: relative; z-index: 2; }
  .copy-btn svg{ width: 13px; height: 13px; flex: none; }
  ```
  （本库 CSS 已全部内置。）

---

## 坑 4：镜像倒影加了 `transform-origin: top`，结果倒影整个消失了

- **症状**：封面底部的紫色色带出现了，但里面的镜像大字完全看不见。
- **根因**：同时写了 `transform: scaleY(-1)` 和 `transform-origin: top`。绕顶部翻转意味着元素的「顶部不动、身体向上翻」，整块字翻到了色带上方的区域，被色带外层的 `overflow: hidden` 裁剪得干干净净。
- **修法**：**去掉 `transform-origin`**，使用默认的 `transform-origin: center` 原地翻转，再配一点顶部 `padding` 和向下渐隐的 `mask-image` 即可（完整代码见 [07 · 封面镜像字](07-components-visuals-export.md#71-封面巨型字与色带镜像倒影)）。

---

## 坑 5：给每栋楼 / 每个柱都放一个小标签，结果标签互相重叠

- **症状**：等距城市里 12 个日期小药丸挤在一起，压在旁边的楼顶上，看不清日期。
- **根因**：等距（isometric）投影下，相邻网格中心在屏幕上只隔几十像素，而中文标签本身宽 80–120px，必然重叠；同时标签还会遮挡后排楼体。
- **修法**：学 T3 原版 `wr-tag`——**只画一个高亮大标签**，默认指向最大值那栋楼，悬停哪栋就用插值动画平滑跟到哪栋。信息层级从「全部摊开」变成「聚焦一点」，高级感倍增。

---

## 坑 6：暂停按钮切换状态时重写 innerHTML，进度条被重置回 0

- **症状**：故事自动播放到一半点「暂停」，再点「播放」，底部进度条又从最左边重新开始跑，这一页突然多停留了 8 秒。
- **根因**：切按钮图标时重写了整个按钮的 `innerHTML`，把内部的 `.tp-prog` 元素销毁重建了，CSS animation 随之重启。
- **修法**：`.tp-prog` 节点保持不动，只切它的 `.hold` 类（`animation-play-state: paused`），只更新旁边文字 span 的 `innerHTML`。

---

## 坑 7：从简报返回故事 / 窗口缩放时，全屏文字重新飞入闪屏

- **症状**：打开「完整简报」看一眼再关掉，或者拖动一下浏览器窗口大小，当前页所有文字突然消失并重新播放一遍升起动画，看着像闪了一下屏。
- **根因**：每次 `stage.innerHTML = ...` 重建 DOM 时，新插入的 `.hz-up` / `.hz-fade` 元素都会从头开始跑 CSS 入场动画。
- **修法**：需要「静默重绘」的场景（如 `resize` 防抖回调、关闭简报返回、`ctx.refresh()`），给 `.hz-beat` 加上 `.wk-no-anim` 类。本库 CSS 已内置：
  `.wk-no-anim .hz-up, .wk-no-anim .hz-fade ... { animation: none !important; opacity: 1 !important; transform: none !important; }`

---

## 坑 8：竖屏 SVG 链路图节点文字互相碰撞

- **症状**：手机上第 ③ 框的英文参数文字顶到了第 ④ 框，或者超出框边界。
- **根因**：桌面版节点里写的是长英文串（如 `action=power` + `ASR` 参数说明），等比缩小到 390px 宽的屏幕上时，框宽变小了，但文字并没有按你想象的方式折行（SVG `<text>` 默认不换行！）。
- **修法**：SVG `<text>` **不会自动换行**。在 `vp.portrait` 分支下单独给节点配置**双行短文案**（`s1` 中文主标签 + `s2` 简短副标签，各控制在 8–10 字以内），并适当收窄框宽、重排连接线与断点坐标。如果信息实在多，竖屏直接用 HTML 纵向卡片替代 SVG。

---

## 坑 9：分享卡 SVG 标题超宽撞上右侧装饰圆环

- **症状**：导出的分享卡 PNG 里，大标题右侧几个字压在背景圆环上，或者横版三张要点卡标题互相顶到。
- **根因**：SVG `<text>` 没有 CSS `max-width` 约束，文案稍长就会一直向右延伸。
- **修法**：不要靠人工凭感觉改短——本库 `buildShareSVG` 已内置 `fitSvgFontSize(text, baseSize, maxWidth, minSize)`，按中英文字符宽度比例估算并在超宽时自动缩字号。同时建议分享卡标题文案本身就克制（要点标题 ≤14 字），字号才能保持一致好看。

---

## 坑 10：勾选清单点击 checkbox 本体没反应（翻转了两次）

- **症状**：点行动卡的文字区域能勾选，但直接点左边的小方框 `checkbox` 时，勾上又立刻取消，看起来像失灵。
- **根因**：外层 `div` 上监听 click 做了 `checked = !checked`，而浏览器原生行为对 label/checkbox 的一次点击本身就会把 `input.checked` 翻转一次，两个动作叠加净效果为 0。
- **修法**：统一由 JS 管理状态并显式同步 `input.checked`：当 `e.target.tagName !== 'INPUT'` 时先 `e.preventDefault()` 阻止默认翻转，然后只翻转一次数据模型并回写 DOM。本库 `story.js` 的 `wk-check` 分支已经处理好了这一点，直接用 `data-action="wk-check"` 即可。

---

## 坑 11：自动化测试里 `element.click()` 触发复制失败（假失败）

- **症状**：手动点页面上的「复制话术」按钮明明能复制，但用脚本执行 `page.evaluate(() => btn.click())` 时浏览器拒绝写入剪贴板，以为代码写错了。
- **根因**：`navigator.clipboard.writeText` 要求调用时存在 **transient user activation（短暂用户激活）**。通过 JS 合成的 `.click()` 事件 `isTrusted === false`，不携带用户手势，在 `file://` 等非安全上下文或非激活态下会被浏览器直接拒绝（`NotAllowedError`）。
- **修法**：代码保留 `execCommand('copy')` 兜底（本库 `copyText` 已做）并在失败时弹出友好提示；写自动化验收时，使用浏览器驱动工具的**真实受信点击 API**（如 ego-lite 的 `page.click('loc=css:...')`）去测剪贴板。

---

## 坑 12：用 `file://` 直接打开 ES Module 页面报 CORS 错

- **症状**：写好的组件用了 `import { ... } from '../src/story.js'`，双击 HTML 打开后控制台报 `Access to script at 'file:///...' from origin 'null' has been blocked by CORS policy`，页面一片空白。
- **根因**：Chrome / Edge 等浏览器将 `file://` 页面的源视为 `null`，禁止从本地文件系统跨源加载 `<script type="module">`。
- **修法**：
  1. 面向「双击即开」分发的报告与展示页，引入构建好的 **`dist/wrapped-kit.js`**（普通 `<script src="...">`，IIFE 挂全局 `window.WrappedKit`），完全不受 CORS 限制；
  2. 工程化开发需要直接跑 `src/*.js` 源码时，运行 `npm run serve` 起一个本地 HTTP 服务再访问（或配置 GitHub Pages）。

---

## 坑 13：导出分享卡 PNG 无反应，`img.onload` 永远不触发（SVG XML 属性引号嵌套）

- **症状**：点击「下载分享卡 PNG」按钮后没有报错弹窗（或只闪了一下「导出失败」Toast），没有任何文件下载。代码语法检查 `vm.Script` 却显示 100% 通过。
- **根因**：拼 SVG 字符串时写了 `font-family="Inter, "PingFang SC", "Microsoft YaHei", sans-serif"`——**外层 XML 属性用双引号包裹，内部值又用了双引号**，导致 XML 在第二个 `"` 处提前闭合，后续内容变成非法属性。`<img src="blob:...">` 加载的是严格 XML 解析器，**XML 格式错误会让整张图直接解析失败触发 `img.onerror`**，根本进不到 canvas 绘制阶段！JS 语法检查查不出字符串里的 XML 错误。
- **修法**：XML 属性内部不要使用裸双引号，统一写 `font-family="Inter, PingFang SC, Microsoft YaHei, sans-serif"`（或内部用单引号）。同时给 `downloadSharePNG` 的调用处加 `.catch()` 提示具体错误信息，方便定位。

---

## 坑 14：外层容器加 `transition: background`，子卡片 `color-mix` 瞬间变色，父子过渡撕裂

- **症状**：点击主题色卡给预览舞台换肤后立刻截图，发现外层容器背景还是暗黄/深灰过渡色，里面的卡片却已经变成亮黄，标题颜色也像没换完。
- **根因**：外层 `.theme-stage` 写了 `transition: background .3s`，而子卡片 `.cardbox` 的背景是 `color-mix(in srgb, var(--hg-bg) 88%, ...)` 且没有 transition。CSS 自定义属性 `--hg-bg` 本身不是可插值属性时，子元素的 `color-mix` 直接读取新值瞬间跳变，父容器 `background` 却还在按 300ms 慢慢插值过渡，于是同一帧出现父子两个色号。
- **修法**：组件换肤追求干净利落的「同帧切换」，不要给使用 `var(--hg-bg)` 的外层舞台单独加 `background` transition。如果一定要过渡效果，统一给容器和子元素使用同一个过渡属性，或只在切页时用幕布转场来过渡视觉。

---

## 坑 15：把比例系数当成像素赋给坐标 `cx`，城市整栋楼都挤在屏幕左边缘外

- **症状**：等距城市画布背景正常渲染，但所有楼房都画在 `x ≈ 0` 附近、左半边楼被屏幕边界裁掉，荧光悬浮标签全堆在左上角压住页面标题。
- **根因**：`layout()` 里写成了 `const cx = portrait ? w * 0.5 : (options.centerXRatio || 0.67)`——**右边的 `0.67` 是宽度比例系数，忘了乘 `w`**！结果 `cx` 变成了 `0.67` 像素，城市原点直接跑到画布最左边一像素处。
- **修法**：`const cx = portrait ? w * 0.5 : w * (options.centerXRatio != null ? options.centerXRatio : 0.67)`。这类「比例 vs 像素」错误肉眼一眼就能在截图里看出，务必养成每个画布页都截图检查的习惯，不要只看 JS 不报错就交付。

---

## 坑 16：次要按钮 `.ghost` 用 `chrome` 混色当背景，浅底主题下变成黑底黑字

- **症状**：浅色主题封面上的「直接看简报」次要按钮变成了深黑底，文字也接近黑色，几乎看不清。
- **根因**：把 ghost 按钮背景写成 `color-mix(in srgb, var(--hg-chrome) 78%, transparent)`，以为 `chrome` 是「浅色边框色」。实际上在浅底主题里 `chrome` 定义的是深墨色（`#0E1015`），78% 深墨色打底 + 深色文字自然糊成一片。
- **修法**：ghost 按钮应该用 **`bg`（背景色）为主混合**：
  `background: color-mix(in srgb, var(--hg-bg) 86%, var(--hg-chrome) 8%); color: var(--hg-ink); border: 1.5px solid color-mix(in srgb, var(--hg-chrome) 20%, transparent); backdrop-filter: blur(8px)`。
  浅底上得到半透明白磨砂玻璃，深底上得到半透明黑玻璃，文字始终用 `ink` 色，两个方向对比度都极高。
- **同理提醒**：城市画布底部图例 `caption` 默认 Y 位置要避开底部居中的 transport 胶囊（本库默认放在 `h - 104`，离 transport 顶部约 35px，不压按钮也不压楼底）。

---

## 附：浏览器验证通用检查清单（桌面 1440×900 + 手机 390×844）

每次做完新分镜，用真实浏览器跑这两个分辨率并检查：

1. `document.documentElement.scrollWidth <= window.innerWidth`（**0 横向溢出**）。
2. 非滚动型页面：`.sl-body.scrollHeight <= .sl-body.clientHeight + 4`（**不需要滚动就能看全**）。
3. 底部 `.hz-transport` 的 `getBoundingClientRect()`：`bottom <= window.innerHeight` 且与主要内容不重叠。
4. 每个页面切换一次 `look`，检查顶部按钮、底部胶囊、卡片正文三者文字都清晰可读（验坑 2）。
5. 展开卡片后不触发其他卡片重播动画；勾选清单刷新页面后状态仍在。
