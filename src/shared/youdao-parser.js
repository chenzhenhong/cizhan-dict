/* 有道词典 JSON 归一化。纯函数，可在 Service Worker 中运行。 */
(function (root) {
  'use strict';

  function arr(value) {
    if (Array.isArray(value)) return value;
    if (value === null || value === undefined) return [];
    return [value];
  }

  function textOf(node) {
    if (typeof node === 'string') return node;
    if (typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(textOf).join('');
    if (!node || typeof node !== 'object') return '';
    if (typeof node['#text'] === 'string') return node['#text'];
    if (node.l !== undefined) return textOf(node.l);
    if (node.i !== undefined) return textOf(node.i);
    return '';
  }

  const ENTITIES = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
    hellip: '…',
    mdash: '—',
    ndash: '–',
    ldquo: '“',
    rdquo: '”',
    lsquo: '‘',
    rsquo: '’'
  };

  function decodeEntities(value) {
    return String(value).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code) => {
      if (code[0] === '#') {
        const hex = code[1] === 'x' || code[1] === 'X';
        const number = parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10);
        if (Number.isFinite(number) && number > 0 && number <= 0x10ffff) {
          try { return String.fromCodePoint(number); } catch (err) { return match; }
        }
        return match;
      }
      return ENTITIES[code.toLowerCase()] || match;
    });
  }

  function clean(value) {
    if (value === null || value === undefined) return '';
    return decodeEntities(String(value).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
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

  function parsePos(raw) {
    const match = raw.match(/^((?:[a-z]{1,7}\.)(?:\s*[&/]\s*[a-z]{1,7}\.)*)\s+(.*)$/i);
    if (!match) return { pos: '', text: raw.trim() };
    return { pos: match[1].trim(), text: match[2].trim() };
  }

  function extractWord(json, input) {
    const candidates = [];
    for (const word of arr(json && json.ec && json.ec.word)) {
      candidates.push(textOf(word['return-phrase']));
    }
    for (const word of arr(json && json.simple && json.simple.word)) {
      candidates.push(textOf(word['return-phrase']));
    }
    const found = candidates.map(clean).find(Boolean);
    return found || clean(input);
  }

  function readPhonetics(json, word) {
    const out = [];
    const words = arr(json && json.simple && json.simple.word);
    for (const item of words) {
      if (!item || typeof item !== 'object') continue;
      const us = clean(item.usphone);
      const uk = clean(item.ukphone);
      const pinyin = clean(item.phone);
      if (us) {
        out.push({
          label: '美',
          value: us,
          audio: 'https://dict.youdao.com/dictvoice?audio=' + encodeURIComponent(word) + '&type=2'
        });
      }
      if (uk) {
        out.push({
          label: '英',
          value: uk,
          audio: 'https://dict.youdao.com/dictvoice?audio=' + encodeURIComponent(word) + '&type=1'
        });
      }
      if (pinyin) out.push({ label: '拼音', value: pinyin, audio: '' });
    }
    return uniqBy(out, (item) => item.label + '|' + item.value);
  }

  function readEnglishEntries(json) {
    const definitions = [];
    const forms = [];
    const tags = [];

    for (const word of arr(json && json.ec && json.ec.word)) {
      if (!word || typeof word !== 'object') continue;
      for (const group of arr(word.trs)) {
        for (const item of arr(group && group.tr)) {
          const raw = clean(textOf(item && item.l && item.l.i));
          if (!raw) continue;
          const parsed = parsePos(raw);
          definitions.push({ pos: parsed.pos, text: parsed.text, note: '' });
        }
      }
      for (const form of arr(word.wfs)) {
        const value = form && form.wf;
        if (!value) continue;
        const label = clean(value.name);
        const display = clean(value.value);
        if (label && display) forms.push({ label, value: display });
      }
    }

    for (const tag of arr(json && json.ec && json.ec.exam_type)) {
      const value = clean(tag);
      if (value) tags.push(value);
    }
    const level = clean(json && json.individual && json.individual.level);
    if (level) tags.push(level);

    return {
      definitions: uniqBy(definitions, (item) => item.pos + '|' + item.text).slice(0, 12),
      forms: uniqBy(forms, (item) => item.label + '|' + item.value).slice(0, 10),
      tags: Array.from(new Set(tags)).slice(0, 6)
    };
  }

  function readChineseEntries(json) {
    const definitions = [];
    const sources = [
      json && json.ce,
      json && json.ce_new,
      json && json.wuguanghua
    ];

    /* 同一本词典系列会给出重复的汉英结果，优先采用信息最完整的第一本。 */
    const dict = sources.find((item) => item && arr(item.word).length) || sources[2];

    for (const word of arr(dict && dict.word)) {
      if (!word || typeof word !== 'object') continue;
      for (const group of arr(word.trs)) {
        for (const item of arr(group && group.tr)) {
          const l = item && item.l;
          if (!l || typeof l !== 'object') continue;
          const terms = clean(textOf(l.i));
          const note = clean(l['#tran']);
          if (!terms && !note) continue;
          definitions.push({
            pos: '汉英',
            text: terms || note,
            note: terms && note ? note : ''
          });
        }
      }
    }
    for (const item of arr(dict && dict.dataList)) {
      for (const group of arr(item && item.trs)) {
        for (const tr of arr(group && group.tr)) {
          const terms = clean(tr && tr.en);
          if (terms) definitions.push({ pos: '汉英', text: terms, note: '' });
        }
      }
    }

    return {
      definitions: uniqBy(definitions, (item) => item.text + '|' + item.note).slice(0, 12)
    };
  }

  function readPhrases(json) {
    const phrases = [];
    for (const entry of arr(json && json.phrs && json.phrs.phrs)) {
      const phrase = entry && entry.phr;
      if (!phrase) continue;
      const text = clean(textOf(phrase.headword && phrase.headword.l && phrase.headword.l.i));
      const trans = clean(textOf(phrase.trs && phrase.trs[0] && phrase.trs[0].tr && phrase.trs[0].tr.l && phrase.trs[0].tr.l.i));
      if (text && trans) phrases.push({ text, trans });
    }
    return uniqBy(phrases, (item) => item.text).slice(0, 6);
  }

  function readExamples(json) {
    const examples = [];
    for (const pair of arr(json && json.blng_sents_part && json.blng_sents_part['sentence-pair'])) {
      const source = clean(pair && pair.sentence);
      const target = clean(pair && pair['sentence-translation']);
      if (source && target && source !== target) examples.push({ source, target });
    }
    return uniqBy(examples, (item) => item.source).slice(0, 6);
  }

  function readWeb(json, word) {
    const groups = arr(json && json.web_trans && json.web_trans['web-translation']);
    const normalized = clean(word).toLowerCase();
    const exact = groups.filter((group) => clean(group && group.key).toLowerCase() === normalized);
    const chosen = exact.length ? exact : groups.slice(0, 1);
    const values = [];
    for (const group of chosen) {
      for (const item of arr(group && group.trans)) {
        const value = clean(item && item.value);
        if (value) values.push(value);
      }
    }
    return uniqBy(values, (value) => value).slice(0, 8);
  }

  function parse(json, input) {
    if (!json || typeof json !== 'object') {
      throw new Error('有道返回了无法识别的数据');
    }

    const word = extractWord(json, input);
    const isChinese = /[\u3400-\u9fff]/.test(word);
    const english = readEnglishEntries(json);
    const chinese = isChinese ? readChineseEntries(json) : { definitions: [] };
    const definitions = (chinese.definitions.length ? chinese.definitions : english.definitions);
    const tags = english.tags;

    const data = {
      source: 'youdao',
      provider: '有道词典',
      word,
      lang: isChinese ? 'zh' : 'en',
      phonetics: readPhonetics(json, word),
      definitions,
      forms: english.forms,
      tags,
      phrases: readPhrases(json),
      examples: readExamples(json),
      web: readWeb(json, word),
      url: 'https://www.youdao.com/result?word=' + encodeURIComponent(word) + '&lang=en'
    };

    const hasContent =
      data.definitions.length > 0 ||
      data.web.length > 0 ||
      data.phrases.length > 0 ||
      data.examples.length > 0 ||
      data.phonetics.length > 0;

    return hasContent ? data : null;
  }

  root.CizhanYoudao = { parse };
})(globalThis);