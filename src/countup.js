/* countup.js — rAF 数字滚动（支持小数位、后缀、千分位与 reduced-motion） */

export function runCountUps(root, opts = {}) {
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
