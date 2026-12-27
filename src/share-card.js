/* share-card.js — 纯内联 SVG 分享卡生成 + Canvas 2x PNG 导出（零跨域污染、自动防文字溢出） */

export const SHARE_PALETTES = {
  lavender: { bg: '#D5C4FF', soft: '#C6B1FA', ink: '#1C1036', accent: '#3B1A9E' },
  ivory: { bg: '#F3F0E8', soft: '#E2D9F3', ink: '#0E1015', accent: '#153CC6' },
  mint: { bg: '#BDF5D6', soft: '#9BE8BF', ink: '#06281D', accent: '#0A7A52' },
  sky: { bg: '#8FD3FF', soft: '#6FBFF5', ink: '#05203A', accent: '#1B33D1' },
  dark: { bg: '#14172E', soft: '#23284D', ink: '#F6F1FF', accent: '#DDFB4B' }
};

/** 估算文本像素宽度：CJK/全角按 1em，大写字母与数字按 0.62em，其余按 0.55em */
export function estimateTextWidth(text, fontSize) {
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
export function fitSvgFontSize(text, baseSize, maxWidth, minSize = 12) {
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
export function buildShareSVG(mode = 'port', cfg = {}) {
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
export function svgToPngBlob(svg, W, H, scale = 2, bgFill = '#D5C4FF') {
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

export async function downloadSharePNG(mode = 'port', cfg = {}, filename) {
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
