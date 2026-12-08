/* 词盏 · 工具栏快捷开关 */
(function () {
  'use strict';

  const C = globalThis.Cizhan;
  const statusEl = document.getElementById('status');
  const statusText = document.getElementById('statusText');
  const toastEl = document.getElementById('toast');
  let settings = C.normalize(C.DEFAULTS);
  let toastTimer = 0;

  function applyTheme() {
    document.documentElement.dataset.theme = C.resolveTheme(settings.theme);
  }

  function setChecked(name, value) {
    const input = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (input) input.checked = true;
  }

  function applyToForm() {
    document.getElementById('enabled').checked = settings.enabled;
    setChecked('triggerMode', settings.triggerMode);
    setChecked('defaultSource', settings.defaultSource);
    setChecked('defaultPronunciation', settings.defaultPronunciation);
    setChecked('theme', settings.theme);
    statusEl.classList.toggle('is-off', !settings.enabled);
    statusText.textContent = settings.enabled ? '划词已开启' : '划词已关闭';
    document.querySelector('.status-hint').textContent = settings.enabled ? '选中文字试试' : '打开开关开始使用';
    applyTheme();
  }

  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 1800);
  }

  async function save(patch) {
    try {
      settings = await C.save(patch);
      applyToForm();
    } catch (err) {
      toast('保存失败');
    }
  }

  function bind() {
    document.body.addEventListener('change', (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement)) return;
      if (input.type === 'checkbox') {
        save({ [input.id]: input.checked });
      } else if (input.name) {
        save({ [input.name]: input.value });
      }
    });

    document.getElementById('openOptions').addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
      window.close();
    });

    C.onChange(async () => {
      settings = await C.load();
      applyToForm();
    });

    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (settings.theme === 'auto') applyTheme();
      });
    } catch (err) {
      /* 忽略 */
    }
  }

  async function init() {
    settings = await C.load();
    applyToForm();
    bind();
  }

  init();
})();