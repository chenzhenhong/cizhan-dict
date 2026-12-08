/* 词盏 · 设置页逻辑（自动保存） */
(function () {
  'use strict';

  const C = globalThis.Cizhan;
  const statusEl = document.getElementById('saveStatus');
  const toastEl = document.getElementById('toast');
  const rangeEl = document.getElementById('maxSelectionLength');
  const outputEl = document.getElementById('maxSelectionOutput');

  let settings = C.normalize(C.DEFAULTS);
  let statusTimer = 0;
  let toastTimer = 0;
  let rangeTimer = 0;

  function applyTheme() {
    document.documentElement.dataset.theme = C.resolveTheme(settings.theme);
  }

  function setChecked(name, value) {
    const input = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (input) input.checked = true;
  }

  function updateRangeFill() {
    const min = Number(rangeEl.min) || 20;
    const max = Number(rangeEl.max) || 200;
    const value = Number(rangeEl.value) || 80;
    const fill = ((value - min) / (max - min)) * 100;
    rangeEl.style.setProperty('--fill', fill + '%');
    outputEl.textContent = String(value);
  }

  function applyToForm() {
    document.getElementById('enabled').checked = settings.enabled;
    document.getElementById('showExamples').checked = settings.showExamples;
    document.getElementById('showWeb').checked = settings.showWeb;
    document.getElementById('autoSpeak').checked = settings.autoSpeak;
    setChecked('triggerMode', settings.triggerMode);
    setChecked('defaultSource', settings.defaultSource);
    setChecked('defaultPronunciation', settings.defaultPronunciation);
    setChecked('theme', settings.theme);
    rangeEl.value = String(settings.maxSelectionLength);
    updateRangeFill();
    applyTheme();
  }

  function showSaved() {
    statusEl.classList.add('is-visible');
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => statusEl.classList.remove('is-visible'), 1400);
  }

  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2200);
  }

  async function save(patch) {
    try {
      settings = await C.save(patch);
      applyTheme();
      showSaved();
    } catch (err) {
      toast('保存失败，请稍后重试');
    }
  }

  function currentFormPatch() {
    const trigger = document.querySelector('input[name="triggerMode"]:checked');
    const source = document.querySelector('input[name="defaultSource"]:checked');
    const pronunciation = document.querySelector('input[name="defaultPronunciation"]:checked');
    const theme = document.querySelector('input[name="theme"]:checked');
    return {
      enabled: document.getElementById('enabled').checked,
      showExamples: document.getElementById('showExamples').checked,
      showWeb: document.getElementById('showWeb').checked,
      autoSpeak: document.getElementById('autoSpeak').checked,
      triggerMode: trigger ? trigger.value : settings.triggerMode,
      defaultSource: source ? source.value : settings.defaultSource,
      defaultPronunciation: pronunciation ? pronunciation.value : settings.defaultPronunciation,
      theme: theme ? theme.value : settings.theme,
      maxSelectionLength: Number(rangeEl.value) || settings.maxSelectionLength
    };
  }

  function bind() {
    const form = document.querySelector('.settings-grid');
    form.addEventListener('change', (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement)) return;

      if (input.type === 'range') {
        updateRangeFill();
        window.clearTimeout(rangeTimer);
        rangeTimer = window.setTimeout(() => save(currentFormPatch()), 260);
        return;
      }

      save({ [input.name || input.id]: input.type === 'checkbox' ? input.checked : input.value });
    });

    rangeEl.addEventListener('input', () => {
      updateRangeFill();
    });

    document.getElementById('openShortcuts').addEventListener('click', async () => {
      try {
        await chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
      } catch (err) {
        const url = 'chrome://extensions/shortcuts';
        try {
          await navigator.clipboard.writeText(url);
          toast('已复制快捷键页地址，请粘贴到地址栏打开');
        } catch (copyErr) {
          toast('请在地址栏打开：' + url);
        }
      }
    });

    C.onChange(async () => {
      settings = await C.load();
      applyToForm();
    });
  }

  async function init() {
    settings = await C.load();
    applyToForm();
    bind();

    if (new URLSearchParams(location.search).get('welcome') === '1') {
      const welcome = document.getElementById('welcome');
      welcome.hidden = false;
    }
  }

  init();
})();