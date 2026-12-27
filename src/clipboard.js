/* clipboard.js — 剪贴板双路径 + Toast 通知 */

let __toastEl = null;
let __toastTimer = null;

export function ensureToastEl() {
  if (__toastEl && document.body.contains(__toastEl)) return __toastEl;
  __toastEl = document.createElement('div');
  __toastEl.className = 'toast';
  __toastEl.setAttribute('role', 'status');
  __toastEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(__toastEl);
  return __toastEl;
}

export function toast(msg, ms = 2400) {
  const el = ensureToastEl();
  el.innerHTML = '<span class="ok">✓</span><span>' + esc(msg) + '</span>';
  el.classList.add('show');
  clearTimeout(__toastTimer);
  __toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/**
 * 复制文本：优先 navigator.clipboard（安全上下文），否则回退 execCommand。
 * 注意：浏览器要求真实用户手势（click 事件处理器内调用），脚本合成 click 在 file:// 下可能被拒绝。
 */
export function copyText(text) {
  return new Promise(resolve => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => resolve(true)).catch(() => fallbackCopy(text, resolve));
    } else fallbackCopy(text, resolve);
  });
}

export function fallbackCopy(text, resolve) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    ta.setAttribute('readonly', '');
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    resolve(ok);
  } catch (e) {
    resolve(false);
  }
}

/** 给带 .copy-btn 的按钮一个临时「✓ 已复制」视觉反馈 */
export function flashCopiedBtn(btn, label = '✓ 已复制', ms = 1600) {
  if (!btn || btn.__flashTimer) return;
  const old = btn.innerHTML;
  btn.classList.add('done');
  btn.innerHTML = label;
  btn.__flashTimer = setTimeout(() => {
    btn.classList.remove('done');
    btn.innerHTML = old;
    btn.__flashTimer = null;
  }, ms);
}
