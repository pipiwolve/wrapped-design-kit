/* wrapped-design-kit v1.0.0 — MIT License (c) 2026 Tay
 * Inspired by the visual language of T3 Code /wrapped (MIT, https://github.com/pingdotgg/t3code).
 * Zero runtime dependencies. Works on file:// and modern browsers. */
(function (global) {
'use strict';


/* ── src/utils.js ─────────────────────────────────────────────────── */
/* utils.js — HTML/动效辅助函数、图标、响应式度量（无外部依赖） */

const ICONS = {
  chevL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  chevR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg>'
};

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const clamp = (lo, v, hi) => Math.min(hi, Math.max(lo, v));

function prefersReducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 生成合并后的 style 属性 —— 防止 `class="hz-fade" style="--d:..." style="position:..."` 双 style 属性导致后者被 HTML 解析器丢弃。
 * 用法：`<div class="hz-fade" ${styleAt(300, 'position:absolute;left:0')}>`
 */
function styleAt(ms, extra = '') {
  const base = ms != null ? '--d:' + ms + 'ms' : '';
  const tail = String(extra || '').trim();
  return 'style="' + [base, tail].filter(Boolean).map(s => s.replace(/;+$/, '')).join(';') + '"';
}

const d = (ms) => styleAt(ms);

const up = (html, ms = 120) => '<span class="hz-mask"><span class="hz-up" ' + d(ms) + '>' + html + '</span></span>';

const fade = (html, ms = 320, cls = '') => '<div class="hz-fade' + (cls ? ' ' + esc(cls) : '') + '" ' + styleAt(ms) + '>' + html + '</div>';

/**
 * 数字滚动占位标记（由 runCountUps 激活）
 */
function cnt(val, dec = 0, suffix = '', ms = 140, comma = false) {
  return '<span data-count="' + val + '" data-dec="' + dec + '" data-suffix="' + esc(suffix) + '" data-ms="' + ms + '"' + (comma ? ' data-comma="1"' : '') + '>0</span>';
}

/**
 * 响应式舞台度量。推荐传入 stage 实际宽高（兼容全屏与 inline 内嵌容器）。
 */
function slideMetrics(w, h) {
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
function shell(vp, o) {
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


/* ── src/looks.js ─────────────────────────────────────────────────── */
/* looks.js — 主题配色（LOOKS）与 CSS 变量应用、对比度工具 */

const THEMES = {
  "ivory-cobalt": {
    "name": "象牙白 × 钴蓝",
    "bg": "#F3F0E8",
    "ink": "#0E1015",
    "dim": "rgba(14,16,21,.66)",
    "accent": "#153CC6",
    "onAccent": "#FFFFFF",
    "chrome": "#0E1015",
    "dark": false,
    "mood": "封面开场、理性基线、主结论"
  },
  "midnight-coral": {
    "name": "午夜黑 × 珊瑚橙",
    "bg": "#0F1117",
    "ink": "#FFFFFF",
    "dim": "rgba(255,255,255,.68)",
    "accent": "#F08A5D",
    "onAccent": "#1A0D08",
    "chrome": "#F5F6F8",
    "dark": true,
    "mood": "核心数字震撼、痛点对比、链路断点"
  },
  "periwinkle-rust": {
    "name": "浅长春花蓝 × 铁锈红",
    "bg": "#E4E9F7",
    "ink": "#10142A",
    "dim": "rgba(16,20,42,.68)",
    "accent": "#B4461F",
    "onAccent": "#FFFFFF",
    "chrome": "#10142A",
    "dark": false,
    "mood": "结构占比、口径拆分、分布分析"
  },
  "cream-burnt-orange": {
    "name": "奶油杏 × 焦橙",
    "bg": "#FFF3E2",
    "ink": "#191412",
    "dim": "rgba(25,20,18,.68)",
    "accent": "#C2410C",
    "onAccent": "#FFFFFF",
    "chrome": "#191412",
    "dark": false,
    "mood": "作息节奏、温和提醒、当晚行动"
  },
  "cobalt-cyan": {
    "name": "克莱因蓝 × 冰青",
    "bg": "#153CC6",
    "ink": "#FFFFFF",
    "dim": "rgba(255,255,255,.8)",
    "accent": "#7DE3FF",
    "onAccent": "#06203F",
    "chrome": "#F5F6F8",
    "dark": true,
    "mood": "第一章节分隔页、强主题宣告"
  },
  "ivory-royal": {
    "name": "象牙白 × 宝蓝",
    "bg": "#F3F0E8",
    "ink": "#0E1015",
    "dim": "rgba(14,16,21,.66)",
    "accent": "#1B33D1",
    "onAccent": "#FFFFFF",
    "chrome": "#0E1015",
    "dark": false,
    "mood": "长列表论证、卡片矩阵"
  },
  "deep-forest-mint": {
    "name": "深林墨绿 × 薄荷绿",
    "bg": "#082A20",
    "ink": "#F7F3E8",
    "dim": "rgba(247,243,232,.7)",
    "accent": "#6EE7B7",
    "onAccent": "#05241B",
    "chrome": "#F5F6F8",
    "dark": true,
    "mood": "配额、资源、进度与容量瓶颈"
  },
  "vermilion-apricot": {
    "name": "朱砂红 × 杏黄",
    "bg": "#B81D0C",
    "ink": "#FFF6EC",
    "dim": "rgba(255,246,236,.82)",
    "accent": "#FFD9A0",
    "onAccent": "#2A0B02",
    "chrome": "#FFF6EC",
    "dark": true,
    "mood": "高风险警告、命中率排行、红色警报"
  },
  "royal-violet-lilac": {
    "name": "皇家紫 × 丁香粉",
    "bg": "#2B1166",
    "ink": "#F7F2FF",
    "dim": "rgba(247,242,255,.78)",
    "accent": "#F5C2FF",
    "onAccent": "#2B1166",
    "chrome": "#F5F6F8",
    "dark": true,
    "mood": "紧急章节分隔、优先级拉满"
  },
  "butter-cobalt": {
    "name": "奶油明黄 × 宝蓝",
    "bg": "#FFD02E",
    "ink": "#1A1300",
    "dim": "rgba(26,19,0,.74)",
    "accent": "#1B33D1",
    "onAccent": "#FFFFFF",
    "chrome": "#1A1300",
    "dark": false,
    "mood": "明日必办、高亮行动卡、沟通话术"
  },
  "emerald-mint": {
    "name": "祖母绿 × 荧光薄荷",
    "bg": "#04392C",
    "ink": "#F6F1E1",
    "dim": "rgba(246,241,225,.78)",
    "accent": "#7CF3C2",
    "onAccent": "#04392C",
    "chrome": "#F5F6F8",
    "dark": true,
    "mood": "耗时复盘章节、深度剖析"
  },
  "mint-forest": {
    "name": "薄荷底 × 森绿",
    "bg": "#BDF5D6",
    "ink": "#06281D",
    "dim": "rgba(6,40,29,.76)",
    "accent": "#0A7A52",
    "onAccent": "#FFFFFF",
    "chrome": "#06281D",
    "dark": false,
    "mood": "时间账单、TOP 排行、成本结构"
  },
  "pink-berry": {
    "name": "樱花粉 × 浆果红",
    "bg": "#FFB8DA",
    "ink": "#2B0A1E",
    "dim": "rgba(43,10,30,.76)",
    "accent": "#C4005F",
    "onAccent": "#FFFFFF",
    "chrome": "#2B0A1E",
    "dark": false,
    "mood": "协作冲突、真实对话还原、情绪张力"
  },
  "sky-cobalt": {
    "name": "晴空蓝 × 钴蓝",
    "bg": "#8FD3FF",
    "ink": "#05203A",
    "dim": "rgba(5,32,58,.76)",
    "accent": "#1B33D1",
    "onAccent": "#FFFFFF",
    "chrome": "#05203A",
    "dark": false,
    "mood": "真相还原、时间线对账、纠偏"
  },
  "indigo-lime": {
    "name": "靛紫 × 荧光青柠",
    "bg": "#3D1BA8",
    "ink": "#F6F1FF",
    "dim": "rgba(246,241,255,.82)",
    "accent": "#DDFB4B",
    "onAccent": "#2A115C",
    "chrome": "#F6F1FF",
    "dark": true,
    "mood": "专属称号、城市画布、荣耀时刻"
  },
  "lavender-purple": {
    "name": "薰衣草紫 × 深紫",
    "bg": "#D5C4FF",
    "ink": "#1C1036",
    "dim": "rgba(28,16,54,.72)",
    "accent": "#3B1A9E",
    "onAccent": "#FFFFFF",
    "chrome": "#1C1036",
    "dark": false,
    "mood": "结尾展望、分享卡、行动清单"
  }
};

/** 便捷别名：LOOKS 直接引用 THEMES */
const LOOKS = THEMES;

/**
 * 将一套主题应用到根容器与舞台（两个都必须写，否则顶部/底部 chrome 会拿到旧主题变量）。
 * 若 look 只给了 bg 与 accent，其余角色自动推导。
 */
function applyLook(targets, look, opts = {}) {
  if (!look) return;
  const list = Array.isArray(targets) ? targets : [targets];
  const full = look.ink ? look : deriveLook(look.bg || '#0F1117', look.accent || '#F08A5D', look);
  const els = list.filter(Boolean);
  // 如果传的是 stage，自动带上其最近的 .hz-root 父容器
  const extra = [];
  els.forEach(el => {
    if (el.classList && el.classList.contains('hz-canvas')) {
      const root = el.closest('.hz-root');
      if (root && !els.includes(root)) extra.push(root);
    }
  });
  const all = els.concat(extra);
  const m = opts.margin || (clamp(20, (all[0].clientWidth || window.innerWidth) * 0.042, 72) + 'px');
  all.forEach(el => {
    el.style.setProperty('--hg-bg', full.bg);
    el.style.setProperty('--hg-ink', full.ink);
    el.style.setProperty('--hg-dim', full.dim);
    el.style.setProperty('--hg-accent', full.accent);
    el.style.setProperty('--hg-on-accent', full.onAccent);
    el.style.setProperty('--hg-chrome', full.chrome);
    el.style.setProperty('--hz-m', m);
  });
  return full;
}

/** 仅给 bg / accent 时自动推导 ink / dim / chrome / onAccent */
function deriveLook(bg, accent, partial = {}) {
  const hex = toHex6(bg);
  const lum = hex ? relLuminance(hex) : 0.1;
  const dark = lum < 0.32;
  const inkHex = dark ? '#FFFFFF' : '#12141B';
  const rgb = hexToRgb(bg) || { r: 15, g: 17, b: 23 };
  return Object.assign({
    bg,
    ink: inkHex,
    dim: dark ? 'rgba(255,255,255,.72)' : 'rgba(20,22,30,.68)',
    accent,
    onAccent: relLuminance(toHex6(accent) || '#000000') > 0.42 ? '#1A1408' : '#FFFFFF',
    chrome: dark ? '#F5F6F8' : inkHex,
    dark
  }, partial);
}

function toHex6(c) {
  if (typeof c !== 'string') return null;
  const s = c.trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(s)) return '#' + s.slice(1).split('').map(ch => ch + ch).join('').toUpperCase();
  const m = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (m) return '#' + [m[1], m[2], m[3]].map(n => clamp(0, Number(n), 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  return null;
}

function hexToRgb(c) {
  const h = toHex6(c);
  if (!h) return null;
  return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) };
}

function relLuminance(hex6) {
  const rgb = hexToRgb(hex6);
  const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(rgb.r) + 0.7152 * f(rgb.g) + 0.0722 * f(rgb.b);
}

/** WCAG 2.x 对比度（返回如 7.42 的数值；比值 ≥4.5 为 AA，≥7 为 AAA） */
function contrastRatio(bg, fg) {
  const l1 = relLuminance(toHex6(bg) || '#000000');
  const l2 = relLuminance(toHex6(fg) || '#FFFFFF');
  const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}


/* ── src/countup.js ─────────────────────────────────────────────────── */
/* countup.js — rAF 数字滚动（支持小数位、后缀、千分位与 reduced-motion） */

function runCountUps(root, opts = {}) {
  if (!root || !root.querySelectorAll) return () => {};
  const reduced = prefersReducedMotion();
  const dur = opts.duration || 1100;
  const rafs = new Set();
  const format = (val, dec, comma) => comma
    ? val.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })
    : val.toFixed(dec);

  root.querySelectorAll('[data-count]').forEach(el => {
    if (el.__wkCounting) return;
    el.__wkCounting = true;
    const to = parseFloat(el.getAttribute('data-count'));
    if (!isFinite(to)) return;
    const dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const delay = parseInt(el.getAttribute('data-ms') || '140', 10);
    const comma = el.getAttribute('data-comma') === '1';
    if (reduced) { el.textContent = format(to, dec, comma) + suffix; return; }
    let t0 = null;
    const tick = (now) => {
      if (!t0) t0 = now;
      const t = now - t0 - delay;
      if (t < 0) { const id = requestAnimationFrame(tick); rafs.add(id); return; }
      const p = clamp(0, t / dur, 1);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = format(to * e, dec, comma) + suffix;
      if (p < 1) { const id = requestAnimationFrame(tick); rafs.add(id); }
    };
    const id = requestAnimationFrame(tick);
    rafs.add(id);
  });

  return () => { rafs.forEach(id => cancelAnimationFrame(id)); rafs.clear(); };
}


/* ── src/clipboard.js ─────────────────────────────────────────────────── */
/* clipboard.js — 剪贴板双路径 + Toast 通知 */

let __toastEl = null;
let __toastTimer = null;

function ensureToastEl() {
  if (__toastEl && document.body.contains(__toastEl)) return __toastEl;
  __toastEl = document.createElement('div');
  __toastEl.className = 'toast';
  __toastEl.setAttribute('role', 'status');
  __toastEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(__toastEl);
  return __toastEl;
}

function toast(msg, ms = 2400) {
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
function copyText(text) {
  return new Promise(resolve => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => resolve(true)).catch(() => fallbackCopy(text, resolve));
    } else fallbackCopy(text, resolve);
  });
}

function fallbackCopy(text, resolve) {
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
function flashCopiedBtn(btn, label = '✓ 已复制', ms = 1600) {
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


/* ── src/storage.js ─────────────────────────────────────────────────── */
/* storage.js — localStorage 持久化（隐私模式 / file:// 受限时自动降级为内存） */

function createStore(namespace = 'wdk') {
  const mem = {};
  const prefix = namespace + ':';
  return {
    get(key, def) {
      try {
        const v = localStorage.getItem(prefix + key);
        return v === null ? (key in mem ? mem[key] : def) : JSON.parse(v);
      } catch (e) {
        return key in mem ? mem[key] : def;
      }
    },
    set(key, val) {
      mem[key] = val;
      try { localStorage.setItem(prefix + key, JSON.stringify(val)); } catch (e) { /* 内存兜底已写入 */ }
    },
    remove(key) {
      delete mem[key];
      try { localStorage.removeItem(prefix + key); } catch (e) {}
    }
  };
}


/* ── src/city.js ─────────────────────────────────────────────────── */
/* city.js — 等距 3D 城市 Canvas（DPR 自适应、多边形命中检测、单个悬浮标签平滑跟随）
 *
 * 数据格式：data = [{ label: '12/01', value: 42, note: '可选副文案', rest: false }]
 *   - value === 0 或 rest === true → 画成绿色平地（代表休息日 / 零产出日）
 *   - maxValue 自动取数据最大值（也可通过 opts.maxValue 指定）
 *
 * 返回实例方法：{ destroy, setData, setHovered, getHovered }
 */

function createIsoCity(canvas, initialData = [], options = {}) {
  if (!canvas || !canvas.getContext) return { destroy() {}, setData() {}, setHovered() {}, getHovered() { return -1; } };
  const ctx = canvas.getContext('2d');
  let data = Array.isArray(initialData) ? initialData.slice() : [];
  let w = 0, h = 0;
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  let hovered = -1;
  let raf = 0;
  let startTs = null;
  let destroyed = false;
  const reduced = prefersReducedMotion();
  let buildings = [];
  let polys = [];
  let tagPos = [0, 0];

  const theme = Object.assign({
    platformFill: 'rgba(20,6,64,.34)',
    platformStroke: 'rgba(246,241,255,.12)',
    gridLine: 'rgba(246,241,255,.06)',
    starColor: '221,251,75',
    padNormal: 'rgba(255,255,255,.04)',
    padHover: 'rgba(221,251,75,.22)',
    faceLeft: '#6D45D8',
    faceLeftHover: '#8B5CF6',
    faceRight: '#522DBB',
    faceRightHover: '#6D3FE0',
    faceTop: '#C7B3FF',
    faceTopPeak: '#E4FF6A',
    faceTopHover: '#DDFB4B',
    restTop: 'rgba(110,231,183,.75)',
    restSideA: 'rgba(110,231,183,.35)',
    restSideB: 'rgba(110,231,183,.25)',
    tagBg: '#DDFB4B',
    tagInk: '#3D1BA8',
    tagSubInk: 'rgba(42,17,92,.85)',
    captionColor: 'rgba(246,241,255,.56)'
  }, options.colors || {});

  const cols = options.cols || (data.length <= 6 ? 3 : 4);
  const maxVal = options.maxValue || Math.max(1, ...data.map(d => Number(d.value) || 0));
  const defaultIndex = options.defaultIndex != null
    ? options.defaultIndex
    : (data.length ? data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0) : -1);
  const caption = options.caption !== undefined ? options.caption : '每栋楼 = 一天的数据量 · 彩色平地 = 休息 / 零值日';
  const unitLabel = options.unitLabel || '';
  const floorStep = options.floorStep || 14;

  const stars = Array.from({ length: options.stars === false ? 0 : (options.stars || 42) }, (_, i) => ({
    x: Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1),
    y: Math.abs((Math.sin(i * 78.233) * 12345.6789) % 1),
    r: (i % 3) * 0.6 + 0.6,
    s: (i % 5) * 0.12 + 0.08
  }));

  function layout() {
    const rect = canvas.getBoundingClientRect();
    w = rect.width; h = rect.height;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const portrait = w < h;
    const tileW = portrait ? Math.min(66, w * 0.165) : Math.min(112, w * 0.076);
    const tileH = tileW * 0.52;
    const cx = portrait ? w * 0.5 : w * (options.centerXRatio != null ? options.centerXRatio : 0.67);
    const cy = portrait ? (options.portraitCenterY || h * 0.635) : (options.desktopCenterY || h * 0.56);

    const rows = Math.max(1, Math.ceil(data.length / cols));
    const iso = (gx, gy, z) => [cx + (gx - gy) * tileW * 0.5, cy + (gx + gy) * tileH * 0.5 - z];
    buildings = data.map((d, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const gx = col - (cols - 1) / 2;
      const gy = row - (rows - 1) / 2;
      const maxH = portrait ? h * 0.2 : h * 0.34;
      const v = Number(d.value) || 0;
      const bh = (d.rest || v === 0) ? 6 : Math.max(24, (v / maxVal) * maxH);
      return { i, gx, gy, bh, d, iso, tileW, tileH, delay: i * 45 };
    });
  }

  function poly(pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }

  function pointInPoly(x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function drawFittedText(text, x, y, maxWidth, fontWeightSize, fontFamily, color, align = 'center') {
    let fs = parseInt(fontWeightSize.match(/\d+(\.\d+)?px/)[0], 10);
    const weight = fontWeightSize.split('px')[0].trim();
    ctx.font = weight + ' ' + fs + 'px ' + fontFamily;
    const measured = ctx.measureText(text).width;
    if (measured > maxWidth && measured > 0) {
      fs = Math.max(9, Math.floor(fs * (maxWidth / measured)));
      ctx.font = weight + ' ' + fs + 'px ' + fontFamily;
    }
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x, y);
  }

  function draw(elapsed) {
    if (destroyed || !w || !h) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    stars.forEach(s => {
      const yy = ((s.y * h - elapsed * s.s * 0.06) % h + h) % h;
      ctx.fillStyle = 'rgba(' + theme.starColor + ',' + (0.22 + (s.r - 0.6) * 0.15) + ')';
      ctx.beginPath(); ctx.arc(s.x * w, yy, s.r, 0, Math.PI * 2); ctx.fill();
    });

    if (!buildings.length || Math.abs(buildings[0].iso(1, 0, 0)[0] - buildings[0].iso(0, 0, 0)[0]) < 0) layout();
    if (!buildings.length) return;

    // 使用当前 geometry 的 iso 闭包
    const ref = buildings[0];
    const iso = ref.iso;

    // 底座
    const gxSpan = (cols / 2) + 0.35;
    const gySpan = (Math.ceil(data.length / cols) / 2) + 0.35;
    const corners = [iso(-gxSpan, -gySpan, 0), iso(gxSpan, -gySpan, 0), iso(gxSpan, gySpan, 0), iso(-gxSpan, gySpan, 0)];
    poly(corners, theme.platformFill, theme.platformStroke, 1.5);
    const cornersBot = [iso(-gxSpan, -gySpan, -14), iso(gxSpan, -gySpan, -14), iso(gxSpan, gySpan, -14), iso(-gxSpan, gySpan, -14)];
    poly([corners[3], corners[2], cornersBot[2], cornersBot[3]], 'rgba(12,2,40,.5)');
    poly([corners[1], corners[2], cornersBot[2], cornersBot[1]], 'rgba(12,2,40,.6)');

    const sorted = [...buildings].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
    polys = [];
    sorted.forEach(b => {
      const grow = reduced ? 1 : clamp(0, (elapsed - 200 - b.delay) / 950, 1);
      const ease = 1 - Math.pow(1 - grow, 3);
      const z = b.bh * ease;
      const hw = 0.36;
      const gx = b.gx, gy = b.gy;
      const base = [iso(gx - hw, gy - hw, 0), iso(gx + hw, gy - hw, 0), iso(gx + hw, gy + hw, 0), iso(gx - hw, gy + hw, 0)];
      const top = [iso(gx - hw, gy - hw, z), iso(gx + hw, gy - hw, z), iso(gx + hw, gy + hw, z), iso(gx - hw, gy + hw, z)];
      const padP = [iso(gx - 0.44, gy - 0.44, 0), iso(gx + 0.44, gy - 0.44, 0), iso(gx + 0.44, gy + 0.44, 0), iso(gx - 0.44, gy + 0.44, 0)];
      poly(padP, hovered === b.i ? theme.padHover : theme.padNormal);

      const isPeak = !b.d.rest && (Number(b.d.value) || 0) === maxVal;
      const isHover = hovered === b.i;
      const isRest = b.d.rest || (Number(b.d.value) || 0) === 0;

      if (isRest) {
        poly([base[3], base[2], top[2], top[3]], theme.restSideA);
        poly([base[1], base[2], top[2], top[1]], theme.restSideB);
        poly(top, isHover ? theme.faceTopHover : theme.restTop);
      } else {
        poly([base[3], base[2], top[2], top[3]], isHover ? theme.faceLeftHover : theme.faceLeft);
        poly([base[1], base[2], top[2], top[1]], isHover ? theme.faceRightHover : theme.faceRight);
        const floors = Math.floor(z / floorStep);
        ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = 1;
        for (let f = 1; f < floors; f++) {
          const fz = f * floorStep;
          const pL1 = iso(gx - hw, gy + hw, fz), pL2 = iso(gx + hw, gy + hw, fz), pR = iso(gx + hw, gy - hw, fz);
          ctx.beginPath(); ctx.moveTo(pL1[0], pL1[1]); ctx.lineTo(pL2[0], pL2[1]); ctx.lineTo(pR[0], pR[1]); ctx.stroke();
        }
        poly(top, isHover ? theme.faceTopHover : isPeak ? theme.faceTopPeak : theme.faceTop);
      }

      const hull = [top[0], top[1], base[1], base[2], base[3]];
      polys[b.i] = { hull, topScreen: [(top[0][0] + top[2][0]) / 2, Math.min(top[0][1], top[1][1])] };
    });

    // 单个悬浮标签（T3 wr-tag 风格）：跟随悬停楼，默认指向峰值楼
    const focusIdx = hovered >= 0 ? hovered : defaultIndex;
    const fd = data[focusIdx];
    const fp = polys[focusIdx] && polys[focusIdx].topScreen;
    if (fp && fd) {
      tagPos[0] = tagPos[0] ? tagPos[0] + (fp[0] - tagPos[0]) * 0.24 : fp[0];
      tagPos[1] = tagPos[1] ? tagPos[1] + (fp[1] - tagPos[1]) * 0.24 : fp[1];
      const isRest = fd.rest || (Number(fd.value) || 0) === 0;
      const headTxt = fd.head || (isRest ? (options.restLabel || '休息') : String(fd.value));
      const subTxt = (fd.label || '') + ' · ' + (fd.note || (isRest ? '零记录' : unitLabel));
      const headFont = '800 26px Inter, system-ui, sans-serif';
      const subFont = '700 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.font = headFont; const hw = ctx.measureText(headTxt).width;
      ctx.font = subFont; const sw = ctx.measureText(subTxt).width;
      const boxW = Math.min(w - 16, hw + 8 + sw + 28);
      const boxH = 44;
      const bx = clamp(8, tagPos[0] - boxW / 2, Math.max(8, w - boxW - 8));
      const by = Math.max(w < h ? h * 0.48 : 64, tagPos[1] - boxH - 18);
      ctx.fillStyle = theme.tagBg;
      ctx.beginPath(); ctx.roundRect(bx, by, boxW, boxH, 14); ctx.fill();
      ctx.fillStyle = theme.tagInk;
      ctx.font = headFont; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(headTxt, bx + 14, by + boxH / 2 + 1);
      ctx.fillStyle = theme.tagSubInk;
      ctx.font = subFont;
      ctx.fillText(subTxt, bx + 14 + hw + 8, by + boxH / 2 + 2, boxW - hw - 40);
      ctx.textBaseline = 'alphabetic';
    }

    if (caption) {
      const captionY = options.captionY != null ? options.captionY : (h - (options.captionBottomOffset != null ? options.captionBottomOffset : 104));
      drawFittedText(caption, w / 2, captionY, w - 24, '600 11px', 'Inter, "PingFang SC", "Microsoft YaHei", sans-serif', theme.captionColor, 'center');
    }
  }

  function loop(now) {
    if (destroyed) return;
    if (startTs === null) startTs = now;
    draw(now - startTs);
    raf = requestAnimationFrame(loop);
  }

  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    const order = buildings.map(b => b.i).sort((a, b) => (buildings[b].gx + buildings[b].gy) - (buildings[a].gx + buildings[a].gy));
    for (const i of order) {
      if (polys[i] && pointInPoly(x, y, polys[i].hull)) return i;
    }
    return -1;
  }

  const onMove = (e) => {
    hovered = pick(e.clientX, e.clientY);
    canvas.style.cursor = hovered >= 0 ? 'pointer' : 'default';
    if (typeof options.onHover === 'function') options.onHover(hovered, data[hovered] || null);
  };
  const onLeave = () => { hovered = -1; if (typeof options.onHover === 'function') options.onHover(-1, null); };
  const onClick = (e) => {
    const idx = pick(e.clientX, e.clientY);
    if (idx >= 0 && typeof options.onSelect === 'function') options.onSelect(idx, data[idx]);
  };
  const onResize = () => layout();

  canvas.style.pointerEvents = 'auto';
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  window.addEventListener('resize', onResize);
  layout();
  raf = requestAnimationFrame(loop);

  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
    },
    setData(next) {
      data = Array.isArray(next) ? next.slice() : [];
      tagPos = [0, 0];
      layout();
    },
    setHovered(i) { hovered = i; },
    getHovered() { return hovered; }
  };
}


/* ── src/share-card.js ─────────────────────────────────────────────────── */
/* share-card.js — 纯内联 SVG 分享卡生成 + Canvas 2x PNG 导出（零跨域污染、自动防文字溢出） */

const SHARE_PALETTES = {
  lavender: { bg: '#D5C4FF', soft: '#C6B1FA', ink: '#1C1036', accent: '#3B1A9E' },
  ivory: { bg: '#F3F0E8', soft: '#E2D9F3', ink: '#0E1015', accent: '#153CC6' },
  mint: { bg: '#BDF5D6', soft: '#9BE8BF', ink: '#06281D', accent: '#0A7A52' },
  sky: { bg: '#8FD3FF', soft: '#6FBFF5', ink: '#05203A', accent: '#1B33D1' },
  dark: { bg: '#14172E', soft: '#23284D', ink: '#F6F1FF', accent: '#DDFB4B' }
};

/** 估算文本像素宽度：CJK/全角按 1em，大写字母与数字按 0.62em，其余按 0.55em */
function estimateTextWidth(text, fontSize) {
  let units = 0;
  for (const ch of String(text || '')) {
    const code = ch.codePointAt(0);
    if (code > 0x2E80) units += 1;           // CJK、中文标点、全角符号
    else if (/[A-Z0-9]/.test(ch)) units += 0.62;
    else if (ch === ' ') units += 0.32;
    else units += 0.54;
  }
  return units * fontSize;
}

/** 若文本超出 maxWidth，按比例缩小字号（不低于 minSize） */
function fitSvgFontSize(text, baseSize, maxWidth, minSize = 12) {
  const w = estimateTextWidth(text, baseSize);
  if (w <= maxWidth || w <= 0) return baseSize;
  return Math.max(minSize, Math.floor(baseSize * (maxWidth / w)));
}

/**
 * 生成分享卡 SVG 字符串。
 * cfg 字段：
 *   palette: 预设名('lavender'|'ivory'|'mint'|'sky'|'dark') 或 { bg, soft, ink, accent }
 *   eyebrow, title, subtitle,
 *   metrics: [{ v, l }]（最多 4 个）
 *   blocks: [{ k, t, s }]（横版最多 3 个，竖版建议 3 个）
 *   footerLeft, footerRight
 */
function buildShareSVG(mode = 'port', cfg = {}) {
  const land = mode === 'land';
  const W = land ? 1200 : 900, H = land ? 675 : 1200;
  const pad = cfg.pad || 64;
  const p = typeof cfg.palette === 'string' ? (SHARE_PALETTES[cfg.palette] || SHARE_PALETTES.lavender) : (cfg.palette || SHARE_PALETTES.lavender);
  const ink = p.ink, accent = p.accent, bg = p.bg, soft = p.soft;
  const fontFam = "Inter, PingFang SC, Microsoft YaHei, sans-serif";

  const titleRaw = cfg.title || '把复杂的事，讲成一页故事。';
  const titleSize = fitSvgFontSize(titleRaw, land ? 84 : 78, W - pad * 2, 36);
  const subRaw = cfg.subtitle || '';
  const subSize = fitSvgFontSize(subRaw, land ? 32 : 28, W - pad * 2, 18);

  const metrics = (cfg.metrics || []).slice(0, 4);
  const blocks = (cfg.blocks || []).slice(0, land ? 3 : 4);

  const out = [];
  out.push('<rect width="' + W + '" height="' + H + '" fill="' + bg + '"/>');
  out.push('<rect x="' + (W - (land ? 310 : 260)) + '" y="0" width="' + (land ? 310 : 260) + '" height="' + H + '" fill="' + soft + '" opacity=".55"/>');
  out.push('<circle cx="' + (W - (land ? 120 : 80)) + '" cy="' + (land ? 130 : 210) + '" r="' + (land ? 190 : 170) + '" fill="none" stroke="' + accent + '" stroke-width="3" opacity=".28"/>');
  out.push('<circle cx="' + (W - (land ? 120 : 80)) + '" cy="' + (land ? 130 : 210) + '" r="' + (land ? 135 : 120) + '" fill="none" stroke="' + accent + '" stroke-width="2" opacity=".2"/>');

  const eyebrow = cfg.eyebrow || 'WRAPPED DESIGN KIT · STORY REPORT';
  out.push('<text x="' + pad + '" y="' + (pad + 14) + '" font-family="' + fontFam + '" font-size="' + fitSvgFontSize(eyebrow, 20, W * 0.62, 13) + '" font-weight="800" letter-spacing="2" fill="' + accent + '">' + esc(eyebrow) + '</text>');

  out.push('<text x="' + (pad - 3) + '" y="' + (land ? 195 : 230) + '" font-family="' + fontFam + '" font-size="' + titleSize + '" font-weight="850" letter-spacing="-3" fill="' + ink + '">' + esc(titleRaw) + '</text>');
  if (subRaw) {
    out.push('<text x="' + (pad - 2) + '" y="' + (land ? 258 : 295) + '" font-family="' + fontFam + '" font-size="' + subSize + '" font-weight="700" fill="' + accent + '">' + esc(subRaw) + '</text>');
  }

  if (metrics.length) {
    const mw = land ? (W - pad * 2 - (blocks.length ? 270 : 0)) / metrics.length : (W - pad * 2) / metrics.length;
    const my = land ? 305 : 355;
    const mh = land ? 125 : 138;
    metrics.forEach((m, i) => {
      const x = pad + i * mw;
      const vSize = fitSvgFontSize(m.v, land ? 42 : 34, mw - 44, 20);
      const lSize = fitSvgFontSize(m.l, 17, mw - 34, 12);
      out.push('<rect x="' + x + '" y="' + my + '" width="' + (mw - 14) + '" height="' + mh + '" rx="18" fill="' + ink + '" fill-opacity=".06" stroke="' + accent + '" stroke-opacity=".2"/>');
      out.push('<text x="' + (x + 16) + '" y="' + (my + (land ? 62 : 68)) + '" font-family="' + fontFam + '" font-size="' + vSize + '" font-weight="850" letter-spacing="-1.5" fill="' + accent + '">' + esc(m.v) + '</text>');
      out.push('<text x="' + (x + 16) + '" y="' + (my + (land ? 96 : 108)) + '" font-family="' + fontFam + '" font-size="' + lSize + '" font-weight="700" fill="' + ink + '">' + esc(m.l) + '</text>');
    });
  }

  if (blocks.length) {
    const by = land ? 468 : (metrics.length ? 565 : 360);
    const availH = H - by - 78;
    const bh = land ? Math.min(112, availH) : Math.min(155, Math.floor((availH - (blocks.length - 1) * 16) / blocks.length));
    blocks.forEach((b, i) => {
      const x = land ? pad + i * ((W - pad * 2) / blocks.length) : pad;
      const y = land ? by : by + i * (bh + 16);
      const w = land ? ((W - pad * 2) / blocks.length - 16) : (W - pad * 2);
      const baseTSize = land ? 19 : 24;
      const tSize = fitSvgFontSize(b.t, baseTSize, w - 40, 13);
      const sSize = fitSvgFontSize(b.s || '', land ? 15 : 19, w - 40, 11);
      const kY = y + (bh < 120 ? 30 : 32);
      const tY = kY + Math.round(baseTSize * 1.9);
      const sY = y + bh - (land ? 16 : 26);
      out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + bh + '" rx="18" fill="#FFFFFF" fill-opacity=".78"/>');
      out.push('<text x="' + (x + 20) + '" y="' + kY + '" font-family="' + fontFam + '" font-size="15" font-weight="800" letter-spacing="1" fill="' + accent + '">' + esc(b.k || '') + '</text>');
      out.push('<text x="' + (x + 20) + '" y="' + tY + '" font-family="' + fontFam + '" font-size="' + tSize + '" font-weight="800" fill="' + ink + '">' + esc(b.t || '') + '</text>');
      if (b.s && sY > tY + 12) {
        out.push('<text x="' + (x + 20) + '" y="' + sY + '" font-family="' + fontFam + '" font-size="' + sSize + '" font-weight="500" fill="' + ink + '" opacity=".75">' + esc(b.s) + '</text>');
      }
    });
  }

  if (cfg.footerLeft) {
    out.push('<text x="' + pad + '" y="' + (H - 34) + '" font-family="' + fontFam + '" font-size="17" font-weight="700" fill="' + accent + '">' + esc(cfg.footerLeft) + '</text>');
  }
  if (cfg.footerRight) {
    out.push('<text x="' + (W - pad) + '" y="' + (H - 34) + '" text-anchor="end" font-family="' + fontFam + '" font-size="14" font-weight="600" fill="' + accent + '" opacity=".65">' + esc(cfg.footerRight) + '</text>');
  }

  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + out.join('') + '</svg>';
}

/** 将 SVG 字符串渲染为 PNG Blob（全程 Blob/ObjectURL，不引外链资源，绝无 canvas taint） */
function svgToPngBlob(svg, W, H, scale = 2, bgFill = '#D5C4FF') {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(W * scale);
        canvas.height = Math.round(H * scale);
        const ctx = canvas.getContext('2d');
        if (bgFill) { ctx.fillStyle = bgFill; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, W, H);
        URL.revokeObjectURL(url);
        canvas.toBlob(blob => {
          if (blob) resolve(blob);
          else reject(new Error('canvas.toBlob returned null'));
        }, 'image/png');
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('SVG image load failed')); };
    img.src = url;
  });
}

async function downloadSharePNG(mode = 'port', cfg = {}, filename) {
  const land = mode === 'land';
  const width = land ? 1200 : 900;
  const height = land ? 675 : 1200;
  const svg = buildShareSVG(mode, cfg);
  const p = typeof cfg.palette === 'string' ? (SHARE_PALETTES[cfg.palette] || SHARE_PALETTES.lavender) : (cfg.palette || SHARE_PALETTES.lavender);
  const blob = await svgToPngBlob(svg, width, height, 2, p.bg);
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = u;
  a.download = filename || ('wrapped-share-' + (land ? '16x9' : '3x4') + '.png');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
  return blob.size;
}


/* ── src/story.js ─────────────────────────────────────────────────── */
/* story.js — Wrapped Story 状态机与舞台引擎
 *
 * 特性：
 * - 支持全屏模式（position:fixed）与容器内嵌模式（inline:true，嵌进文档/网页卡片）
 * - 幕布对滑转场（取切走前的 slide 背景色作为幕布色）
 * - 分段进度条 + 胶囊 transport（暂停只切 .hold 类，不重启动画）
 * - 键盘（全屏全局响应；inline 仅悬停/聚焦时响应，避免劫持页面滚动）
 * - 触屏滑动翻页、后台标签页自动暂停、resize 防抖无动画重绘
 * - 内置交互委托：展开卡(.b-card)、展开行(.s-row)、勾选记忆(.chk + store)、一键复制、Toast
 * - 生命周期钩子：onSlideMount(slide, ctx) 可返回 cleanup 函数（用于挂载城市画布、ECharts 等）
 */

function createStory(opts) {
  const slides = Array.isArray(opts.slides) ? opts.slides : [];
  if (!slides.length) throw new Error('createStory: slides 不能为空');

  const inline = !!opts.inline;
  const reduced = prefersReducedMotion();
  const store = opts.storage || createStore(opts.storageNamespace || 'wdk-story');

  // 1. 根容器与舞台 DOM
  let root = opts.root || null;
  let createdRoot = false;
  if (!root) {
    root = document.createElement('div');
    root.className = 'hz-root' + (inline ? ' wk-inline' : '');
    (opts.container || document.body).appendChild(root);
    createdRoot = true;
  } else if (inline) {
    root.classList.add('wk-inline');
  }
  root.tabIndex = -1;

  // stage（内层画布）
  let stage = root.querySelector('.hz-canvas');
  if (!stage) {
    stage = document.createElement('div');
    stage.className = 'hz-canvas';
    root.appendChild(stage);
  }

  // 顶部 chrome
  let top = root.querySelector('.st-top');
  if (!top) {
    top = document.createElement('div');
    top.className = 'st-top';
    top.innerHTML =
      '<div class="st-segs"></div>' +
      '<div class="st-topbar">' +
        '<div class="st-tagline"><span class="dotmark"></span><span class="st-tag-text"></span></div>' +
        '<div class="st-tools"></div>' +
      '</div>';
    root.appendChild(top);
  }
  const segsEl = top.querySelector('.st-segs');
  const tagEl = top.querySelector('.st-tag-text');
  const toolsEl = top.querySelector('.st-tools');

  if (!toolsEl.querySelector('[data-wk-menu]') && opts.menuButton !== false) {
    const btn = document.createElement('button');
    btn.className = 'st-chip';
    btn.setAttribute('data-wk-menu', '1');
    btn.setAttribute('data-action', 'wk-menu');
    btn.title = '分镜目录 (M)';
    btn.innerHTML = ICONS.menu + '<span class="lbl-long">目录</span>';
    toolsEl.appendChild(btn);
  }
  const wantBrief = typeof opts.renderBrief === 'function';
  if (wantBrief && !toolsEl.querySelector('[data-wk-brief-btn]')) {
    const btn = document.createElement('button');
    btn.className = 'st-chip';
    btn.setAttribute('data-wk-brief-btn', '1');
    btn.setAttribute('data-action', 'wk-open-brief');
    btn.title = '打开完整简报 (B)';
    btn.innerHTML = ICONS.doc + '<span>' + esc(opts.briefButtonLabel || '完整简报') + '</span>';
    toolsEl.appendChild(btn);
  }

  // 目录抽屉
  let menuEl = root.querySelector('.ch-menu');
  if (!menuEl) {
    menuEl = document.createElement('div');
    menuEl.className = 'ch-menu';
    menuEl.setAttribute('role', 'menu');
    root.appendChild(menuEl);
  }

  // transport
  let transportEl = root.querySelector('.hz-transport');
  if (!transportEl) {
    transportEl = document.createElement('div');
    transportEl.className = 'hz-transport';
    root.appendChild(transportEl);
  }

  // 简报 DOM
  let briefEl = null;
  let briefContentEl = null;
  if (wantBrief) {
    briefEl = document.createElement('div');
    briefEl.className = 'brief';
    briefEl.innerHTML =
      '<div class="b-nav no-print"><div class="b-nav-in">' +
        '<div style="display:flex;align-items:center;gap:8px;font-weight:800;font-size:13px"><span style="width:9px;height:9px;border-radius:3px;background:#1B33D1;display:inline-block"></span><span>' + esc(opts.briefTitle || '完整简报') + '</span></div>' +
        '<div class="b-nav-links">' + (opts.briefNavHtml || '') + '</div>' +
        '<div style="display:flex;gap:8px">' +
          '<button class="btn-light" data-action="wk-print">打印 / 存 PDF</button>' +
          '<button class="btn-dark" data-action="wk-close-brief">返回故事 →</button>' +
        '</div>' +
      '</div></div>' +
      '<div class="b-shell wk-brief-body"></div>';
    document.body.appendChild(briefEl);
    briefContentEl = briefEl.querySelector('.wk-brief-body');
  }

  const state = {
    index: clamp(0, opts.startIndex || 0, slides.length - 1),
    run: 0,
    paused: opts.autoplay === false ? true : reduced,
    mode: 'story'
  };

  let cleanupSlide = null;
  let countUpCleanup = null;
  let hovering = false;
  let destroyed = false;
  const disposers = [];
  const on = (target, type, fn, capture) => {
    target.addEventListener(type, fn, capture);
    disposers.push(() => target.removeEventListener(type, fn, capture));
  };

  function applyCurrentLook(s) {
    applyLook([root, stage], s.look);
  }

  function renderTransport() {
    const s = slides[state.index];
    const isLast = state.index === slides.length - 1;
    const prevLabel = state.index === 0 ? (opts.coverLabel || '封面') : (opts.prevLabel || '上一页');
    const nextLabel = isLast ? (opts.replayLabel || '重播') : (opts.nextLabel || '下一页');
    let html = '<button class="tp-btn" data-action="wk-prev" aria-label="上一页">' + ICONS.chevL + '<span class="lbl">' + esc(prevLabel) + '</span></button>';
    if (!isLast && (s.dur || opts.defaultDur !== 0)) {
      const durMs = s.dur || opts.defaultDur || 9500;
      html += '<button class="tp-btn" data-action="wk-toggle-pause" aria-pressed="' + state.paused + '" aria-label="' + (state.paused ? '播放' : '暂停') + '">' +
        '<span class="tp-prog ' + (state.paused ? 'hold' : 'run') + '" data-wk-prog="1" style="--dur:' + durMs + 'ms"></span>' +
        '<span class="tp-txt" style="position:relative;z-index:2;display:inline-flex;align-items:center;gap:6px">' + (state.paused ? ICONS.play + '<span class="lbl">播放</span>' : ICONS.pause + '<span class="lbl">暂停</span>') + '</span>' +
      '</button>';
    }
    html += '<button class="tp-btn" data-action="wk-next" aria-label="' + nextLabel + '"><span class="lbl">' + esc(nextLabel) + '</span>' + (isLast ? ICONS.replay : ICONS.chevR) + '</button>';
    transportEl.innerHTML = html;
  }

  function renderSegments() {
    const s = slides[state.index];
    segsEl.style.visibility = s.hideTopProgress ? 'hidden' : 'visible';
    segsEl.innerHTML = slides.map((sl, i) => {
      const cls = i === state.index ? ' active' : i < state.index ? ' done' : '';
      return '<button class="st-seg' + cls + '" data-action="wk-jump" data-idx="' + i + '" title="' + esc(sl.label || ('第 ' + (i + 1) + ' 页')) + '" aria-label="跳转到第 ' + (i + 1) + ' 页"></button>';
    }).join('');
  }

  function renderMenu() {
    menuEl.innerHTML = '<div style="padding:8px 11px 6px;font-size:11px;font-weight:700;color:rgba(255,255,255,.45);letter-spacing:.08em">' + esc(opts.menuTitle || '分镜目录 · 点击跳转') + '</div>' +
      slides.map((s, i) => '<button class="ch-menu-item' + (i === state.index ? ' current' : '') + '" data-action="wk-jump" data-idx="' + i + '">' +
        '<span class="sw" style="background:' + (s.look && s.look.accent || '#1B33D1') + ';box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)"></span>' +
        '<span class="no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span style="flex:1">' + esc(s.label || s.id || ('Slide ' + (i + 1))) + '</span>' +
        (s.chap ? '<span style="font-size:10.5px;color:rgba(255,255,255,.4)">' + esc(s.chap) + '</span>' : '') +
      '</button>').join('');
  }

  function getVp() {
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    return slideMetrics(w, h);
  }

  function getChecks() {
    return store.get(opts.storageKey || 'checked', {}) || {};
  }

  function syncCheckDom() {
    const checks = getChecks();
    root.querySelectorAll('[data-check-wrap]').forEach(wrap => {
      const id = wrap.getAttribute('data-check-wrap');
      const onState = !!checks[id];
      wrap.classList.toggle('checked', onState);
      const inp = wrap.querySelector('input[type="checkbox"]');
      if (inp) inp.checked = onState;
    });
    if (briefContentEl) {
      briefContentEl.querySelectorAll('[data-check-wrap]').forEach(wrap => {
        const id = wrap.getAttribute('data-check-wrap');
        const onState = !!checks[id];
        wrap.classList.toggle('checked', onState);
        const inp = wrap.querySelector('input[type="checkbox"]');
        if (inp) inp.checked = onState;
      });
    }
    updateCheckProgress();
  }

  function updateCheckProgress() {
    const checks = getChecks();
    const total = Object.keys(collectCheckIds()).length;
    const done = collectCheckIds().filter(id => !!checks[id]).length;
    const pct = total ? Math.round(done * 100 / total) : 0;
    [root, briefContentEl].filter(Boolean).forEach(scope => {
      scope.querySelectorAll('[data-check-count]').forEach(el => { el.textContent = done + ' / ' + total; });
      scope.querySelectorAll('[data-check-fill]').forEach(el => { el.style.width = pct + '%'; });
    });
  }

  function collectCheckIds() {
    const set = new Set();
    const scopes = briefContentEl ? [root, briefContentEl] : [root];
    scopes.forEach(sc => sc.querySelectorAll('[data-check-wrap]').forEach(el => set.add(el.getAttribute('data-check-wrap'))));
    if (!set.size && Array.isArray(opts.checkIds)) opts.checkIds.forEach(id => set.add(String(id)));
    return Array.from(set);
  }

  const ctxApi = {
    state,
    get index() { return state.index; },
    goTo,
    next: () => goTo(state.index + 1),
    prev: () => goTo(state.index - 1),
    togglePause,
    pause: () => setPaused(true),
    play: () => setPaused(false),
    openBrief,
    closeBrief,
    refresh: () => renderCurrent(false),
    store,
    getChecks,
    syncCheckDom,
    toast,
    copyText
  };

  function renderCurrent(animate = true) {
    if (destroyed) return;
    if (typeof cleanupSlide === 'function') { try { cleanupSlide(); } catch (e) {} cleanupSlide = null; }
    if (typeof countUpCleanup === 'function') { countUpCleanup(); countUpCleanup = null; }

    const s = slides[state.index];
    applyCurrentLook(s);
    const vp = getVp();
    const inner = s.render(vp, ctxApi);
    const wrapHtml = animate
      ? '<div class="hz-beat">' + inner + '</div>'
      : '<div class="hz-beat wk-no-anim">' + inner + '</div>';
    stage.innerHTML = wrapHtml;
    tagEl.textContent = s.chap ? (s.label || s.chap) : (s.label || opts.tagline || 'Wrapped');
    if (s.tagline) tagEl.textContent = s.tagline;

    renderSegments();
    renderTransport();
    renderMenu();
    syncCheckDom();

    countUpCleanup = runCountUps(stage);

    stage.querySelectorAll('.scroll-area').forEach(el => {
      if (el.scrollHeight > el.clientHeight + 10) {
        el.style.webkitMaskImage = 'linear-gradient(#000 89%, rgba(0,0,0,.25) 100%)';
        el.style.maskImage = 'linear-gradient(#000 89%, rgba(0,0,0,.25) 100%)';
      } else {
        el.style.webkitMaskImage = '';
        el.style.maskImage = '';
      }
    });

    if (typeof opts.onSlideMount === 'function') {
      const ret = opts.onSlideMount(s, { root, stage, vp, ...ctxApi });
      if (typeof ret === 'function') cleanupSlide = ret;
    }
  }

  function goTo(nextIdx, opts2 = {}) {
    const target = clamp(0, Number(nextIdx) || 0, slides.length - 1);
    if (target === state.index && !opts2.force) return;
    menuEl.classList.remove('open');
    const prevLook = slides[state.index].look || {};
    if (!reduced && !opts2.silent) {
      const c = document.createElement('div');
      c.className = 'hg-curtain ' + (target > state.index ? 'next' : 'prev');
      c.style.setProperty('--curtain-bg', prevLook.bg || '#0F1117');
      c.innerHTML = '<div class="hg-curtain-inner" style="background:var(--curtain-bg)"></div>';
      stage.appendChild(c);
      setTimeout(() => c.remove(), 520);
    }
    state.index = target;
    state.run++;
    renderCurrent(true);
    if (typeof opts.onChange === 'function') opts.onChange(state.index, slides[target]);
  }

  function next() {
    if (state.index < slides.length - 1) goTo(state.index + 1);
    else goTo(0);
  }

  function setPaused(paused) {
    state.paused = !!paused;
    const prog = transportEl.querySelector('[data-wk-prog]');
    if (prog) prog.classList.toggle('hold', state.paused);
    const btn = transportEl.querySelector('[data-action="wk-toggle-pause"]');
    if (btn) {
      btn.setAttribute('aria-pressed', String(state.paused));
      btn.setAttribute('aria-label', state.paused ? '播放' : '暂停');
      const txt = btn.querySelector('.tp-txt');
      if (txt) txt.innerHTML = state.paused ? ICONS.play + '<span class="lbl">播放</span>' : ICONS.pause + '<span class="lbl">暂停</span>';
    }
  }

  function togglePause() {
    if (state.index === slides.length - 1) {
      state.paused = false;
      goTo(0);
      return;
    }
    setPaused(!state.paused);
  }

  function openBrief(scrollHash) {
    if (!briefEl) return;
    menuEl.classList.remove('open');
    if (state.mode === 'story') {
      const p = transportEl.querySelector('[data-wk-prog]');
      if (p) p.classList.add('hold');
    }
    state.mode = 'brief';
    opts.renderBrief(briefContentEl, ctxApi);
    briefEl.classList.add('open');
    if (!inline) root.style.visibility = 'hidden';
    else root.style.opacity = '0';
    document.body.style.overflow = 'hidden';
    if (scrollHash) {
      requestAnimationFrame(() => {
        const t = briefEl.querySelector(scrollHash);
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else briefEl.scrollTop = 0;
    syncCheckDom();
  }

  function closeBrief() {
    if (!briefEl || state.mode !== 'brief') return;
    state.mode = 'story';
    briefEl.classList.remove('open');
    root.style.visibility = '';
    root.style.opacity = '';
    document.body.style.overflow = '';
    renderCurrent(false);
  }

  // ── 事件：点击委托（仅绑定在 story root 与 briefEl 内，多实例互不干扰）──
  function handleClick(e) {
    if (!e.target.closest('.ch-menu') && !e.target.closest('[data-action="wk-menu"]') && menuEl.classList.contains('open')) {
      menuEl.classList.remove('open');
    }

    const target = e.target.closest('[data-action]');
    if (!target) return;

    const action = target.getAttribute('data-action');
    // 交给外部钩子（返回 true 表示外部已消费）
    if (typeof opts.onAction === 'function') {
      const handled = opts.onAction(action, target, ctxApi, e);
      if (handled === true) { e.preventDefault(); e.stopPropagation(); return; }
    }

    switch (action) {
      case 'wk-menu':
        e.stopPropagation(); e.preventDefault();
        renderMenu();
        menuEl.classList.toggle('open');
        break;
      case 'wk-prev': e.preventDefault(); goTo(state.index - 1); break;
      case 'wk-next': e.preventDefault(); next(); break;
      case 'wk-jump': e.preventDefault(); goTo(parseInt(target.getAttribute('data-idx'), 10) || 0); break;
      case 'wk-start': {
        e.preventDefault();
        setPaused(false);
        goTo(parseInt(target.getAttribute('data-idx') || '1', 10));
        break;
      }
      case 'wk-toggle-pause': e.preventDefault(); togglePause(); break;
      case 'wk-open-brief': e.preventDefault(); openBrief(target.getAttribute('data-hash') || undefined); break;
      case 'wk-close-brief': e.preventDefault(); closeBrief(); break;
      case 'wk-print': e.preventDefault(); window.print(); break;
      case 'wk-toggle-card': {
        e.preventDefault(); e.stopPropagation();
        const card = target.classList.contains('b-card') ? target : target.closest('.b-card');
        if (card) {
          const openNow = !card.classList.contains('open');
          card.classList.toggle('open', openNow);
          card.querySelectorAll('[data-open-label]').forEach(lbl => {
            lbl.textContent = openNow ? (lbl.getAttribute('data-close-text') || '收起 −') : (lbl.getAttribute('data-open-text') || '展开 +');
          });
        }
        break;
      }
      case 'wk-toggle-row': {
        e.preventDefault(); e.stopPropagation();
        const row = target.classList.contains('s-row') ? target : target.closest('.s-row');
        if (row) row.classList.toggle('open');
        break;
      }
      case 'wk-check': {
        e.stopPropagation();
        const wrap = target.hasAttribute('data-check-wrap') ? target : target.closest('[data-check-wrap]');
        const id = (wrap && wrap.getAttribute('data-check-wrap')) || target.getAttribute('data-id');
        if (!id) break;
        if (e.target.tagName !== 'INPUT') e.preventDefault();
        const cur = Object.assign({}, getChecks());
        cur[id] = !cur[id];
        store.set(opts.storageKey || 'checked', cur);
        syncCheckDom();
        break;
      }
      case 'wk-reset-checks': {
        e.preventDefault(); e.stopPropagation();
        store.set(opts.storageKey || 'checked', {});
        syncCheckDom();
        toast(opts.resetToast || '勾选进度已重置');
        break;
      }
      case 'wk-copy': {
        e.preventDefault(); e.stopPropagation();
        let text = target.getAttribute('data-copy') || '';
        const from = target.getAttribute('data-copy-from');
        if (!text && from) {
          const scope = target.closest('.hz-root, .brief') || document;
          const src = scope.querySelector(from) || document.querySelector(from);
          if (src) text = src.innerText || src.textContent || '';
        }
        copyText(text).then(ok => {
          toast(ok ? (target.getAttribute('data-copy-toast') || '已复制到剪贴板，直接粘贴即可') : '浏览器限制了自动复制，请手动全选复制');
          if (ok) flashCopiedBtn(target, target.getAttribute('data-copied-label') || '✓ 已复制');
        });
        break;
      }
      default:
        break;
    }
  }

  on(root, 'click', handleClick);
  if (briefEl) on(briefEl, 'click', handleClick);

  // transport 进度动画结束 → 自动翻页
  on(transportEl, 'animationend', (ev) => {
    if (ev.animationName !== 'hzPillProg') return;
    if (!state.paused && state.mode === 'story' && state.index < slides.length - 1) {
      goTo(state.index + 1);
    }
  });

  // 键盘
  on(window, 'keydown', (e) => {
    if (!opts.keyboard && opts.keyboard !== undefined) return;
    if (e.metaKey || e.ctrlKey || e.altKey || destroyed) return;
    if (inline) {
      const focusInside = root.contains(document.activeElement) || (briefEl && briefEl.contains(document.activeElement));
      if (!hovering && !focusInside) return;
    }
    const inInput = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT');
    if (e.key === 'Escape') {
      if (menuEl.classList.contains('open')) { menuEl.classList.remove('open'); return; }
      if (state.mode === 'brief') { closeBrief(); return; }
      return;
    }
    if (state.mode === 'brief') {
      if (e.key.toLowerCase() === 'b' && !inInput) { e.preventDefault(); closeBrief(); }
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goTo(state.index + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goTo(state.index - 1); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(slides.length - 1); }
    else if (e.key === ' ') {
      if (inInput || (document.activeElement && document.activeElement.closest('button, a[href]'))) return;
      e.preventDefault(); togglePause();
    } else if (e.key.toLowerCase() === 'b' && !inInput && briefEl) { e.preventDefault(); openBrief(); }
    else if (e.key.toLowerCase() === 'm' && !inInput) { e.preventDefault(); renderMenu(); menuEl.classList.toggle('open'); }
  }, true);

  on(root, 'pointerenter', () => { hovering = true; });
  on(root, 'pointerleave', () => { hovering = false; });

  // 触屏/鼠标拖拽滑动
  let swipeStart = null;
  on(stage, 'pointerdown', (e) => {
    if (e.target.closest('button, a, input, label, .b-card, .s-row, canvas')) { swipeStart = null; return; }
    swipeStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  on(stage, 'pointerup', (e) => {
    const s = swipeStart;
    swipeStart = null;
    if (!s || (opts.swipe === false)) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      goTo(state.index + (dx < 0 ? 1 : -1));
    }
  });
  on(stage, 'pointercancel', () => { swipeStart = null; });

  // resize 防抖（无动画重绘）
  let resizeTimer = null;
  on(window, 'resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (!destroyed && state.mode === 'story') renderCurrent(false); }, 120);
  });

  // 后台标签页暂停
  if (opts.pauseOnHidden !== false) {
    on(document, 'visibilitychange', () => {
      const p = transportEl.querySelector('[data-wk-prog]');
      if (!p) return;
      if (document.hidden) p.classList.add('hold');
      else if (!state.paused && state.mode === 'story') p.classList.remove('hold');
    });
  }

  renderCurrent(true);

  return {
    el: root,
    stage,
    briefEl,
    get index() { return state.index; },
    get paused() { return state.paused; },
    get mode() { return state.mode; },
    state,
    goTo,
    next,
    prev: () => goTo(state.index - 1),
    togglePause,
    pause: () => setPaused(true),
    play: () => setPaused(false),
    openBrief,
    closeBrief,
    refresh: () => renderCurrent(false),
    getChecks,
    store,
    destroy() {
      destroyed = true;
      clearTimeout(resizeTimer);
      if (typeof cleanupSlide === 'function') { try { cleanupSlide(); } catch (e) {} }
      if (typeof countUpCleanup === 'function') countUpCleanup();
      disposers.forEach(fn => fn());
      document.body.style.overflow = '';
      if (createdRoot && root.parentNode) root.parentNode.removeChild(root);
      if (briefEl && briefEl.parentNode) briefEl.parentNode.removeChild(briefEl);
    }
  };
}


  const api = {
    version: "1.0.0",
    THEMES,
    LOOKS,
    ICONS,
    esc,
    clamp,
    prefersReducedMotion,
    styleAt,
    d,
    up,
    fade,
    cnt,
    slideMetrics,
    shell,
    applyLook,
    deriveLook,
    hexToRgb,
    contrastRatio,
    runCountUps,
    ensureToastEl,
    toast,
    copyText,
    fallbackCopy,
    flashCopiedBtn,
    createStore,
    createIsoCity,
    SHARE_PALETTES,
    estimateTextWidth,
    fitSvgFontSize,
    buildShareSVG,
    svgToPngBlob,
    downloadSharePNG,
    createStory
  };

  global.WrappedKit = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
