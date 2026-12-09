/* 词盏 · 划词气泡与词典面板 */
(function () {
  'use strict';

  const C = globalThis.Cizhan;
  if (!C) return;

  const ICONS = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1.2 5 2.7 2.4V12H6.5v-1.6L9.2 8 8 3Z"/><path d="M12 12v8"/></svg>',
    settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="10" height="10" rx="2"/><path d="M15 9V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6.5 9H3v6h3.5L11 19V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/></svg>',
    external: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>'
  };

  const state = {
    settings: C.normalize(C.DEFAULTS),
    host: null,
    shadow: null,
    app: null,
    bubble: null,
    panel: null,
    wordEl: null,
    phoneticsEl: null,
    tagsEl: null,
    bodyEl: null,
    tabs: [],
    footerDot: null,
    footerText: null,
    openBtn: null,
    toastEl: null,
    copyBtn: null,
    speakBtn: null,
    pinBtn: null,

    open: false,
    pinned: false,
    word: '',
    activeSource: C.DEFAULTS.defaultSource,
    results: new Map(),
    requestSeq: 0,
    showAllExamples: false,
    anchor: null,
    bubbleInfo: null,
    audio: null,
    autoSpoke: false,
    hoverCloseTimer: 0,
    closeTimer: 0,
    toastTimer: 0,
    bubbleTimer: 0,
    themeMedia: null
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svg(name) {
    const wrapper = document.createElement('span');
    wrapper.innerHTML = ICONS[name] || '';
    return wrapper.firstElementChild;
  }

  function truncate(text, length) {
    const value = String(text || '');
    return value.length > length ? value.slice(0, length - 1) + '…' : value;
  }

  function sanitize(text) {
    return String(text == null ? '' : text)
      .replace(/\u00a0/g, ' ')
      .replace(/[\u200b-\u200d\ufeff]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isWordy(text) {
    try {
      return /[\p{L}\p{N}]/u.test(text);
    } catch (err) {
      return /[A-Za-z0-9\u3400-\u9fff]/.test(text);
    }
  }

  function isTextField(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.tagName === 'TEXTAREA') return true;
    if (node.tagName !== 'INPUT') return false;
    const type = (node.getAttribute('type') || 'text').toLowerCase();
    return ['text', 'search', 'url', 'email', 'tel', 'number'].includes(type);
  }

  function rectFrom(rect) {
    return {
      left: Number(rect.left) || 0,
      right: Number(rect.right) || 0,
      top: Number(rect.top) || 0,
      bottom: Number(rect.bottom) || 0,
      width: Number(rect.width) || 0,
      height: Number(rect.height) || 0
    };
  }

  function centerAnchor() {
    const width = Math.min(404, window.innerWidth - 16);
    return {
      left: Math.max(8, (window.innerWidth - width) / 2),
      right: Math.max(8, (window.innerWidth + width) / 2),
      top: 80,
      bottom: 80,
      width,
      height: 0
    };
  }

  function applyTheme() {
    if (!state.app) return;
    state.app.dataset.theme = C.resolveTheme(state.settings.theme);
  }

  function ensureUI() {
    if (state.host) return true;
    if (!document.documentElement) return false;

    const host = document.createElement('div');
    host.id = 'cizhan-extension-root';
    const hostStyle = {
      all: 'initial',
      position: 'fixed',
      top: '0',
      left: '0',
      width: '0',
      height: '0',
      overflow: 'visible',
      zIndex: '2147483647',
      pointerEvents: 'none'
    };
    for (const [key, value] of Object.entries(hostStyle)) {
      host.style.setProperty(key.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), value, 'important');
    }

    const shadow = host.attachShadow({ mode: 'open' });
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync((globalThis.CizhanStyles || {}).css || '');
      shadow.adoptedStyleSheets = [sheet];
    } catch (err) {
      const style = document.createElement('style');
      style.textContent = (globalThis.CizhanStyles || {}).css || '';
      shadow.appendChild(style);
    }

    const app = el('div', 'cz-app');
    app.dataset.theme = C.resolveTheme(state.settings.theme);
    app.innerHTML = [
      '<button type="button" class="cz-bubble" hidden aria-label="用词盏查询选中文字">',
      '  <span class="cz-bubble-mark" aria-hidden="true">译</span>',
      '</button>',
      '<section class="cz-panel" hidden tabindex="-1" role="dialog" aria-modal="false" aria-label="词盏词典">',
      '  <div class="cz-progress" aria-hidden="true"></div>',
      '  <header class="cz-header">',
      '    <div class="cz-brand" aria-hidden="true"><span class="cz-logo">词</span><span class="cz-brand-text">词盏</span></div>',
      '    <div class="cz-tabs" role="tablist" aria-label="选择词典">',
      '      <button type="button" class="cz-tab is-active" data-action="source" data-source="youdao" role="tab" aria-selected="true"><span class="cz-tab-mark">有</span><span class="cz-tab-label">有道</span></button>',
      '      <button type="button" class="cz-tab" data-action="source" data-source="bing" role="tab" aria-selected="false"><span class="cz-tab-mark">B</span><span class="cz-tab-label">必应</span></button>',
      '    </div>',
      '    <div class="cz-actions">',
      '      <button type="button" class="cz-icon-btn" data-action="pin" title="固定面板" aria-label="固定面板" aria-pressed="false">' + ICONS.pin + '</button>',
      '      <button type="button" class="cz-icon-btn" data-action="settings" title="词盏设置" aria-label="打开设置">' + ICONS.settings + '</button>',
      '      <button type="button" class="cz-icon-btn" data-action="close" title="关闭（Esc）" aria-label="关闭词典">' + ICONS.close + '</button>',
      '    </div>',
      '  </header>',
      '  <div class="cz-hero">',
      '    <div class="cz-word-row">',
      '      <h1 class="cz-word"></h1>',
      '      <div class="cz-word-actions">',
      '        <button type="button" class="cz-icon-btn" data-action="speak-default" title="播放默认发音" aria-label="播放默认发音" hidden>' + ICONS.speaker + '</button>',
      '        <button type="button" class="cz-icon-btn" data-action="copy" title="复制释义" aria-label="复制释义" hidden>' + ICONS.copy + '</button>',
      '      </div>',
      '    </div>',
      '    <div class="cz-meta-row"><div class="cz-phonetics"></div><div class="cz-tags"></div></div>',
      '  </div>',
      '  <div class="cz-body" role="tabpanel" aria-live="polite"></div>',
      '  <footer class="cz-footer">',
      '    <span class="cz-source"><span class="cz-source-dot" data-source="youdao"></span><span class="cz-source-text">有道词典</span></span>',
      '    <button type="button" class="cz-open" data-action="open-page" title="在词典网站中打开">打开原页 ' + ICONS.external + '</button>',
      '  </footer>',
      '  <div class="cz-toast" role="status"></div>',
      '</section>'
    ].join('');

    shadow.appendChild(app);
    document.documentElement.appendChild(host);

    state.host = host;
    state.shadow = shadow;
    state.app = app;
    state.bubble = app.querySelector('.cz-bubble');
    state.panel = app.querySelector('.cz-panel');
    state.wordEl = app.querySelector('.cz-word');
    state.phoneticsEl = app.querySelector('.cz-phonetics');
    state.tagsEl = app.querySelector('.cz-tags');
    state.bodyEl = app.querySelector('.cz-body');
    state.tabs = Array.from(app.querySelectorAll('.cz-tab'));
    state.footerDot = app.querySelector('.cz-source-dot');
    state.footerText = app.querySelector('.cz-source-text');
    state.openBtn = app.querySelector('.cz-open');
    state.toastEl = app.querySelector('.cz-toast');
    state.copyBtn = app.querySelector('.cz-word-actions [data-action="copy"]');
    state.speakBtn = app.querySelector('.cz-word-actions [data-action="speak-default"]');
    state.pinBtn = app.querySelector('[data-action="pin"]');

    state.bubble.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    state.bubble.addEventListener('mouseenter', () => {
      if (state.bubbleInfo && !(state.open && state.word === state.bubbleInfo.text)) {
        openLookup(state.bubbleInfo.text, state.bubbleInfo.rect);
      }
    });
    state.bubble.addEventListener('mouseleave', () => {
      /* 气泡因打开面板而隐藏时会触发一次"伪离开"，此时不关闭面板。 */
      if (state.bubble.hidden) return;
      schedulePanelClose();
    });
    state.bubble.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      cancelPanelClose();
      if (state.bubbleInfo) {
        openLookup(state.bubbleInfo.text, state.bubbleInfo.rect);
      }
    });

    state.panel.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
    });
    state.panel.addEventListener('mouseenter', cancelPanelClose);
    state.panel.addEventListener('mouseleave', schedulePanelClose);

    app.addEventListener('click', onAppClick);
    app.querySelector('.cz-tabs').addEventListener('keydown', onTabKeyDown);
    applyTheme();
    return true;
  }

  function onAppClick(event) {
    const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
    if (!target || !state.app || !state.app.contains(target)) return;
    const action = target.dataset.action;

    if (action === 'source') {
      selectSource(target.dataset.source);
      return;
    }
    if (action === 'close') {
      closePanel();
      return;
    }
    if (action === 'pin') {
      togglePin();
      return;
    }
    if (action === 'settings') {
      chrome.runtime.sendMessage({ type: 'OPEN_OPTIONS' }).catch(() => {});
      return;
    }
    if (action === 'copy') {
      copyCurrent();
      return;
    }
    if (action === 'speak-default') {
      const phonetic = defaultPhonetic(getActiveData());
      if (phonetic && phonetic.audio) playAudio(phonetic.audio);
      return;
    }
    if (action === 'speak') {
      const url = target.dataset.audio;
      if (url) playAudio(url);
      return;
    }
    if (action === 'retry') {
      loadSource(state.activeSource, true);
      return;
    }
    if (action === 'open-page') {
      const data = getActiveData();
      const url = data ? data.url : C.lookupUrl(state.activeSource, state.word);
      chrome.runtime.sendMessage({ type: 'OPEN_TAB', url }).catch(() => {
        window.open(url, '_blank', 'noopener');
      });
      return;
    }
    if (action === 'more-examples') {
      state.showAllExamples = !state.showAllExamples;
      render();
    }
  }

  function onTabKeyDown(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') {
      return;
    }
    if (!state.tabs.length) return;
    event.preventDefault();
    const current = state.tabs.findIndex((tab) => tab.dataset.source === state.activeSource);
    let next = current;
    if (event.key === 'ArrowLeft') next = (current - 1 + state.tabs.length) % state.tabs.length;
    if (event.key === 'ArrowRight') next = (current + 1) % state.tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = state.tabs.length - 1;
    selectSource(state.tabs[next].dataset.source);
    state.tabs[next].focus();
  }

  function togglePin() {
    state.pinned = !state.pinned;
    if (state.pinBtn) {
      state.pinBtn.classList.toggle('is-pinned', state.pinned);
      state.pinBtn.setAttribute('aria-pressed', String(state.pinned));
      state.pinBtn.title = state.pinned ? '取消固定' : '固定面板';
    }
    toast(state.pinned ? '已固定，点击别处不会关闭' : '已取消固定');
  }

  function updatePinButton() {
    if (!state.pinBtn) return;
    state.pinBtn.classList.toggle('is-pinned', state.pinned);
    state.pinBtn.setAttribute('aria-pressed', String(state.pinned));
    state.pinBtn.title = state.pinned ? '取消固定' : '固定面板';
  }

  function showBubble(info) {
    if (!ensureUI()) return;
    state.bubbleInfo = info;
    state.bubble.hidden = false;
    state.bubble.style.animation = 'none';
    void state.bubble.offsetWidth;
    state.bubble.style.animation = '';
    positionBubble(info.rect);
    state.bubble.title = '用词盏查询“' + truncate(info.text, 18) + '”';
    state.bubble.setAttribute('aria-label', '查询“' + truncate(info.text, 24) + '”');
  }

  function hideBubble() {
    state.bubbleInfo = null;
    if (state.bubble) state.bubble.hidden = true;
  }

  /* 悬停触发的关闭逻辑：鼠标离开气泡/面板时延迟关闭，移入面板则取消。 */
  function schedulePanelClose() {
    if (!state.open || state.pinned || !state.panel || state.panel.hidden) return;
    window.clearTimeout(state.hoverCloseTimer);
    state.hoverCloseTimer = window.setTimeout(() => {
      if (state.open && !state.pinned && !state.panel.hidden) {
        closePanel();
      }
    }, 200);
  }

  function cancelPanelClose() {
    window.clearTimeout(state.hoverCloseTimer);
  }

  function positionBubble(rect) {
    if (!state.bubble || state.bubble.hidden) return;
    const size = 32;
    const margin = 8;
    let left = rect.left + rect.width / 2 - size / 2;
    left = Math.min(Math.max(left, margin), Math.max(margin, window.innerWidth - size - margin));
    let top = rect.bottom + 8;
    if (top + size > window.innerHeight - margin) top = rect.top - size - 8;
    top = Math.min(Math.max(top, margin), Math.max(margin, window.innerHeight - size - margin));
    state.bubble.style.left = Math.round(left) + 'px';
    state.bubble.style.top = Math.round(top) + 'px';
  }

  function positionPanel() {
    if (!state.panel || state.panel.hidden) return;
    const margin = 8;
    const width = state.panel.offsetWidth || 404;
    const height = state.panel.offsetHeight || 420;
    const anchor = state.anchor || centerAnchor();
    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    let left = Math.min(Math.max(anchor.left, margin), maxLeft);

    /* 气泡可见时为它留出空间，避免面板盖住悬停锚点。 */
    const bubbleSpace = state.bubbleInfo && state.bubble && !state.bubble.hidden ? 48 : 0;
    let top = anchor.bottom + 10 + bubbleSpace;
    if (top + height > window.innerHeight - margin) {
      top = anchor.top - height - 10;
    }
    if (top < margin) {
      const spaceBelow = window.innerHeight - anchor.bottom - 10 - margin;
      const spaceAbove = anchor.top - 10 - margin;
      top = spaceAbove > spaceBelow ? margin : Math.max(margin, window.innerHeight - height - margin);
    }
    top = Math.min(Math.max(top, margin), Math.max(margin, window.innerHeight - height - margin));

    const originX = Math.min(Math.max(anchor.left + anchor.width / 2 - left, 18), Math.max(18, width - 18));
    const originY = top > anchor.top ? 0 : 100;
    state.panel.style.transformOrigin = Math.round(originX) + 'px ' + originY + '%';
    state.panel.style.left = Math.round(left) + 'px';
    state.panel.style.top = Math.round(top) + 'px';
  }

  function readSelectionInfo() {
    const active = document.activeElement;
    if (isTextField(active)) {
      const start = active.selectionStart;
      const end = active.selectionEnd;
      if (start !== null && end !== null && end > start) {
        const text = sanitize(active.value.slice(start, end));
        if (text) return { text, rect: rectFrom(active.getBoundingClientRect()), fromInput: true };
      }
    }

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
    const text = sanitize(selection.toString());
    if (!text) return null;

    const range = selection.getRangeAt(0);
    const container = range.commonAncestorContainer;
    if (state.shadow && container && state.shadow.contains(container)) return null;

    let rect = null;
    try {
      const rects = Array.from(range.getClientRects()).filter((item) => item.width > 0 || item.height > 0);
      rect = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
    } catch (err) {
      rect = range.getBoundingClientRect();
    }
    if (!rect) return null;
    return { text, rect: rectFrom(rect), fromInput: false };
  }

  function handleSelection(info) {
    if (!info || !isWordy(info.text)) return;
    if (info.text.length > state.settings.maxSelectionLength) return;

    if (state.open && state.pinned) return;
    if (state.open) closePanel(true);

    if (state.settings.triggerMode === 'instant') {
      openLookup(info.text, info.rect);
    } else {
      showBubble(info);
    }
  }

  function onMouseUp(event) {
    if (!state.settings.enabled || event.button !== 0 || isInsideUi(event)) return;
    window.setTimeout(() => {
      if (!state.settings.enabled) return;
      const info = readSelectionInfo();
      if (!info) {
        if (!state.open) hideBubble();
        return;
      }
      handleSelection(info);
    }, 18);
  }

  function onKeyDown(event) {
    if (event.key !== 'Escape') return;
    if (!state.open && (!state.bubble || state.bubble.hidden)) return;
    event.preventDefault();
    event.stopPropagation();
    hideBubble();
    closePanel(true);
  }

  function onKeyUp(event) {
    if (!state.settings.enabled || isInsideUi(event)) return;
    const isSelectionKey = event.shiftKey && /^(Arrow|Home|End)/.test(event.key);
    if (!isSelectionKey) return;
    window.setTimeout(() => {
      const info = readSelectionInfo();
      if (info) handleSelection(info);
    }, 20);
  }

  function onPointerDown(event) {
    if (isInsideUi(event)) return;
    hideBubble();
    if (state.open && !state.pinned) closePanel();
  }

  function onScroll() {
    if (state.bubble && !state.bubble.hidden) hideBubble();
  }

  function onResize() {
    hideBubble();
    if (state.open) positionPanel();
  }

  function onSelectionChange() {
    if (!state.bubble || state.bubble.hidden || state.open) return;
    if (state.bubbleInfo && state.bubbleInfo.fromInput) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) hideBubble();
  }

  function isInsideUi(event) {
    if (!state.host) return false;
    if (event.composedPath && event.composedPath().includes(state.host)) return true;
    return event.target === state.host;
  }

  function bindPageEvents() {
    document.addEventListener('mouseup', onMouseUp, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('selectionchange', onSelectionChange);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
  }

  function openLookup(rawText, rect, options) {
    const text = sanitize(rawText);
    if (!text || !isWordy(text)) return;
    if (!ensureUI()) return;

    const source = options && options.source && C.SOURCES[options.source]
      ? options.source
      : state.settings.defaultSource;

    state.word = text.slice(0, C.LIMITS.maxSelection);
    state.activeSource = source;
    state.anchor = rect ? rectFrom(rect) : centerAnchor();
    state.results = new Map();
    state.requestSeq += 1;
    state.showAllExamples = false;
    state.autoSpoke = false;
    state.open = true;
    state.pinned = false;
    cancelPanelClose();
    if (state.bubbleInfo && state.bubbleInfo.text === text && state.bubble) {
      /* 悬停触发时保留气泡作为锚点，方便鼠标滑入面板。 */
      state.bubble.hidden = false;
    } else {
      hideBubble();
    }
    updatePinButton();
    window.clearTimeout(state.closeTimer);
    state.panel.classList.remove('is-leaving');
    state.panel.hidden = false;
    state.panel.style.animation = 'none';
    void state.panel.offsetWidth;
    state.panel.style.animation = '';
    state.panel.setAttribute('aria-label', '词盏词典：' + truncate(state.word, 40));

    render();
    positionPanel();
    window.requestAnimationFrame(positionPanel);
    loadSource(source);
  }

  function closePanel(immediate) {
    if (!state.open || !state.panel) return;
    state.open = false;
    state.requestSeq += 1;
    state.pinned = false;
    updatePinButton();
    state.panel.classList.remove('is-loading');

    if (state.audio) {
      try { state.audio.pause(); } catch (err) { /* ignore */ }
    }

    if (immediate) {
      state.panel.hidden = true;
      state.panel.classList.remove('is-leaving');
      return;
    }

    state.panel.classList.add('is-leaving');
    window.clearTimeout(state.closeTimer);
    state.closeTimer = window.setTimeout(() => {
      if (!state.open) {
        state.panel.hidden = true;
        state.panel.classList.remove('is-leaving');
      }
    }, 125);
  }

  function getActiveEntry() {
    return state.results.get(state.activeSource) || null;
  }

  function getActiveData() {
    const entry = getActiveEntry();
    return entry && entry.status === 'ready' ? entry.data : null;
  }

  async function loadSource(source, force) {
    if (!state.open) return;
    const word = state.word;
    const seq = state.requestSeq;
    const existing = state.results.get(source);

    if (!force && existing && existing.word === word) {
      if (existing.status === 'loading' || existing.status === 'ready') {
        render();
        return;
      }
    }

    state.results.set(source, { status: 'loading', word });
    if (state.activeSource === source) render();
    else renderTabs();

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'FETCH_DICTIONARY',
        source,
        word
      });
      if (!state.open || state.requestSeq !== seq || state.word !== word) return;
      if (!response || !response.ok) {
        throw new Error((response && response.error) || '查询失败，请稍后重试');
      }
      state.results.set(source, { status: 'ready', word, data: response.data });
      if (state.settings.autoSpeak && !state.autoSpoke && state.activeSource === source) {
        state.autoSpoke = true;
        playFirstAudio(response.data);
      }
    } catch (err) {
      if (!state.open || state.requestSeq !== seq || state.word !== word) return;
      let message = err && err.message ? err.message : '查询失败，请稍后重试';
      if (/Extension context invalidated|message port closed|Receiving end does not exist/i.test(message)) {
        message = '扩展刚刚更新，请刷新页面后再试';
      }
      state.results.set(source, { status: 'error', word, error: message });
    }

    render();
  }

  function selectSource(source) {
    if (!source || !C.SOURCES[source] || !state.open || source === state.activeSource) return;
    state.activeSource = source;
    state.showAllExamples = false;
    render();
    const entry = state.results.get(source);
    if (!entry || entry.word !== state.word) {
      loadSource(source);
    } else {
      positionPanel();
      positionPanelAfterRender();
    }
  }

  function render() {
    if (!state.open || !state.panel) return;

    const entry = getActiveEntry();
    const data = getActiveData();
    const loading = !entry || entry.status === 'loading';
    const word = data ? data.word : state.word;

    state.panel.classList.toggle('is-loading', Boolean(entry && entry.status === 'loading'));

    state.wordEl.textContent = word;
    state.wordEl.classList.toggle('is-long', word.length > 22);
    state.copyBtn.hidden = !data;
    state.speakBtn.hidden = !(data && defaultPhonetic(data));
    state.speakBtn.title = '播放' + (C.PRONUNCIATION[state.settings.defaultPronunciation]
      ? C.PRONUNCIATION[state.settings.defaultPronunciation].label : '默认') + '音';

    renderPhonetics(data);
    renderTags(data);
    renderTabs();
    renderBody();
    renderFooter();

    positionPanel();
    positionPanelAfterRender();
  }

  function positionPanelAfterRender() {
    window.requestAnimationFrame(() => {
      if (state.open) positionPanel();
    });
  }

  function renderPhonetics(data) {
    state.phoneticsEl.replaceChildren();
    if (!data || !Array.isArray(data.phonetics)) return;

    const defaultLabel = C.PRONUNCIATION[state.settings.defaultPronunciation]
      ? C.PRONUNCIATION[state.settings.defaultPronunciation].label
      : '';

    for (const phonetic of data.phonetics) {
      if (!phonetic || !phonetic.value) continue;
      const isDefault = phonetic.label && phonetic.label === defaultLabel;
      const item = el('span', 'cz-phonetic' + (isDefault ? ' is-default' : ''));
      item.appendChild(el('span', 'cz-phonetic-label', phonetic.label || ''));
      item.appendChild(el('span', 'cz-phonetic-value', phonetic.value));
      if (phonetic.audio) {
        const button = el('button', 'cz-speak');
        button.type = 'button';
        button.dataset.action = 'speak';
        button.dataset.audio = phonetic.audio;
        button.title = (isDefault ? '默认' : '') + '播放' + (phonetic.label || '') + '发音';
        button.setAttribute('aria-label', '播放' + (phonetic.label || '') + '发音');
        button.appendChild(svg('speaker'));
        item.appendChild(button);
      }
      state.phoneticsEl.appendChild(item);
    }
  }

  function defaultPhonetic(data) {
    if (!data || !Array.isArray(data.phonetics)) return null;
    const label = C.PRONUNCIATION[state.settings.defaultPronunciation]
      ? C.PRONUNCIATION[state.settings.defaultPronunciation].label
      : '';
    return data.phonetics.find((phonetic) => phonetic.label === label && phonetic.audio) ||
      data.phonetics.find((phonetic) => phonetic.audio) ||
      null;
  }

  function renderTags(data) {
    state.tagsEl.replaceChildren();
    if (!data || !Array.isArray(data.tags)) return;
    for (const tag of data.tags.slice(0, 6)) {
      state.tagsEl.appendChild(el('span', 'cz-tag', tag));
    }
  }

  function renderTabs() {
    for (const tab of state.tabs) {
      const source = tab.dataset.source;
      const active = source === state.activeSource;
      const entry = state.results.get(source);
      tab.classList.toggle('is-active', active);
      tab.classList.toggle('is-loading', Boolean(entry && entry.status === 'loading' && entry.word === state.word));
      tab.classList.toggle('is-error', Boolean(entry && entry.status === 'error' && entry.word === state.word));
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      tab.title = entry && entry.status === 'error' && entry.word === state.word
        ? entry.error
        : '切换到' + C.SOURCES[source].fullName;
    }
  }

  function renderBody() {
    const entry = getActiveEntry();
    const data = getActiveData();
    const key = state.activeSource + '\n' + state.word;
    const previousKey = state.bodyEl.dataset.key || '';
    const previousScroll = state.bodyEl.scrollTop;

    state.bodyEl.replaceChildren();
    state.bodyEl.dataset.key = key;
    state.bodyEl.setAttribute('aria-busy', String(Boolean(entry && entry.status === 'loading')));

    if (!entry || entry.status === 'loading') {
      renderSkeleton();
    } else if (entry.status === 'error') {
      renderError(entry.error);
    } else if (data) {
      renderData(data);
    } else {
      state.bodyEl.appendChild(el('div', 'cz-empty', '暂时没有找到释义，换一个词试试看。'));
    }

    state.bodyEl.scrollTop = previousKey === key ? previousScroll : 0;
  }

  function renderSkeleton() {
    const box = el('div', 'cz-skeleton');
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = [
      '<div class="sk sk-word"></div>',
      '<div class="sk sk-line"></div>',
      '<div class="sk sk-line short"></div>',
      '<div class="sk sk-gap"></div>',
      '<div class="sk sk-block"></div>',
      '<div class="sk sk-line"></div>',
      '<div class="sk sk-line short"></div>',
      '<div class="sk sk-line tiny"></div>'
    ].join('');
    state.bodyEl.appendChild(box);
  }

  function renderError(message) {
    const box = el('div', 'cz-error');
    box.appendChild(el('div', 'cz-error-icon', '?'));
    const notFound = /没有找到|未找到|暂时没有/.test(message || '');
    box.appendChild(el('p', 'cz-error-title', notFound ? '这个词暂时没有收录' : '这次没有查到'));
    box.appendChild(el('p', 'cz-error-text', message || '可以换个拼写，或者直接去词典网页看看。'));

    const actions = el('div', 'cz-error-actions');
    const retry = el('button', 'cz-button is-primary', '重试');
    retry.type = 'button';
    retry.dataset.action = 'retry';
    const open = el('button', 'cz-button', '去网页查');
    open.type = 'button';
    open.dataset.action = 'open-page';
    actions.appendChild(retry);
    actions.appendChild(open);
    box.appendChild(actions);
    state.bodyEl.appendChild(box);
  }

  function makeSection(title, count) {
    const section = el('section', 'cz-section');
    const heading = el('h2', 'cz-section-title');
    heading.appendChild(document.createTextNode(title));
    if (count) heading.appendChild(el('span', 'cz-section-count', String(count).padStart(2, '0')));
    section.appendChild(heading);
    return section;
  }

  function renderData(data) {
    let rendered = 0;

    if (data.definitions && data.definitions.length) {
      rendered += 1;
      const section = makeSection('释义', data.definitions.length);
      const list = el('div', 'cz-senses');
      for (const item of data.definitions) {
        const row = el('div', 'cz-sense' + (item.pos ? '' : ' is-nopos'));
        if (item.pos) row.appendChild(el('span', 'cz-pos', item.pos));
        const main = el('div', 'cz-sense-main');
        main.appendChild(el('p', 'cz-sense-text', item.text));
        if (item.note && item.note !== item.text) {
          main.appendChild(el('p', 'cz-sense-note', item.note));
        }
        row.appendChild(main);
        list.appendChild(row);
      }
      section.appendChild(list);
      state.bodyEl.appendChild(section);
    }

    if (data.forms && data.forms.length) {
      rendered += 1;
      const section = makeSection('变形');
      const forms = el('div', 'cz-forms');
      for (const form of data.forms) {
        const chip = el('span', 'cz-form');
        chip.appendChild(el('span', 'cz-form-label', form.label));
        chip.appendChild(document.createTextNode(form.value));
        forms.appendChild(chip);
      }
      section.appendChild(forms);
      state.bodyEl.appendChild(section);
    }

    if (data.phrases && data.phrases.length) {
      rendered += 1;
      const section = makeSection('短语', data.phrases.length);
      const list = el('div', 'cz-phrases');
      for (const phrase of data.phrases) {
        const row = el('div', 'cz-phrase');
        row.appendChild(el('span', 'cz-phrase-en', phrase.text));
        row.appendChild(el('span', 'cz-phrase-zh', phrase.trans));
        list.appendChild(row);
      }
      section.appendChild(list);
      state.bodyEl.appendChild(section);
    }

    if (state.settings.showExamples && data.examples && data.examples.length) {
      rendered += 1;
      const section = makeSection('例句', data.examples.length);
      const list = el('div', 'cz-examples');
      const examples = state.showAllExamples ? data.examples : data.examples.slice(0, 3);
      for (const example of examples) {
        const card = el('div', 'cz-example');
        card.appendChild(el('p', 'cz-example-source', example.source));
        card.appendChild(el('p', 'cz-example-target', example.target));
        list.appendChild(card);
      }
      section.appendChild(list);

      if (data.examples.length > 3) {
        const more = el('button', 'cz-more');
        more.type = 'button';
        more.dataset.action = 'more-examples';
        more.appendChild(document.createTextNode(state.showAllExamples ? '收起例句' : '显示全部例句'));
        more.appendChild(svg(state.showAllExamples ? 'up' : 'down'));
        section.appendChild(more);
      }
      state.bodyEl.appendChild(section);
    }

    if (state.settings.showWeb && data.web && data.web.length) {
      rendered += 1;
      const section = makeSection('网络释义', data.web.length);
      const chips = el('div', 'cz-chips');
      for (const value of data.web) {
        chips.appendChild(el('span', 'cz-chip', value));
      }
      section.appendChild(chips);
      state.bodyEl.appendChild(section);
    }

    if (!rendered) {
      state.bodyEl.appendChild(el('div', 'cz-empty', '暂时没有找到释义，换一个词试试看。'));
    }
  }

  function renderFooter() {
    const entry = getActiveEntry();
    const data = getActiveData();
    const source = C.SOURCES[state.activeSource];

    state.footerDot.dataset.source = state.activeSource;
    if (entry && entry.status === 'loading') {
      state.footerText.textContent = '正在连接' + source.fullName + '…';
    } else if (entry && entry.status === 'error') {
      state.footerText.textContent = source.fullName + ' · 查询失败';
    } else if (data) {
      state.footerText.textContent = '释义来自' + data.provider;
    } else {
      state.footerText.textContent = source.fullName;
    }
    state.openBtn.title = '在' + source.fullName + '中打开“' + truncate(state.word, 18) + '”';
  }

  function buildPlainText(data) {
    if (!data) return '';
    const lines = [data.word];
    if (data.phonetics && data.phonetics.length) {
      lines.push(data.phonetics.map((item) => (item.label || '') + ' [' + item.value + ']').join('  '));
    }
    if (data.definitions && data.definitions.length) {
      lines.push('');
      for (const item of data.definitions) {
        lines.push((item.pos ? item.pos + ' ' : '') + item.text + (item.note && item.note !== item.text ? '  ' + item.note : ''));
      }
    }
    if (data.forms && data.forms.length) {
      lines.push('');
      lines.push('变形：' + data.forms.map((item) => item.label + ' ' + item.value).join('；'));
    }
    if (data.phrases && data.phrases.length) {
      lines.push('');
      lines.push('短语：');
      for (const item of data.phrases) lines.push('· ' + item.text + ' — ' + item.trans);
    }
    if (data.examples && data.examples.length) {
      lines.push('');
      lines.push('例句：');
      for (const item of data.examples.slice(0, 4)) {
        lines.push('· ' + item.source);
        lines.push('  ' + item.target);
      }
    }
    lines.push('');
    lines.push('来自' + data.provider + ' · ' + data.url);
    return lines.join('\n');
  }

  async function copyCurrent() {
    const data = getActiveData();
    if (!data) return;
    const text = buildPlainText(data);
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (err) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0;pointer-events:none;';
      (document.body || document.documentElement).appendChild(area);
      area.select();
      try { ok = document.execCommand('copy'); } catch (copyErr) { ok = false; }
      area.remove();
    }
    toast(ok ? '已复制释义' : '复制失败，请手动选择');
  }

  function playAudio(url) {
    if (!/^https:\/\//i.test(url)) return;
    try {
      if (state.audio) state.audio.pause();
      const audio = new Audio(url);
      audio.preload = 'auto';
      state.audio = audio;
      audio.play().catch(() => {});
    } catch (err) {
      /* 音频失败不影响释义 */
    }
  }

  function playFirstAudio(data) {
    const item = defaultPhonetic(data);
    if (item && item.audio) playAudio(item.audio);
  }

  function toast(text) {
    if (!state.toastEl) return;
    state.toastEl.textContent = text;
    state.toastEl.classList.add('is-visible');
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      state.toastEl.classList.remove('is-visible');
    }, 1500);
  }

  async function refreshSettings() {
    try {
      state.settings = await C.load();
    } catch (err) {
      return;
    }
    applyTheme();
    if (!state.settings.enabled) {
      hideBubble();
      closePanel(true);
      return;
    }
    if (state.open) render();
  }

  function setupThemeWatcher() {
    try {
      state.themeMedia = window.matchMedia('(prefers-color-scheme: dark)');
      const listener = () => {
        if (state.settings.theme === 'auto') applyTheme();
      };
      if (state.themeMedia.addEventListener) state.themeMedia.addEventListener('change', listener);
      else if (state.themeMedia.addListener) state.themeMedia.addListener(listener);
    } catch (err) {
      /* 忽略 */
    }
  }

  function bindRuntimeMessages() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!message || typeof message !== 'object') return false;

      if (message.type === 'LOOKUP_SELECTION') {
        const info = readSelectionInfo();
        const text = sanitize(message.text || (info && info.text));
        if (text) {
          const rect = info && info.text === text ? info.rect : null;
          openLookup(text, rect);
        }
        sendResponse({ ok: Boolean(text) });
        return false;
      }

      if (message.type === 'LOOKUP_CURRENT_SELECTION') {
        const info = readSelectionInfo();
        if (info) openLookup(info.text, info.rect);
        sendResponse({ ok: Boolean(info) });
        return false;
      }

      if (message.type === 'SETTINGS_UPDATED') {
        refreshSettings();
        sendResponse({ ok: true });
        return false;
      }

      return false;
    });
  }

  async function init() {
    try {
      state.settings = await C.load();
    } catch (err) {
      state.settings = C.normalize(C.DEFAULTS);
    }
    state.activeSource = state.settings.defaultSource;
    bindPageEvents();
    bindRuntimeMessages();
    setupThemeWatcher();
    C.onChange(refreshSettings);
  }

  init();
})();