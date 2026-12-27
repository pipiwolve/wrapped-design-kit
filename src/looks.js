/* looks.js — 主题配色（LOOKS）与 CSS 变量应用、对比度工具 */

// __THEMES_INJECT__（由 scripts/build.mjs 从 tokens/tokens.json 同步，勿手改本常量）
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

export { THEMES };

/** 便捷别名：LOOKS 直接引用 THEMES */
export const LOOKS = THEMES;

/**
 * 将一套主题应用到根容器与舞台（两个都必须写，否则顶部/底部 chrome 会拿到旧主题变量）。
 * 若 look 只给了 bg 与 accent，其余角色自动推导。
 */
export function applyLook(targets, look, opts = {}) {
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
export function deriveLook(bg, accent, partial = {}) {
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

export function hexToRgb(c) {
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
export function contrastRatio(bg, fg) {
  const l1 = relLuminance(toHex6(bg) || '#000000');
  const l2 = relLuminance(toHex6(fg) || '#FFFFFF');
  const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}
