/* 必应词典 HTML 归一化。在 offscreen 文档中借助 DOMParser 运行。 */
(function (root) {
  'use strict';

  function clean(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(/\s+/g, ' ').trim();
  }

  function text(el) {
    return el ? clean(el.textContent) : '';
  }

  function uniqBy(list, keyFn) {
    const seen = new Set();
    const out = [];
    for (const item of list) {
      const key = keyFn(item);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out;
  }

  function readPhonetics(doc) {
    const out = [];
    const area = doc.querySelector('.hd_p1_1');
    if (!area) return out;

    for (const node of area.children) {
      if (!node.classList || (!node.classList.contains('hd_prUS') && !node.classList.contains('hd_pr'))) {
        continue;
      }
      const label = node.classList.contains('hd_prUS') ? '美' : '英';
      const raw = text(node);
      const bracket = raw.match(/\[(.+?)\]/);
      const value = bracket ? bracket[1].trim() : raw.replace(/^(美|英国|英)\s*/, '').trim();
      if (!value) continue;

      const audioLink = node.nextElementSibling && node.nextElementSibling.querySelector
        ? node.nextElementSibling.querySelector('a[data-mp3link]')
        : null;
      const audioPath = audioLink && audioLink.getAttribute('data-mp3link');
      let audio = '';
      if (audioPath) {
        try { audio = new URL(audioPath, 'https://www.bing.com').href; } catch (err) { audio = ''; }
      }
      out.push({ label, value, audio });
    }

    return uniqBy(out, (item) => item.label + '|' + item.value);
  }

  function readEnglishDefinitions(doc) {
    const results = [];
    const segments = doc.querySelectorAll('#newLeId .each_seg');

    for (const segment of segments) {
      const pos = text(segment.querySelector('.li_pos > .pos_lin > .pos, .pos_lin > .pos'));
      for (const block of segment.querySelectorAll('.de_seg .def_pa')) {
        const bil = block.querySelector('.bil');
        const val = block.querySelector('.val');
        const primary = bil ? text(bil) : text(block);
        const note = val ? text(val) : '';
        if (primary) results.push({ pos, text: primary, note });
      }
    }

    return results;
  }

  function readChineseDefinitions(doc) {
    const results = [];
    for (const row of doc.querySelectorAll('#crossid .def_row')) {
      const pos = text(row.querySelector('.pos'));
      for (const block of row.querySelectorAll('.de_li1 .df_cr_w')) {
        const value = text(block);
        if (value) results.push({ pos, text: value, note: '' });
      }
    }
    return results;
  }

  function readWeb(doc, word) {
    const values = [];
    const normalized = clean(word).toLowerCase();
    for (const row of doc.querySelectorAll('#webid .def_row')) {
      const term = text(row.querySelector('.p1-1'));
      if (!term || term.length > 90) continue;
      if (term.toLowerCase() === normalized) continue;
      values.push(term);
    }
    return uniqBy(values, (value) => value).slice(0, 8);
  }

  function cleanSentence(node) {
    return clean(text(node))
      .replace(/(\w)\s*"\s*(\w)/g, "$1'$2")
      .replace(/\s+([,.!?;:])/g, '$1');
  }

  function readExamples(doc) {
    const examples = [];
    for (const item of doc.querySelectorAll('.se_li')) {
      const source = cleanSentence(item.querySelector('.sen_en'));
      const target = cleanSentence(item.querySelector('.sen_cn'));
      if (source && target && source !== target) examples.push({ source, target });
    }
    return uniqBy(examples, (item) => item.source).slice(0, 6);
  }

  function parse(html, input) {
    if (typeof html !== 'string' || !html.trim()) {
      throw new Error('必应返回了空页面');
    }

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const header = doc.querySelector('#headword h1');
    const word = text(header) || clean(input);
    if (!word) return null;

    const phonetics = readPhonetics(doc);
    const englishDefinitions = readEnglishDefinitions(doc);
    const definitions = uniqBy(
      englishDefinitions.length ? englishDefinitions : readChineseDefinitions(doc),
      (item) => item.pos + '|' + item.text + '|' + item.note
    ).slice(0, 12);

    if (!definitions.length) {
      for (const node of doc.querySelectorAll('.def')) {
        const value = text(node);
        if (value) definitions.push({ pos: '', text: value, note: '' });
      }
    }

    const data = {
      source: 'bing',
      provider: '必应词典',
      word,
      lang: /[\u3400-\u9fff]/.test(word) ? 'zh' : 'en',
      phonetics,
      definitions: uniqBy(definitions, (item) => item.pos + '|' + item.text).slice(0, 12),
      forms: [],
      tags: [],
      phrases: [],
      examples: readExamples(doc),
      web: readWeb(doc, word),
      url: 'https://www.bing.com/dict/search?q=' + encodeURIComponent(word) + '&FORM=BDVSP6&mkt=zh-CN'
    };

    const hasContent =
      data.definitions.length > 0 ||
      data.web.length > 0 ||
      data.examples.length > 0 ||
      data.phonetics.length > 0;

    return hasContent ? data : null;
  }

  root.CizhanBing = { parse };
})(globalThis);