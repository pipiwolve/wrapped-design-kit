/* city.js — 等距 3D 城市 Canvas（DPR 自适应、多边形命中检测、单个悬浮标签平滑跟随）
 *
 * 数据格式：data = [{ label: '12/01', value: 42, note: '可选副文案', rest: false }]
 *   - value === 0 或 rest === true → 画成绿色平地（代表休息日 / 零产出日）
 *   - maxValue 自动取数据最大值（也可通过 opts.maxValue 指定）
 *
 * 返回实例方法：{ destroy, setData, setHovered, getHovered }
 */

export function createIsoCity(canvas, initialData = [], options = {}) {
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
