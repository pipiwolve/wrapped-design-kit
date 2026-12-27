# 10 · AI Agent 组装与验收手册

本库非常适合交给 AI 编程助手（Claude Code / Codex / Cursor 等）来生成新的年度报告、季度复盘、项目汇报。这一篇是给 **AI Agent 的提示词与作业规程**，也可以作为人类开发者的 SOP。

## 1. 为什么 AI 用这套库不容易翻车？

1. **数据与样式解耦**：AI 只需生成一个 `SLIDES` 数组（每页返回一段 HTML 字符串），不需要从零写 CSS 动画、canvas 引擎或键盘监听。
2. **组件词汇表封闭**：AI 只需要记住 `.cardbox`、`.b-card`、`.wk-stack`、`.s-row`、`shell()`、`cnt()`、`up()`、`fade()` 这十几个积木，幻觉出不存在 API 的概率极低。
3. **配色预设化**：16 套 `THEMES['...']` 已经把对比度调好了，AI 不用自己乱配色导致字看不清。
4. **离线可交付**：AI 只要输出一个引用本地 `wrapped-kit.css` 与 `dist/wrapped-kit.js` 的单文件（甚至可以直接把 CSS/JS 内联进去做成**单文件独立 HTML**），用户双击就能看。

## 2. 给 AI 的标准任务提示词模板（直接复制填空）

```text
请基于本地 Wrapped Design Kit（路径：<本仓库本地绝对路径，如 D:/design-kit/wrapped-design-kit>）帮我做一份「【报告主题】」Wrapped 风格 HTML 报告。

【素材与数据】
- 数据来源：【粘贴你的要点、数据、聊天记录摘要或台账路径，只读读取，不要修改原文件】
- 报告核心问题：【例如：1. 主要卡点 2. 紧急事项 3. 时间黑洞】
- 语气要求：【犀利直接 / 客观专业 / 温暖鼓励】

【硬性要求】
1. 参考模板：先读 showcase/demo-report.html 和 styles/wrapped-kit.css，沿用它的 SLIDES + createStory 写法。
2. 分镜控制在 12–20 页，遵循 docs/01-design-principles.md 的 8 步叙事弧线（封面→大数字→拆解→章节页→卡点→对比/对话→称号城市→行动分享）。
3. 每页 look 必须取自 WrappedKit.THEMES 的 16 套预设（可查看 tokens/tokens.json），相邻页深浅交替，不要连续超过 3 页同色系。
4. 排版优先用 shell(vp, { kicker, title, line, body })，卡片网格用 minmax(0,1fr)；所有内联 style 延迟用 styleAt(ms, css) 合并，绝不写两个 style 属性。
5. 至少包含：一个可点击展开的卡片页、一个数据图表页（cnt / .wk-stack / .wk-bars / .wr-day 任选）、一段可复制的外部沟通话术（data-action="wk-copy"）、一个称号城市页（createIsoCity + onSlideMount 返回 cleanup）以及结尾分享卡导出页（downloadSharePNG）。
6. 同时提供 renderBrief 完整简报模式：包含 30 秒速览、详细证据、可勾选行动清单（data-check-wrap + localStorage 持久化）与数据来源口径说明。
7. 隐私红线：页面中绝不写入任何密码、API Key、token、手机号；涉及内网 IP 或账号 ID 若非必要则脱敏。
8. 交付形式：单文件 HTML（直接把 dist/wrapped-kit.js 和 styles/wrapped-kit.css 内容内联到 <style> 和 <script> 标签中，做到单文件双击离线可开，不依赖外部路径），放在【输出路径】。

【验收要求】
- 用 ego-lite（先运行 ego-browser skill）打开 HTML，分别在 1440×900 和 390×844 下遍历全部页面：
  检查无横向溢出（scrollWidth <= innerWidth）、底部 transport 在视口内不遮挡正文；
  截图封面、卡点页、城市页、分享页并亲自查看确认排版无重叠、倒影正常；
  实测展开卡片、复制话术（用真实受信点击）、切换简报、勾选持久化、下载分享卡 PNG 均可用。
```

## 3. 如何制作「真·单文件独立 HTML」（把 CSS/JS 内联打包）

如果你的报告要发给同事，对方电脑上没有这个仓库，最好的交付物就是**一个 HTML 文件，内联全部 CSS 和 JS**。

让 AI 写个 10 行的 Node 打包脚本（或自己手动拼）：

```js
import fs from 'node:fs';
const css = fs.readFileSync('<仓库路径>/styles/wrapped-kit.css', 'utf8');
const js = fs.readFileSync('<仓库路径>/dist/wrapped-kit.js', 'utf8');
const tpl = fs.readFileSync('my-report.template.html', 'utf8'); // 里面放 <!--KIT_CSS--> 和 <!--KIT_JS-->
const out = tpl
  .replace('<!--KIT_CSS-->', () => '<style>\n' + css + '\n</style>')
  .replace('<!--KIT_JS-->', () => '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>');
fs.writeFileSync('我的报告-Wrapped.html', out, 'utf8');
```

**两个注意点**：
1. `String.replace` 的第二个参数如果直接传字符串，字符串里的 `$&`、`$'` 会被当作特殊替换模式！所以上面传的是**箭头函数 `() => ...`**，保证原样替换，不会被 `$` 符号坑到。
2. 内联 JS 时把字面量 `</script` 替换成 `<\/script`，防止业务文案里万一出现这段字符串提前闭合 `<script>` 标签。

## 4. 验收 Checklist（交付前逐项打勾）

### 数据与内容准确性
- [ ] 所有引用的数字都核对过原始出处，没有编造（「23/23 合成回放」不能写成「端到端全通过」这类口径混淆）。
- [ ] 时间统一注明时区（例如本机日志若是 UTC，转成北京时间 `UTC+8` 后再统计日期和时段）。
- [ ] 建议项与已执行项分清楚：AI 没经授权改过的线上配置，报告里必须写「建议下一步操作」，不能写成「已完成」。

### 视觉与版式
- [ ] 封面镜像倒影正常显示在色带内、没有翻到上面被裁掉。
- [ ] 16 套 `THEMES` 引用拼写正确（写错 key 得到 `undefined` 会导致整页配色退回默认深色，肉眼立刻能看出来）。
- [ ] 桌面 1440×900：所有页 `.sl-body` 内容放得下、不遮底部 transport。
- [ ] 手机 390×844：无横向滚动条；卡片网格列数已随 `vp.portrait` 降为 1–2 列；底部胶囊按钮完整显示在屏幕底部。
- [ ] 分享卡横竖版预览文字不重叠、不撞背景装饰圆。

### 交互与持久化
- [ ] 自动播放正常翻页；点暂停后进度条原地停住，恢复后不从头跑。
- [ ] 键盘 `←` `→` `Space` `M` `B` `Esc` 均按预期工作。
- [ ] 展开卡片只展开当前卡，其他卡不动。
- [ ] 简报打开时后台故事页暂停自动翻页，关闭简报返回后当前页不闪动重播动画。
- [ ] 勾选几项清单后刷新浏览器，勾选状态保留；在故事页勾选后打开简报，简报里的同一项也是勾上的。
- [ ] 真实鼠标点击复制按钮能复制成功并弹出 Toast；分享卡能下载出清晰的 2x PNG 图片。

### 安全与隐私
- [ ] 报告全文（包括 HTML 注释、JS 变量名）搜索 `sk-`、密码、手机号、未授权公开的内部 IP，确认 0 命中或已脱敏。
- [ ] 如果报告要发给别人，检查 `localStorage` 里残留的勾选 key 是否含敏感项目代号（用自己报告专属的 `storageNamespace` 即可）。
