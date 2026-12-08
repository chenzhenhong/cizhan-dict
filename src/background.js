/* 词盏 · 后台：跨域取词、缓存、右键菜单与快捷键 */
'use strict';

importScripts('shared/defaults.js', 'shared/youdao-parser.js');

const MENU_ID = 'cizhan-lookup-selection';
const CACHE_TTL = 10 * 60 * 1000;
const CACHE_LIMIT = 80;
const FETCH_TIMEOUT = 12000;

const cache = new Map();
let offscreenPromise = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeWord(value) {
  return String(value == null ? '' : value)
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, Cizhan.LIMITS.maxSelection);
}

function cacheGet(key) {
  const item = cache.get(key);
  if (!item) return null;
  if (Date.now() - item.time > CACHE_TTL) {
    cache.delete(key);
    return null;
  }
  return item.data;
}

function cacheSet(key, data) {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { time: Date.now(), data });
}

async function fetchText(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
  try {
    const response = await fetch(url, Object.assign({}, options, {
      signal: controller.signal,
      credentials: 'omit',
      cache: 'no-store'
    }));
    if (!response.ok) {
      throw new Error('词典服务返回 HTTP ' + response.status);
    }
    return await response.text();
  } catch (err) {
    if (err && err.name === 'AbortError') throw new Error('请求超时，请稍后重试');
    if (err && /Failed to fetch|NetworkError|Load failed/i.test(err.message || '')) {
      throw new Error('网络请求失败，请检查网络连接');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchYoudao(word) {
  const url = 'https://dict.youdao.com/jsonapi?q=' + encodeURIComponent(word);
  const body = await fetchText(url, {
    headers: {
      Accept: 'application/json, text/plain, */*',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
    }
  });

  let json;
  try {
    json = JSON.parse(body);
  } catch (err) {
    throw new Error('有道返回了无法解析的数据');
  }

  const data = CizhanYoudao.parse(json, word);
  if (!data) throw new Error('有道没有找到这个词语的释义');
  return data;
}

async function ensureOffscreen() {
  if (!offscreenPromise) {
    offscreenPromise = (async () => {
      try {
        if (chrome.offscreen.hasDocument && (await chrome.offscreen.hasDocument())) return;
      } catch (err) {
        /* 旧版 Chrome 没有 hasDocument，继续尝试 getContexts。 */
      }

      try {
        if (chrome.runtime.getContexts) {
          const contexts = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
          if (contexts && contexts.length) return;
        }
      } catch (err) {
        /* 忽略，下面直接创建。 */
      }

      try {
        await chrome.offscreen.createDocument({
          url: 'src/offscreen/offscreen.html',
          reasons: ['DOM_PARSER'],
          justification: '将必应词典页面解析为结构化释义'
        });
      } catch (err) {
        const message = err && err.message ? err.message : '';
        if (!/single|exist|already/i.test(message)) throw err;
      }
      await sleep(120);
    })().catch((err) => {
      offscreenPromise = null;
      throw err;
    });
  }
  return offscreenPromise;
}

async function parseBingHtml(html, word) {
  await ensureOffscreen();

  let lastError = new Error('解析必应页面失败');
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await chrome.runtime.sendMessage({
        target: 'offscreen',
        type: 'PARSE_BING',
        html,
        word
      });
      if (response && response.ok) {
        if (!response.data) throw new Error('必应没有找到这个词语的释义');
        return response.data;
      }
      lastError = new Error((response && response.error) || '解析必应页面失败');
    } catch (err) {
      lastError = err;
    }
    await sleep(90 + attempt * 90);
  }
  throw lastError;
}

async function fetchBing(word) {
  const url = 'https://www.bing.com/dict/search?q=' + encodeURIComponent(word) + '&FORM=BDVSP6&mkt=zh-CN';
  const html = await fetchText(url, {
    headers: {
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
    }
  });
  return parseBingHtml(html, word);
}

async function fetchDictionary(source, rawWord) {
  const word = normalizeWord(rawWord);
  if (!word) throw new Error('没有可查询的文字');
  if (source !== 'youdao' && source !== 'bing') throw new Error('未知的词典来源');

  const cacheKey = source + ':' + word.toLowerCase();
  const hit = cacheGet(cacheKey);
  if (hit) return hit;

  const data = source === 'youdao' ? await fetchYoudao(word) : await fetchBing(word);
  cacheSet(cacheKey, data);
  return data;
}

function safeTabUrl(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();
    if (host !== 'youdao.com' && !host.endsWith('.youdao.com') &&
        host !== 'bing.com' && !host.endsWith('.bing.com')) {
      return null;
    }
    return url.href;
  } catch (err) {
    return null;
  }
}

function openTab(raw) {
  const url = safeTabUrl(raw);
  if (!url) throw new Error('链接不可用');
  return chrome.tabs.create({ url });
}

function buildContextMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: '用词盏查询“%s”',
      contexts: ['selection']
    }, () => {
      if (chrome.runtime.lastError) {
        console.warn('[词盏] 创建右键菜单失败：', chrome.runtime.lastError.message);
      }
    });
  });
}

async function seedSettings() {
  try {
    const stored = await chrome.storage.sync.get(null);
    const missing = {};
    let changed = false;
    for (const [key, value] of Object.entries(Cizhan.DEFAULTS)) {
      if (!(key in stored)) {
        missing[key] = value;
        changed = true;
      }
    }
    if (changed) await chrome.storage.sync.set(missing);
  } catch (err) {
    console.warn('[词盏] 初始化设置失败：', err);
  }
}

chrome.runtime.onInstalled.addListener(async (details) => {
  await seedSettings();
  buildContextMenu();
  if (details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/options/options.html?welcome=1') });
  }
});

chrome.runtime.onStartup.addListener(() => {
  seedSettings();
  buildContextMenu();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab || tab.id == null) return;
  const text = normalizeWord(info.selectionText);
  if (!text) return;

  chrome.tabs.sendMessage(tab.id, {
    type: 'LOOKUP_SELECTION',
    text
  }, { frameId: info.frameId || 0 }).catch(() => {
    Cizhan.load().then((settings) => {
      chrome.tabs.create({ url: Cizhan.lookupUrl(settings.defaultSource, text) });
    }).catch(() => {});
  });
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'lookup-selection') return;
  chrome.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
    const tab = tabs && tabs[0];
    if (!tab || tab.id == null) return;
    chrome.tabs.sendMessage(tab.id, { type: 'LOOKUP_CURRENT_SELECTION' }).catch(() => {});
  }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== 'object' || message.target === 'offscreen') {
    return false;
  }

  if (message.type === 'FETCH_DICTIONARY') {
    fetchDictionary(message.source, message.word)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({
        ok: false,
        error: err && err.message ? err.message : '查询失败，请稍后重试'
      }));
    return true;
  }

  if (message.type === 'OPEN_TAB') {
    try {
      openTab(message.url);
      sendResponse({ ok: true });
    } catch (err) {
      sendResponse({ ok: false, error: err.message });
    }
    return false;
  }

  if (message.type === 'OPEN_OPTIONS') {
    chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === 'GET_SETTINGS') {
    Cizhan.load().then((settings) => sendResponse({ ok: true, settings }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  return false;
});