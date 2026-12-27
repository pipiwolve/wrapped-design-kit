/* utils.js — HTML/动效辅助函数、图标、响应式度量（无外部依赖） */

export const ICONS = {
  chevL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  chevR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg>'
};

export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

export const clamp = (lo, v, hi) => Math.min(hi, Math.max(lo, v));

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 生成合并后的 style 属性 —— 防止 `class="hz-fade" style="--d:..." style="position:..."` 双 style 属性导致后者被 HTML 解析器丢弃。
 * 用法：`<div class="hz-fade" ${styleAt(300, 'position:absolute;left:0')}>`
 */
export function styleAt(ms, extra = '') {
  const base = ms != null ? '--d:' + ms + 'ms' : '';
  const tail = String(extra || '').trim();
  return 'style="' + [base, tail].filter(Boolean).map(s => s.replace(/;+$/, '')).join(';') + '"';
}

export const d = (ms) => styleAt(ms);

export const up = (html, ms = 120) => '<span class="hz-mask"><span class="hz-up" ' + d(ms) + '>' + html + '</span></span>';

export const fade = (html, ms = 320, cls = '') => '<div class="hz-fade' + (cls ? ' ' + esc(cls) : '') + '" ' + styleAt(ms) + '>' + html + '</div>';

/**
 * 数字滚动占位标记（由 runCountUps 激活）
 */
export function cnt(val, dec = 0, suffix = '', ms = 140, comma = false) {
  return '<span data-count="' + val + '" data-dec="' + dec + '" data-suffix="' + esc(suffix) + '" data-ms="' + ms + '"' + (comma ? ' data-comma="1"' : '') + '>0</span>';
}

/**
 * 响应式舞台度量。推荐传入 stage 实际宽高（兼容全屏与 inline 内嵌容器）。
 */
export function slideMetrics(w, h) {
  if (w == null || h == null) {
    w = typeof window !== 'undefined' ? window.innerWidth : 1440;
    h = typeof window !== 'undefined' ? window.innerHeight : 900;
  }
  const portrait = w < h;
  const m = clamp(20, w * 0.042, 72);
  const compactH = h < 700;
  const tiny = h < 480; // 用于 inline 小卡片播放器
  const top = tiny ? 62 : compactH ? 76 : portrait ? 88 : 96;
  const bottom = tiny ? 60 : compactH ? 64 : portrait ? 72 : 82;
  const hs = tiny
    ? clamp(18, Math.min(w * 0.042, h * 0.085), 28)
    : compactH
      ? clamp(22, Math.min(w * (portrait ? 0.082 : 0.035), h * 0.06), 36)
      : portrait
        ? clamp(25, Math.min(w * 0.087, h * 0.048), 44)
        : clamp(28, Math.min(w * 0.039, h * 0.066), 60);
  return { w, h, m, portrait, compactH, tiny, top, bottom, hs };
}

/**
 * 标准分镜骨架：kicker + 遮罩升起标题 + 副标题 + 可滚动 body（自动留出顶部进度条与底部 transport 安全区）
 */
export function shell(vp, o) {
  const lineFs = vp.tiny ? '12px' : vp.portrait ? '13.5px' : 'clamp(14px,1.3vw,18px)';
  const lineHtml = o.line && !vp.tiny
    ? fade('<p class="sl-line" style="font-size:' + lineFs + ';margin-top:10px">' + o.line + '</p>', 320)
    : '';
  return '<div class="sl-wrap" style="top:' + vp.top + 'px;bottom:' + vp.bottom + 'px">' +
    '<div class="sl-head">' +
      (o.kicker ? fade('<div class="sl-kicker">' + o.kicker + '</div>', 40) : '') +
      '<h2 class="sl-title" style="font-size:' + vp.hs + 'px">' + up(o.title, 100) + (o.title2 ? up(o.title2, 210) : '') + '</h2>' +
      lineHtml +
    '</div>' +
    '<div class="sl-body' + (o.scroll === false ? '' : ' scroll-area') + '">' + (o.body || '') + '</div>' +
  '</div>';
}
