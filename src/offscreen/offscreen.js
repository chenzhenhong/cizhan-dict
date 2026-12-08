/* 隐藏文档：只负责把必应 HTML 解析成结构化数据。 */
'use strict';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.target !== 'offscreen') return false;

  if (message.type === 'PARSE_BING') {
    try {
      const data = CizhanBing.parse(message.html, message.word);
      sendResponse({ ok: true, data });
    } catch (err) {
      sendResponse({ ok: false, error: err && err.message ? err.message : '解析必应页面失败' });
    }
    return false;
  }

  if (message.type === 'PING_OFFSCREEN') {
    sendResponse({ ok: true });
  }
  return false;
});