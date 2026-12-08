/* 词盏 · 共享配置与工具（普通脚本，无构建步骤） */
(function (root) {
  'use strict';

  const DEFAULTS = Object.freeze({
    enabled: true,
    triggerMode: 'icon',        // icon | instant
    defaultSource: 'youdao',    // youdao | bing
    theme: 'auto',              // auto | light | dark
    showExamples: true,
    showWeb: true,
    autoSpeak: false,
    defaultPronunciation: 'us', // us | uk
    maxSelectionLength: 80
  });

  const PRONUNCIATION = Object.freeze({
    us: { value: 'us', label: '美' },
    uk: { value: 'uk', label: '英' }
  });

  const SOURCES = Object.freeze({
    youdao: {
      id: 'youdao',
      label: '有道',
      fullName: '有道词典',
      mark: '有',
      homepage: 'https://www.youdao.com/'
    },
    bing: {
      id: 'bing',
      label: '必应',
      fullName: '必应词典',
      mark: 'B',
      homepage: 'https://www.bing.com/dict/'
    }
  });

  const LIMITS = Object.freeze({
    minSelection: 20,
    maxSelection: 200
  });

  function bool(value, fallback) {
    return typeof value === 'boolean' ? value : fallback;
  }

  function oneOf(value, choices, fallback) {
    return choices.includes(value) ? value : fallback;
  }

  function clampInt(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function normalize(raw) {
    const input = raw && typeof raw === 'object' ? raw : {};
    return {
      enabled: bool(input.enabled, DEFAULTS.enabled),
      triggerMode: oneOf(input.triggerMode, ['icon', 'instant'], DEFAULTS.triggerMode),
      defaultSource: oneOf(input.defaultSource, ['youdao', 'bing'], DEFAULTS.defaultSource),
      theme: oneOf(input.theme, ['auto', 'light', 'dark'], DEFAULTS.theme),
      showExamples: bool(input.showExamples, DEFAULTS.showExamples),
      showWeb: bool(input.showWeb, DEFAULTS.showWeb),
      autoSpeak: bool(input.autoSpeak, DEFAULTS.autoSpeak),
      defaultPronunciation: oneOf(
        input.defaultPronunciation,
        [PRONUNCIATION.us.value, PRONUNCIATION.uk.value],
        DEFAULTS.defaultPronunciation
      ),
      maxSelectionLength: clampInt(
        input.maxSelectionLength,
        LIMITS.minSelection,
        LIMITS.maxSelection,
        DEFAULTS.maxSelectionLength
      )
    };
  }

  async function load() {
    try {
      const stored = await chrome.storage.sync.get(DEFAULTS);
      return normalize(stored);
    } catch (err) {
      return normalize(DEFAULTS);
    }
  }

  async function save(patch) {
    const current = await load();
    const next = normalize(Object.assign({}, current, patch));
    await chrome.storage.sync.set(next);
    return next;
  }

  function onChange(callback) {
    const listener = (changes, area) => {
      if (area !== 'sync') return;
      const meaningful = Object.keys(DEFAULTS).some((key) => key in changes);
      if (meaningful) callback();
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }

  function lookupUrl(source, word) {
    const q = encodeURIComponent(word);
    if (source === 'bing') {
      return 'https://www.bing.com/dict/search?q=' + q + '&FORM=BDVSP6&mkt=zh-CN';
    }
    return 'https://www.youdao.com/result?word=' + q + '&lang=en';
  }

  function resolveTheme(theme) {
    if (theme === 'dark') return 'dark';
    if (theme === 'light') return 'light';
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (err) {
      return 'light';
    }
  }

  root.Cizhan = {
    DEFAULTS,
    SOURCES,
    PRONUNCIATION,
    LIMITS,
    normalize,
    load,
    save,
    onChange,
    lookupUrl,
    resolveTheme
  };
})(globalThis);