/* 词盏 · 面板样式（注入 Shadow DOM，不与宿主页面冲突） */
(function (root) {
  'use strict';

  const css = String.raw`
:host {
  all: initial;
}

.cz-app {
  --cz-bg: #fffdf9;
  --cz-bg-soft: #f5f2e9;
  --cz-surface: #ffffff;
  --cz-surface-2: #faf8f1;
  --cz-text: #17221e;
  --cz-text-2: #46544e;
  --cz-muted: #7c8982;
  --cz-faint: #9aa59f;
  --cz-line: rgba(30, 53, 43, 0.10);
  --cz-line-strong: rgba(30, 53, 43, 0.16);
  --cz-accent: #1f7a59;
  --cz-accent-strong: #145c43;
  --cz-accent-soft: #e7f3ed;
  --cz-accent-wash: #f2faf6;
  --cz-youdao: #d94b3f;
  --cz-youdao-soft: #fdecea;
  --cz-bing: #146fb7;
  --cz-bing-soft: #eaf4fc;
  --cz-danger: #bf3f36;
  --cz-shadow: 0 24px 80px -28px rgba(15, 45, 35, 0.48), 0 12px 32px -18px rgba(15, 45, 35, 0.28), 0 2px 8px rgba(15, 45, 35, 0.06);
  --cz-radius: 18px;
  --cz-font: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif;
  --cz-serif: "Iowan Old Style", "Palatino Linotype", "Source Serif 4", Georgia, "Times New Roman", serif;
  --cz-mono: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
  color-scheme: light;
  font-family: var(--cz-font);
  font-size: 14px;
  line-height: 1.6;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  color: var(--cz-text);
}

.cz-app[data-theme="dark"] {
  --cz-bg: #14201b;
  --cz-bg-soft: #1a2923;
  --cz-surface: #1d2d26;
  --cz-surface-2: #17251f;
  --cz-text: #eef5f1;
  --cz-text-2: #c4d0ca;
  --cz-muted: #91a29a;
  --cz-faint: #71847b;
  --cz-line: rgba(220, 240, 230, 0.10);
  --cz-line-strong: rgba(220, 240, 230, 0.17);
  --cz-accent: #6bcb9f;
  --cz-accent-strong: #94e0bb;
  --cz-accent-soft: rgba(93, 191, 148, 0.15);
  --cz-accent-wash: #192b23;
  --cz-youdao: #ff958b;
  --cz-youdao-soft: rgba(217, 75, 63, 0.18);
  --cz-bing: #77bff3;
  --cz-bing-soft: rgba(20, 111, 183, 0.20);
  --cz-danger: #ff8d82;
  --cz-shadow: 0 30px 90px -30px rgba(0, 0, 0, 0.75), 0 14px 38px -20px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.30);
  color-scheme: dark;
}

.cz-app *,
.cz-app *::before,
.cz-app *::after {
  box-sizing: border-box;
}

.cz-app button {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.cz-app :focus-visible {
  outline: 2px solid var(--cz-accent);
  outline-offset: 2px;
}

.cz-app ::selection {
  background: var(--cz-accent-soft);
}

/* 划词气泡 */
.cz-bubble[hidden] {
  display: none !important;
}

.cz-bubble {
  position: fixed;
  z-index: 1;
  width: 32px;
  height: 32px;
  display: grid;
  pointer-events: auto;
  place-items: center;
  border: 1px solid rgba(31, 122, 89, 0.22);
  border-radius: 11px;
  background:
    radial-gradient(120% 120% at 20% 10%, #ffffff 0%, #edf8f2 45%, #dcefe5 100%);
  box-shadow: 0 6px 18px -4px rgba(17, 67, 48, 0.30), 0 1px 2px rgba(17, 67, 48, 0.14);
  transform-origin: 50% 100%;
  animation: cz-pop 150ms cubic-bezier(0.2, 1.2, 0.4, 1) backwards;
  transition: transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease;
}

.cz-bubble:hover {
  transform: translateY(-1px) scale(1.04);
  border-color: rgba(31, 122, 89, 0.38);
  box-shadow: 0 9px 24px -5px rgba(17, 67, 48, 0.38), 0 1px 2px rgba(17, 67, 48, 0.16);
}

.cz-bubble:active {
  transform: scale(0.96);
}

.cz-bubble-mark {
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  background: linear-gradient(145deg, #2a8d68, #166848);
  color: #ffffff;
  font-family: "Source Han Sans SC", "Noto Sans SC", var(--cz-font);
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.5px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28);
}

.cz-app[data-theme="dark"] .cz-bubble {
  border-color: rgba(107, 203, 159, 0.30);
  background: radial-gradient(120% 120% at 20% 10%, #29463a 0%, #1c3329 55%, #14251d 100%);
  box-shadow: 0 8px 22px -4px rgba(0, 0, 0, 0.65), 0 1px 2px rgba(0, 0, 0, 0.4);
}

.cz-app[data-theme="dark"] .cz-bubble-mark {
  background: linear-gradient(145deg, #7bd4aa, #2b8d67);
  color: #0e2119;
}

/* 主面板 */
.cz-panel {
  position: fixed;
  pointer-events: auto;
  z-index: 2;
  width: 404px;
  max-width: calc(100vw - 16px);
  max-height: min(610px, calc(100vh - 24px));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--cz-line-strong);
  border-radius: var(--cz-radius);
  background:
    radial-gradient(120% 76% at 102% -6%, var(--cz-accent-soft) 0%, transparent 53%),
    var(--cz-bg);
  box-shadow: var(--cz-shadow);
  transform-origin: 20px 0;
  animation: cz-panel-in 180ms cubic-bezier(0.16, 0.9, 0.3, 1) backwards;
}

.cz-panel[hidden] {
  display: none !important;
}

.cz-panel.is-leaving {
  animation: cz-panel-out 120ms ease forwards;
}

.cz-panel::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55);
}

.cz-app[data-theme="dark"] .cz-panel::after {
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.cz-progress {
  position: absolute;
  z-index: 5;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  overflow: hidden;
  opacity: 0;
  background: var(--cz-accent-soft);
  transition: opacity 160ms ease;
}

.cz-panel.is-loading .cz-progress {
  opacity: 1;
}

.cz-progress::after {
  content: "";
  position: absolute;
  inset: 0;
  width: 45%;
  background: linear-gradient(90deg, transparent, var(--cz-accent), transparent);
  animation: cz-progress 1.1s ease-in-out infinite;
}

/* 顶部：品牌、词典切换、操作 */
.cz-header {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 11px 11px 8px;
}

.cz-brand {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-left: 2px;
  flex: none;
  user-select: none;
}

.cz-logo {
  width: 23px;
  height: 23px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  background: linear-gradient(145deg, #2b8e69, #176949);
  color: #ffffff;
  font-family: "Source Han Sans SC", "Noto Sans SC", var(--cz-font);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: -0.5px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 2px 6px rgba(20, 92, 67, 0.25);
}

.cz-brand-text {
  color: var(--cz-accent-strong);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.cz-tabs {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--cz-line);
  border-radius: 10px;
  background: var(--cz-bg-soft);
  background: color-mix(in srgb, var(--cz-bg-soft) 82%, transparent);
}

.cz-tab {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
  height: 28px;
  padding: 0 7px;
  border-radius: 7px;
  color: var(--cz-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  transition: background 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.cz-tab:hover {
  color: var(--cz-text-2);
}

.cz-tab.is-active {
  background: var(--cz-surface);
  color: var(--cz-text);
  box-shadow: 0 1px 2px rgba(20, 45, 35, 0.08), 0 1px 5px -2px rgba(20, 45, 35, 0.14);
}

.cz-app[data-theme="dark"] .cz-tab.is-active {
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
}

.cz-tab-mark {
  width: 17px;
  height: 17px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 5px;
  font-family: "Source Han Sans SC", "Noto Sans SC", var(--cz-font);
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
}

.cz-tab[data-source="youdao"] .cz-tab-mark {
  background: var(--cz-youdao-soft);
  color: var(--cz-youdao);
}

.cz-tab[data-source="bing"] .cz-tab-mark {
  background: var(--cz-bing-soft);
  color: var(--cz-bing);
  font-family: var(--cz-serif);
  font-size: 11px;
}

.cz-tab.is-loading .cz-tab-mark {
  animation: cz-blink 0.9s ease-in-out infinite;
}

.cz-tab.is-error::after {
  content: "";
  position: absolute;
  top: 5px;
  right: 5px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--cz-danger);
}

.cz-actions {
  display: flex;
  align-items: center;
  gap: 1px;
  flex: none;
}

.cz-icon-btn {
  width: 27px;
  height: 27px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  color: var(--cz-muted);
  transition: background 130ms ease, color 130ms ease;
}

.cz-icon-btn[hidden] {
  display: none !important;
}

.cz-icon-btn:hover {
  background: var(--cz-bg-soft);
  color: var(--cz-text-2);
}

.cz-icon-btn.is-pinned {
  background: var(--cz-accent-soft);
  color: var(--cz-accent-strong);
}

.cz-icon-btn svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* 词头 */
.cz-hero {
  position: relative;
  z-index: 1;
  padding: 4px 18px 13px;
}

.cz-word-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.cz-word {
  min-width: 0;
  margin: 0;
  color: var(--cz-text);
  font-family: var(--cz-serif);
  font-size: 30px;
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}

.cz-word.is-long {
  font-size: 24px;
  line-height: 1.28;
}

.cz-word-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-left: auto;
  padding-top: 5px;
  flex: none;
}

.cz-word-actions .cz-icon-btn {
  width: 26px;
  height: 26px;
}

.cz-word-actions svg {
  width: 14px;
  height: 14px;
}

.cz-meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px 12px;
  min-height: 24px;
  margin-top: 6px;
}

.cz-phonetics {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.cz-phonetic {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 23px;
  padding: 0 7px;
  border: 1px solid var(--cz-line);
  border-radius: 7px;
  background: var(--cz-surface-2);
  background: color-mix(in srgb, var(--cz-surface) 66%, transparent);
  color: var(--cz-text-2);
  font-family: var(--cz-mono);
  font-size: 11px;
  line-height: 1;
}

.cz-phonetic-label {
  color: var(--cz-muted);
  font-family: var(--cz-font);
  font-size: 10px;
  font-weight: 600;
}

.cz-phonetic.is-default {
  border-color: var(--cz-accent);
  background: var(--cz-accent-soft);
  color: var(--cz-text);
}

.cz-phonetic.is-default .cz-phonetic-label {
  color: var(--cz-accent-strong);
}

.cz-speak {
  width: 17px;
  height: 17px;
  margin: -2px -3px -2px 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: var(--cz-accent);
  transition: background 130ms ease, transform 130ms ease;
}

.cz-speak:hover {
  background: var(--cz-accent-soft);
  transform: scale(1.06);
}

.cz-speak svg {
  width: 11px;
  height: 11px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.cz-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.cz-tag {
  display: inline-flex;
  align-items: center;
  height: 19px;
  padding: 0 6px;
  border-radius: 5px;
  background: var(--cz-accent-soft);
  color: var(--cz-accent-strong);
  font-size: 9.5px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.02em;
}

/* 内容区 */
.cz-body {
  position: relative;
  z-index: 1;
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 18px 15px;
  scrollbar-width: thin;
  scrollbar-color: var(--cz-line-strong) transparent;
}

.cz-body::-webkit-scrollbar {
  width: 8px;
}

.cz-body::-webkit-scrollbar-track {
  background: transparent;
}

.cz-body::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 8px;
  background-clip: padding-box;
  background-color: var(--cz-line-strong);
}

.cz-section {
  padding-top: 13px;
}

.cz-section + .cz-section {
  margin-top: 13px;
  border-top: 1px solid var(--cz-line);
}

.cz-section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 8px;
  color: var(--cz-muted);
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.13em;
  text-transform: uppercase;
}

.cz-section-title::after {
  content: "";
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, var(--cz-line), transparent);
}

.cz-section-count {
  color: var(--cz-faint);
  font-family: var(--cz-mono);
  font-size: 9px;
  font-weight: 500;
  letter-spacing: 0;
}

/* 释义 */
.cz-senses {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.cz-sense {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px;
  align-items: start;
}

.cz-sense.is-nopos {
  grid-template-columns: 1fr;
}

.cz-pos {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 27px;
  height: 19px;
  margin-top: 2px;
  padding: 0 5px;
  border-radius: 5px;
  background: var(--cz-accent-soft);
  color: var(--cz-accent-strong);
  font-family: var(--cz-serif);
  font-size: 10px;
  font-style: italic;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.cz-pos.is-empty {
  display: none;
}

.cz-sense-main {
  min-width: 0;
}

.cz-sense-text {
  margin: 0;
  color: var(--cz-text);
  font-size: 13.5px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.cz-sense-note {
  margin: 2px 0 0;
  color: var(--cz-muted);
  font-size: 11px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

/* 变形 */
.cz-forms {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.cz-form {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  padding: 3px 7px;
  border: 1px solid var(--cz-line);
  border-radius: 6px;
  background: var(--cz-surface-2);
  color: var(--cz-text-2);
  font-family: var(--cz-serif);
  font-size: 11.5px;
  line-height: 1.35;
}

.cz-form-label {
  color: var(--cz-faint);
  font-family: var(--cz-font);
  font-size: 9px;
}

/* 短语 */
.cz-phrases {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cz-phrase {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  align-items: baseline;
  padding: 5px 7px;
  margin: 0 -7px;
  border-radius: 7px;
}

.cz-phrase:hover {
  background: var(--cz-accent-wash);
}

.cz-phrase-en {
  color: var(--cz-text);
  font-family: var(--cz-serif);
  font-size: 12.5px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.cz-phrase-zh {
  color: var(--cz-muted);
  font-size: 11px;
  line-height: 1.45;
  text-align: right;
}

/* 例句 */
.cz-examples {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cz-example {
  position: relative;
  margin: 0;
  padding: 3px 0 3px 11px;
  border-left: 2px solid var(--cz-line-strong);
}

.cz-example:hover {
  border-left-color: var(--cz-accent);
}

.cz-example-source {
  margin: 0;
  color: var(--cz-text-2);
  font-family: var(--cz-serif);
  font-size: 12.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.cz-example-target {
  margin: 2px 0 0;
  color: var(--cz-muted);
  font-size: 11.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.cz-more {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 7px;
  color: var(--cz-accent-strong);
  font-size: 10.5px;
  font-weight: 600;
}

.cz-more:hover {
  color: var(--cz-accent);
}

.cz-more svg {
  width: 11px;
  height: 11px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

/* 网络释义 */
.cz-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.cz-chip {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding: 3px 7px;
  border: 1px solid var(--cz-line);
  border-radius: 6px;
  background: var(--cz-surface-2);
  color: var(--cz-text-2);
  font-size: 11px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

/* 空态、错误、加载 */
.cz-empty {
  padding: 31px 12px 34px;
  text-align: center;
  color: var(--cz-muted);
  font-size: 12px;
}

.cz-error {
  padding: 28px 12px 26px;
  text-align: center;
}

.cz-error-icon {
  width: 36px;
  height: 36px;
  margin: 0 auto 10px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  background: var(--cz-accent-soft);
  color: var(--cz-accent-strong);
  font-family: var(--cz-serif);
  font-size: 18px;
  font-weight: 700;
}

.cz-error-title {
  margin: 0;
  color: var(--cz-text);
  font-size: 13px;
  font-weight: 650;
}

.cz-error-text {
  max-width: 270px;
  margin: 4px auto 0;
  color: var(--cz-muted);
  font-size: 11.5px;
  line-height: 1.6;
}

.cz-error-actions {
  display: flex;
  justify-content: center;
  gap: 7px;
  margin-top: 13px;
}

.cz-button {
  height: 29px;
  padding: 0 11px;
  border: 1px solid var(--cz-line-strong);
  border-radius: 7px;
  background: var(--cz-surface);
  color: var(--cz-text-2);
  font-size: 11px;
  font-weight: 600;
  transition: border-color 130ms ease, color 130ms ease, background 130ms ease;
}

.cz-button:hover {
  border-color: var(--cz-accent);
  color: var(--cz-accent-strong);
}

.cz-button.is-primary {
  border-color: var(--cz-accent);
  background: var(--cz-accent);
  color: #ffffff;
}

.cz-app[data-theme="dark"] .cz-button.is-primary {
  color: #10241b;
}

.cz-button.is-primary:hover {
  background: var(--cz-accent-strong);
  color: #ffffff;
}

.cz-skeleton {
  padding-top: 15px;
}

.sk {
  height: 11px;
  margin-bottom: 10px;
  border-radius: 5px;
  background: linear-gradient(90deg, var(--cz-bg-soft) 20%, var(--cz-surface) 38%, var(--cz-bg-soft) 56%);
  background-size: 210% 100%;
  animation: cz-shimmer 1.25s linear infinite;
}

.sk-word {
  width: 43%;
  height: 22px;
  margin-bottom: 13px;
}

.sk-line {
  width: 94%;
}

.sk-line.short {
  width: 66%;
}

.sk-line.tiny {
  width: 35%;
}

.sk-gap {
  height: 8px;
}

.sk-block {
  height: 48px;
  margin: 12px 0;
  border-radius: 8px;
}

/* 底部 */
.cz-footer {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 7px 13px 8px 18px;
  border-top: 1px solid var(--cz-line);
  background: var(--cz-bg);
  background: color-mix(in srgb, var(--cz-bg) 86%, transparent);
  color: var(--cz-faint);
  font-size: 10px;
}

.cz-source {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cz-source-dot {
  width: 5px;
  height: 5px;
  flex: none;
  border-radius: 50%;
  background: var(--cz-youdao);
}

.cz-source-dot[data-source="bing"] {
  background: var(--cz-bing);
}

.cz-open {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: auto;
  padding: 3px 5px;
  border-radius: 5px;
  color: var(--cz-muted);
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
  transition: color 130ms ease, background 130ms ease;
}

.cz-open:hover {
  background: var(--cz-accent-soft);
  color: var(--cz-accent-strong);
}

.cz-open svg {
  width: 10px;
  height: 10px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* 复制提示 */
.cz-toast {
  position: absolute;
  z-index: 8;
  left: 50%;
  bottom: 45px;
  padding: 6px 10px;
  border-radius: 7px;
  background: var(--cz-text);
  color: var(--cz-bg);
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1;
  box-shadow: 0 5px 16px -4px rgba(0, 0, 0, 0.30);
  transform: translate(-50%, 6px);
  opacity: 0;
  pointer-events: none;
  transition: opacity 140ms ease, transform 140ms ease;
}

.cz-toast.is-visible {
  opacity: 1;
  transform: translate(-50%, 0);
}

/* 动画 */
@keyframes cz-pop {
  from { opacity: 0; transform: translateY(3px) scale(0.82); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes cz-panel-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.975); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes cz-panel-out {
  from { opacity: 1; transform: translateY(0) scale(1); }
  to { opacity: 0; transform: translateY(-3px) scale(0.985); }
}

@keyframes cz-progress {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(250%); }
}

@keyframes cz-shimmer {
  from { background-position: 180% 0; }
  to { background-position: -60% 0; }
}

@keyframes cz-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

@media (max-width: 480px) {
  .cz-panel {
    width: calc(100vw - 16px);
    max-height: calc(100vh - 20px);
  }
  .cz-word {
    font-size: 26px;
  }
  .cz-brand-text {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cz-bubble,
  .cz-panel,
  .cz-progress::after,
  .sk {
    animation: none !important;
    transition: none !important;
  }
}
`;

  root.CizhanStyles = { css };
})(globalThis);