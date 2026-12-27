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

export function createStory(opts) {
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
