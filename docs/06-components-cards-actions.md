# 06 · 组件手册（中）：卡片、标签、对话与行动组件

## 6.1 可展开卡片网格（`.b-card`）

用于 3–6 个并列论点的分镜页：默认只展示标题和一句摘要，点击展开完整证据，观众既能 10 秒扫完重点，也能停下来深挖某一点。

```html
<div class="b-grid">
  <div class="b-card open" data-action="wk-toggle-card">
    <div style="display:flex;justify-content:space-between">
      <span class="b-idx">01 · 卡点</span>
      <span data-open-label data-open-text="展开 +" data-close-text="收起 −" style="font-size:12px;color:var(--hg-dim)">收起 −</span>
    </div>
    <h4>外部 License 配额不足</h4>
    <p>新账号可用额度为 0，无法发起连接。</p>
    <div class="b-more">
      <b>实测现象：</b>握手报 1006 关闭。<br>
      <b>下一步：</b>明早向支持团队提工单申请调配。
    </div>
  </div>
</div>
```

- **行为**：`data-action="wk-toggle-card"` 由 Story 引擎自动委托，只切换当前卡片的 `.open` 类，**不重渲染整个分镜**，因此不会触发其他卡片重播入场动画或重置滚动位置。
- **展开提示文案**：可选地在卡片里放 `<span data-open-label data-open-text="展开 +" data-close-text="收起 −">`，引擎会自动同步文字。
- **响应式列数**：默认桌面 3 列；≤980px 变 2 列；≤640px 变 1 列。

---

## 6.2 标签与状态徽章

**故事内标签 `.tagpill`**（跟随当前主题配色）：
- 默认 `.tagpill`：背景为 `bg` 与 `chrome` 的混合色。
- 强调 `.tagpill.accent`：`accent` 底 + `onAccent` 字（最醒目，适合放「P0 紧急」「已验证」）。
- 描边 `.tagpill.outline`：透明底 + 半透明描边。

**简报内状态徽章 `.badge`**（固定语义色，放在白底简报里可读性最佳）：
- `.badge.red`（阻塞/失败）、`.badge.orange`（风险/待确认）、`.badge.blue`（进行中）、`.badge.green`（已通过/已上线）、`.badge.purple`（实验/分支）、`.badge.gray`（冻结/归档）。

---

## 6.3 对话气泡（`.chat-col` / `.bubble`）

适合还原「用户与 Agent」「客户与团队」的关键真实对话片段，让复盘有现场感，而不是冷冰冰的总结词。

```html
<div class="chat-col">
  <div class="bubble agent"><sup>22:14 · Agent</sup>测试全部通过，已具备上线条件。</div>
  <div class="bubble me"><sup>22:16 · 我</sup>别只跑模拟回放，上真实连接测第二轮。</div>
  <div class="bubble agent"><sup>22:31 · Agent</sup>真实连接第 2 轮没有回调……</div>
</div>
```

- `.me` 靠右对齐，底色为 `accent`、文字为 `onAccent`、右下角小圆角（`4px`）。
- `.agent`（或默认不写修饰类）靠左对齐，底色为混合色，左下角小圆角。
- `<sup>` 作为气泡顶部的「时间 · 发言人」小标签（需把 `<sup>` 写成 `display:block`，本库 CSS 已处理）。

---

## 6.4 一键复制话术 / 路径 + Toast

沟通话术是复盘报告里最「能立刻执行」的资产——读者看到不用打字，点一下就能粘到微信或工单里发出去。

**声明式用法（推荐，Story 内外均可配合事件委托使用）**：

```html
<!-- 直接复制 data-copy 里的文字 -->
<button class="copy-btn" data-action="wk-copy"
  data-copy="你好，想跟您确认下新接口的开通时间……"
  data-copy-toast="话术已复制，直接粘贴即可">复制沟通话术</button>

<!-- 复制页面上某段 DOM 的文字（避免在属性里写长文本的引号转义） -->
<pre class="codebox" id="scriptA">你好，关于……</pre>
<button class="copy-btn" data-action="wk-copy" data-copy-from="#scriptA">复制上面这段话</button>
```

- **复制成功后**：自动弹出底部黑色胶囊 Toast（✓ 图标 + 绿色点缀），并把按钮临时变成 `✓ 已复制`（`flashCopiedBtn` 会自动恢复原始内容）。
- **双路径兜底**：优先 `navigator.clipboard.writeText`（HTTPS / localhost 安全上下文），失败或非安全上下文（如 `file://`）自动回退隐藏 `<textarea>` + `document.execCommand('copy')`。
- **JS 直接调用**：`const ok = await copyText(text)` 返回布尔值；`toast('消息内容')` 随时手动弹提示。
- **用户手势要求**：浏览器安全策略要求复制必须发生在真实的用户点击事件链中。如果你写自动化测试，请用浏览器自动化工具的「真实鼠标点击」（如 ego-lite 的 `page.click()`），不要用 `element.click()` 合成事件去断言剪贴板内容（合成事件在 `file://` 下会被拒绝，属于正常现象）。

---

## 6.5 可勾选行动清单与持久化（`.chk` + `createStore`）

用于「今晚必做」「72 小时行动清单」等页面，让用户可以边读边打勾，关掉浏览器明天再打开进度还在。

```html
<div class="prog-wrap">
  <div class="prog-track"><div class="prog-fill" data-check-fill style="width:0%"></div></div>
  <span data-check-count>0 / 0</span>
</div>

<div class="chk" data-action="wk-check" data-check-wrap="task-1">
  <input type="checkbox" tabindex="-1" />
  <div>
    <div class="chk-t">今晚：给实验环境加安全闸</div>
    <div class="chk-d">说明文字：为什么这件事不能等到明天。</div>
  </div>
</div>
```

- **在 Story 引擎内**：`createStory({ storageNamespace: 'my-report' })` 会为每个报告创建独立命名空间的存储（key 为 `my-report:checked`），多份报告放在同一域名下也不会互相串勾选状态。
- **自动同步**：勾选后，故事页与简报页中所有相同 `data-check-wrap` 的卡片会同时更新 `.checked` 样式、原生 checkbox 勾选态、以及进度条宽度（`data-check-fill`）和计数（`data-check-count`），不需要整页重绘。
- **重置按钮**：放 `<button data-action="wk-reset-checks">重置</button>`。
- **原生 label 双触发陷阱**：本库用容器 `div` 模拟 label 点击，并给内部 `<input>` 加 `tabindex="-1"`，在 `wk-check` 分支里当点击目标不是 `INPUT` 时调用 `e.preventDefault()`——这样可避免浏览器原生 label 行为把 checkbox 再翻转一次导致「点了没反应」的 bug（详见 [09](09-pitfalls-and-lessons.md) 第 10 条）。
- **独立使用**：在普通页面里可以 `const store = createStore('my-ns'); store.get('key', defaultVal); store.set('key', val);`，隐私模式或禁用 Cookie 时自动降级到内存对象。
