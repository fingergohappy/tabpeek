(function (root) {
  'use strict';

  const matcher = root.TabPeekMatcher;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PANEL_CSS = `
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      color: #e5e7eb;
      font-size: 13px;
      line-height: 1.4;
      box-sizing: border-box;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    .ts-backdrop {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(2, 6, 23, 0.62);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      animation: ts-fade-in 120ms ease-out;
    }

    @keyframes ts-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes ts-shimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }

    .ts-modal {
      width: min(1580px, 95vw);
      height: min(880px, 90vh);
      display: flex;
      flex-direction: column;
      background: #0f172a;
      border: 1px solid rgba(148, 163, 184, 0.24);
      border-radius: 14px;
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.62), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
      overflow: hidden;
      color: #e5e7eb;
    }

    .ts-popup-root {
      width: 800px;
      height: 600px;
      display: flex;
      flex-direction: column;
      background: #0f172a;
      color: #e5e7eb;
      overflow: hidden;
    }

    .ts-modal:focus,
    .ts-popup-root:focus {
      outline: none;
    }

    .ts-key-sink {
      position: fixed;
      top: 0;
      left: 0;
      width: 1px;
      height: 1px;
      opacity: 0;
      pointer-events: none;
      border: 0;
      padding: 0;
      margin: 0;
      outline: none;
      background: transparent;
      color: transparent;
    }

    .ts-search-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 16px;
      background: #111827;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      flex-shrink: 0;
      transition: border-color 100ms ease;
    }

    .ts-search-bar.is-search {
      border-bottom-color: rgba(96, 165, 250, 0.55);
    }

    .ts-mode-badge {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      padding: 2px 6px;
      border-radius: 5px;
      color: #cbd5e1;
      background: rgba(148, 163, 184, 0.16);
      border: 1px solid rgba(148, 163, 184, 0.25);
      user-select: none;
      flex-shrink: 0;
    }

    .ts-mode-badge.is-search {
      color: #dbeafe;
      background: rgba(37, 99, 235, 0.38);
      border-color: rgba(96, 165, 250, 0.65);
    }

    .ts-search-icon {
      width: 17px;
      height: 17px;
      color: #60a5fa;
      flex-shrink: 0;
    }

    .ts-input {
      flex: 1;
      min-width: 0;
      border: none;
      outline: none;
      background: transparent;
      color: #f9fafb;
      font-size: 15px;
      font-family: inherit;
      line-height: 1.4;
      caret-color: #60a5fa;
    }

    .ts-input::placeholder {
      color: #64748b;
    }

    .ts-count-badge {
      font-size: 11px;
      font-weight: 600;
      color: #94a3b8;
      background: rgba(148, 163, 184, 0.12);
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 999px;
      padding: 2px 9px;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .ts-count-badge.is-marked {
      color: #6ee7b7;
      background: rgba(16, 185, 129, 0.16);
      border-color: rgba(52, 211, 153, 0.4);
    }

    .ts-body {
      flex: 1;
      min-height: 0;
      display: flex;
    }

    .ts-list-pane {
      width: 30%;
      min-width: 280px;
      max-width: 400px;
      flex-shrink: 0;
      border-right: 1px solid rgba(148, 163, 184, 0.16);
      overflow-y: auto;
      padding: 6px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
    }

    .ts-list-pane::-webkit-scrollbar {
      width: 6px;
    }

    .ts-list-pane::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.3);
      border-radius: 999px;
    }

    .ts-item {
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 8px;
      cursor: pointer;
      user-select: none;
      border: 1px solid transparent;
      transition: background-color 80ms ease;
    }

    .ts-item:hover {
      background: rgba(148, 163, 184, 0.08);
    }

    .ts-item.is-selected {
      background: rgba(59, 130, 246, 0.18);
      border-color: rgba(96, 165, 250, 0.4);
    }

    .ts-item.is-marked {
      background: rgba(16, 185, 129, 0.1);
      box-shadow: inset 3px 0 0 #34d399;
    }

    .ts-item.is-selected.is-marked {
      background: rgba(59, 130, 246, 0.22);
      border-color: rgba(96, 165, 250, 0.5);
      box-shadow: inset 3px 0 0 #34d399;
    }

    .ts-mark-check {
      display: none;
      align-items: center;
      justify-content: center;
      width: 14px;
      height: 14px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      line-height: 1;
      color: #052e16;
      background: #34d399;
      flex-shrink: 0;
    }

    .ts-item.is-marked .ts-mark-check {
      display: inline-flex;
    }

    .ts-pin-icon {
      width: 12px;
      height: 12px;
      color: #fbbf24;
      flex-shrink: 0;
    }

    .ts-container-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      flex-shrink: 0;
      box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14);
    }

    .ts-badge.is-container {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .ts-pinned-divider {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 4px 10px 6px;
      color: #64748b;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      user-select: none;
    }

    .ts-pinned-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: rgba(148, 163, 184, 0.22);
    }

    .ts-favicon-wrap {
      width: 18px;
      height: 18px;
      margin-top: 2px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      position: relative;
    }

    .ts-favicon {
      width: 16px;
      height: 16px;
      border-radius: 3px;
      object-fit: contain;
    }

    .ts-favicon-fallback {
      width: 15px;
      height: 15px;
      color: #64748b;
    }

    .ts-active-dot {
      position: absolute;
      right: -2px;
      bottom: -2px;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #34d399;
      box-shadow: 0 0 0 1.5px #0f172a;
    }

    .ts-item-main {
      flex: 1;
      min-width: 0;
      padding-right: 18px;
    }

    .ts-item-title-row {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }

    .ts-item-title {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 500;
      color: #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-item-url {
      font-size: 11px;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: 1px;
    }

    .ts-close-btn {
      position: absolute;
      top: 7px;
      right: 7px;
      width: 20px;
      height: 20px;
      border: none;
      border-radius: 5px;
      background: transparent;
      color: #94a3b8;
      font-size: 15px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      opacity: 0;
      transition: opacity 80ms ease, background-color 80ms ease, color 80ms ease;
    }

    .ts-item:hover .ts-close-btn,
    .ts-item.is-selected .ts-close-btn {
      opacity: 0.85;
    }

    .ts-close-btn:hover {
      opacity: 1;
      background: rgba(239, 68, 68, 0.22);
      color: #fca5a5;
    }

    .ts-empty {
      padding: 36px 20px;
      text-align: center;
      color: #64748b;
      font-size: 13px;
    }

    .ts-preview-pane {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 12px 14px 14px;
      background: #0b1220;
      overflow: hidden;
    }

    .ts-thumb-frame {
      position: relative;
      width: 100%;
      flex: 1 1 auto;
      min-height: 0;
      border-radius: 10px;
      overflow: hidden;
      background: #0f172a;
      border: 1px solid rgba(148, 163, 184, 0.2);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .ts-thumb-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top center;
      background: #0f172a;
      display: block;
    }

    .ts-thumb-img.is-hidden {
      display: none;
    }

    .ts-thumb-loading {
      position: absolute;
      inset: 0;
      background: linear-gradient(90deg, #111827 25%, #1e293b 50%, #111827 75%);
      background-size: 200% 100%;
      animation: ts-shimmer 1.3s ease-in-out infinite;
    }

    .ts-thumb-placeholder {
      padding: 16px;
      text-align: center;
      color: #64748b;
      font-size: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .ts-thumb-placeholder-icon {
      width: 28px;
      height: 28px;
      color: #475569;
    }

    .ts-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      flex-shrink: 0;
    }

    .ts-meta-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .ts-meta-title {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 600;
      color: #f8fafc;
      line-height: 1.35;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-meta-url {
      font-size: 11px;
      color: #60a5fa;
      line-height: 1.35;
      opacity: 0.9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-badges {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }

    .ts-badge {
      font-size: 10px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.22);
      color: #cbd5e1;
      background: rgba(148, 163, 184, 0.1);
      white-space: nowrap;
    }

    .ts-badge.is-active {
      color: #6ee7b7;
      border-color: rgba(52, 211, 153, 0.35);
      background: rgba(16, 185, 129, 0.14);
    }

    .ts-badge.is-warn {
      color: #fcd34d;
      border-color: rgba(251, 191, 36, 0.35);
      background: rgba(245, 158, 11, 0.14);
    }

    mark.ts-hl {
      background: rgba(250, 204, 21, 0.28);
      color: #fef08a;
      border-radius: 3px;
      padding: 0 1px;
    }

    .ts-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 14px;
      background: #111827;
      border-top: 1px solid rgba(148, 163, 184, 0.14);
      font-size: 11px;
      color: #64748b;
      flex-shrink: 0;
    }

    .ts-hints {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .ts-hint {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    kbd.ts-kbd {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10px;
      padding: 1px 5px;
      border-radius: 4px;
      color: #cbd5e1;
      background: rgba(148, 163, 184, 0.14);
      border: 1px solid rgba(148, 163, 184, 0.2);
    }

    .ts-status {
      font-size: 11px;
      color: #64748b;
      white-space: nowrap;
    }
  `;

  function createSvgIcon(paths, className, viewBox = '0 0 24 24') {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    if (className) svg.setAttribute('class', className);
    for (const spec of paths) {
      const el = document.createElementNS(SVG_NS, spec.tag);
      for (const [k, v] of Object.entries(spec.attrs)) {
        el.setAttribute(k, v);
      }
      svg.appendChild(el);
    }
    return svg;
  }

  function createSearchIcon() {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '11', cy: '11', r: '7' } },
        { tag: 'path', attrs: { d: 'M20 20l-3.5-3.5' } }
      ],
      'ts-search-icon'
    );
  }

  function createGlobeIcon(className) {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '9' } },
        { tag: 'path', attrs: { d: 'M3 12h18' } },
        { tag: 'path', attrs: { d: 'M12 3a14 14 0 0 1 0 18' } },
        { tag: 'path', attrs: { d: 'M12 3a14 14 0 0 0 0 18' } }
      ],
      className
    );
  }

  function createImageIcon(className) {
    return createSvgIcon(
      [
        { tag: 'rect', attrs: { x: '3', y: '5', width: '18', height: '14', rx: '2' } },
        { tag: 'circle', attrs: { cx: '9', cy: '10', r: '1.5' } },
        { tag: 'path', attrs: { d: 'M21 15l-5-5-8 8' } }
      ],
      className
    );
  }

  function createPinIcon(className) {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M12 17v5' } },
        { tag: 'path', attrs: { d: 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z' } }
      ],
      className
    );
  }

  function formatDisplayUrl(rawUrl) {
    if (!rawUrl) return '';
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const host = parsed.hostname.replace(/^www\./, '');
        const path = parsed.pathname === '/' ? '' : parsed.pathname;
        return `${host}${path}${parsed.search}`;
      }
      return rawUrl;
    } catch {
      return rawUrl;
    }
  }

  function appendHighlightedText(container, text, tokens) {
    const safeText = typeof text === 'string' ? text : '';
    const ranges = matcher ? matcher.findHighlightRanges(safeText, tokens) : [];
    if (ranges.length === 0) {
      container.textContent = safeText;
      return;
    }

    let cursor = 0;
    for (const range of ranges) {
      if (range.start > cursor) {
        container.appendChild(document.createTextNode(safeText.slice(cursor, range.start)));
      }
      const mark = document.createElement('mark');
      mark.className = 'ts-hl';
      mark.textContent = safeText.slice(range.start, range.end);
      container.appendChild(mark);
      cursor = range.end;
    }
    if (cursor < safeText.length) {
      container.appendChild(document.createTextNode(safeText.slice(cursor)));
    }
  }

  function createPanelController({ container, mode = 'overlay', onClose, onOpenNewTab, api, externalKeyboard = false }) {
    const styleEl = document.createElement('style');
    styleEl.textContent = PANEL_CSS;
    container.appendChild(styleEl);

    const rootEl = document.createElement('div');
    rootEl.className = mode === 'popup' ? 'ts-popup-root' : 'ts-backdrop';

    const panelEl = mode === 'popup' ? rootEl : document.createElement('div');
    if (mode !== 'popup') {
      panelEl.className = 'ts-modal';
      rootEl.appendChild(panelEl);
    }
    panelEl.tabIndex = -1;
    container.appendChild(rootEl);

    const keySink = document.createElement('input');
    keySink.type = 'text';
    keySink.className = 'ts-key-sink';
    keySink.setAttribute('aria-hidden', 'true');
    keySink.tabIndex = -1;
    keySink.setAttribute('autocomplete', 'off');
    keySink.setAttribute('spellcheck', 'false');
    keySink.addEventListener('input', () => {
      if (keySink.value) keySink.value = '';
    });
    panelEl.appendChild(keySink);

    // Search bar
    const searchBar = document.createElement('div');
    searchBar.className = 'ts-search-bar';
    searchBar.appendChild(createSearchIcon());

    const modeBadge = document.createElement('span');
    modeBadge.className = 'ts-mode-badge';
    modeBadge.textContent = 'NORMAL';
    searchBar.appendChild(modeBadge);

    const inputEl = document.createElement('input');
    inputEl.type = 'text';
    inputEl.className = 'ts-input';
    inputEl.placeholder = 'Press f to search title, URL, or page content…';
    inputEl.setAttribute('autocomplete', 'off');
    inputEl.setAttribute('spellcheck', 'false');
    searchBar.appendChild(inputEl);

    const countBadge = document.createElement('span');
    countBadge.className = 'ts-count-badge';
    countBadge.textContent = '0 tabs';
    searchBar.appendChild(countBadge);
    panelEl.appendChild(searchBar);

    // Main split body
    const bodyEl = document.createElement('div');
    bodyEl.className = 'ts-body';

    const listPane = document.createElement('div');
    listPane.className = 'ts-list-pane';
    bodyEl.appendChild(listPane);

    const previewPane = document.createElement('div');
    previewPane.className = 'ts-preview-pane';

    const metaEl = document.createElement('div');
    metaEl.className = 'ts-meta';
    const metaTitleRow = document.createElement('div');
    metaTitleRow.className = 'ts-meta-title-row';
    const metaTitle = document.createElement('div');
    metaTitle.className = 'ts-meta-title';
    const badgesEl = document.createElement('div');
    badgesEl.className = 'ts-badges';
    badgesEl.style.display = 'none';
    metaTitleRow.appendChild(metaTitle);
    metaTitleRow.appendChild(badgesEl);
    const metaUrl = document.createElement('div');
    metaUrl.className = 'ts-meta-url';
    metaEl.appendChild(metaTitleRow);
    metaEl.appendChild(metaUrl);
    previewPane.appendChild(metaEl);

    const thumbFrame = document.createElement('div');
    thumbFrame.className = 'ts-thumb-frame';
    const thumbImg = document.createElement('img');
    thumbImg.className = 'ts-thumb-img is-hidden';
    thumbImg.alt = 'Tab preview';
    const thumbLoading = document.createElement('div');
    thumbLoading.className = 'ts-thumb-loading';
    thumbLoading.style.display = 'none';
    const thumbPlaceholder = document.createElement('div');
    thumbPlaceholder.className = 'ts-thumb-placeholder';
    thumbPlaceholder.appendChild(createImageIcon('ts-thumb-placeholder-icon'));
    const thumbPlaceholderText = document.createElement('span');
    thumbPlaceholderText.textContent = 'Select a tab to preview';
    thumbPlaceholder.appendChild(thumbPlaceholderText);

    thumbFrame.appendChild(thumbImg);
    thumbFrame.appendChild(thumbLoading);
    thumbFrame.appendChild(thumbPlaceholder);
    previewPane.appendChild(thumbFrame);

    bodyEl.appendChild(previewPane);
    panelEl.appendChild(bodyEl);

    const isMac = /mac/i.test(
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      navigator.userAgent ||
      ''
    );
    const closeShortcutLabel = isMac ? '⌃X' : 'Ctrl+X';

    // Footer
    const footerEl = document.createElement('div');
    footerEl.className = 'ts-footer';
    const hintsEl = document.createElement('div');
    hintsEl.className = 'ts-hints';

    function renderHints(modeName) {
      hintsEl.textContent = '';
      const closeLabel = markedTabIds.size > 0 ? `Close (${markedTabIds.size})` : 'Close';
      const hintSpecs = modeName === 'search'
        ? [
            ['Enter', 'Switch'],
            ['Esc', 'Normal'],
            [isMac ? '↑↓ ⌃N⌃P' : '↑↓ Ctrl+N/P', 'Move'],
            [closeShortcutLabel, closeLabel]
          ]
        : [
            ['j/k', 'Move'],
            ['J/K', 'Reorder'],
            ['p', 'Pin'],
            ['l / Enter', 'Switch'],
            ['Space', 'Mark'],
            ['f', 'Search'],
            [closeShortcutLabel, closeLabel],
            ['Esc', markedTabIds.size > 0 ? 'Clear marks' : 'Dismiss']
          ];
      for (const [keyText, label] of hintSpecs) {
        const hint = document.createElement('span');
        hint.className = 'ts-hint';
        const kbd = document.createElement('kbd');
        kbd.className = 'ts-kbd';
        kbd.textContent = keyText;
        const text = document.createElement('span');
        text.textContent = label;
        hint.appendChild(kbd);
        hint.appendChild(text);
        hintsEl.appendChild(hint);
      }
    }

    const statusEl = document.createElement('span');
    statusEl.className = 'ts-status';
    footerEl.appendChild(hintsEl);
    footerEl.appendChild(statusEl);
    panelEl.appendChild(footerEl);

    // State
    let destroyed = false;
    let interactionMode = 'normal';
    let internalFocusChange = false;
    let pointerDownInside = false;
    let pointerResetTimer = null;
    let tabs = [];
    let totalCount = 0;
    let selectedIndex = 0;
    let currentQuery = '';
    let searchSeq = 0;
    let searchTimer = null;
    let pendingSearchPromise = null;
    let previewSeq = 0;
    let previewTimer = null;
    let firstPreview = true;
    let initializedSelection = false;
    let moving = false;
    let lastPointerX = null;
    let lastPointerY = null;
    const localPreviewCache = new Map();
    const markedTabIds = new Set();
    const rowElements = [];

    function updateCountBadge() {
      const labelCount = currentQuery.trim()
        ? `${tabs.length} / ${totalCount} tabs`
        : `${totalCount} tabs`;
      if (markedTabIds.size > 0) {
        countBadge.textContent = `${markedTabIds.size} marked · ${labelCount}`;
        countBadge.classList.add('is-marked');
      } else {
        countBadge.textContent = labelCount;
        countBadge.classList.remove('is-marked');
      }
    }

    function withInternalFocus(fn) {
      internalFocusChange = true;
      try {
        fn();
      } finally {
        internalFocusChange = false;
      }
    }

    function clearPointerFlagSoon() {
      if (pointerResetTimer) {
        clearTimeout(pointerResetTimer);
        pointerResetTimer = null;
      }
      pointerResetTimer = setTimeout(() => {
        pointerDownInside = false;
        pointerResetTimer = null;
      }, 0);
    }

    function handleNormalEscape() {
      if (destroyed) return;
      if (markedTabIds.size > 0) {
        clearAllMarks();
        setTimeout(() => {
          if (!destroyed && interactionMode === 'normal') {
            withInternalFocus(() => keySink.focus({ preventScroll: true }));
          }
        }, 0);
      } else {
        close();
      }
    }

    function onWindowFocus() {
      if (destroyed || interactionMode !== 'normal') return;
      withInternalFocus(() => keySink.focus({ preventScroll: true }));
    }

    function setMode(nextMode, { selectAll = false } = {}) {
      if (destroyed) return;
      interactionMode = nextMode === 'search' ? 'search' : 'normal';
      const isSearch = interactionMode === 'search';
      searchBar.classList.toggle('is-search', isSearch);
      modeBadge.classList.toggle('is-search', isSearch);
      modeBadge.textContent = isSearch ? 'SEARCH' : 'NORMAL';
      inputEl.placeholder = isSearch
        ? 'Type to filter… (Enter to switch, Esc for Normal)'
        : 'Press f to search title, URL, or page content…';
      renderHints(interactionMode);

      withInternalFocus(() => {
        if (isSearch) {
          inputEl.focus();
          if (selectAll && inputEl.value) {
            inputEl.select();
          }
        } else {
          inputEl.blur();
          keySink.value = '';
          keySink.focus({ preventScroll: true });
        }
      });
    }

    function close() {
      if (destroyed) return;
      destroyed = true;
      if (searchTimer) clearTimeout(searchTimer);
      if (previewTimer) clearTimeout(previewTimer);
      if (pointerResetTimer) {
        clearTimeout(pointerResetTimer);
        pointerResetTimer = null;
      }
      window.removeEventListener('focus', onWindowFocus);
      if (!externalKeyboard) {
        window.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('keyup', stopEvent, true);
        window.removeEventListener('keypress', stopEvent, true);
      }
      if (typeof onClose === 'function') onClose();
    }

    function setPreviewState(state, messageOrUrl) {
      thumbLoading.style.display = state === 'loading' ? 'block' : 'none';
      if (state === 'image' && messageOrUrl) {
        thumbImg.src = messageOrUrl;
        thumbImg.classList.remove('is-hidden');
        thumbPlaceholder.style.display = 'none';
      } else {
        thumbImg.classList.add('is-hidden');
        thumbImg.removeAttribute('src');
        thumbPlaceholder.style.display = state === 'loading' ? 'none' : 'flex';
        if (state === 'placeholder') {
          thumbPlaceholderText.textContent = messageOrUrl || 'Preview unavailable';
        }
      }
    }

    function reasonToMessage(reason) {
      switch (reason) {
        case 'discarded':
          return 'Tab is unloaded — press Enter to reload';
        case 'restricted':
          return 'Preview unavailable for this browser page';
        case 'current_overlay':
          return 'Current tab';
        default:
          return 'No preview available yet';
      }
    }

    function requestPreview(tab, immediate) {
      if (previewTimer) {
        clearTimeout(previewTimer);
        previewTimer = null;
      }
      const seq = ++previewSeq;

      if (!tab) {
        setPreviewState('placeholder', 'No tab selected');
        return;
      }

      const localUrl = localPreviewCache.get(tab.id);
      if (localUrl) {
        setPreviewState('image', localUrl);
        return;
      }

      if (tab.discarded) {
        setPreviewState('placeholder', reasonToMessage('discarded'));
        return;
      }

      const runFetch = () => {
        if (destroyed || seq !== previewSeq) return;
        setPreviewState('loading');
        api
          .getPreview(tab.id)
          .then((res) => {
            if (destroyed || seq !== previewSeq) return;
            if (res && res.ok && res.dataUrl) {
              localPreviewCache.set(tab.id, res.dataUrl);
              setPreviewState('image', res.dataUrl);
            } else {
              setPreviewState('placeholder', reasonToMessage(res && res.reason));
            }
          })
          .catch(() => {
            if (destroyed || seq !== previewSeq) return;
            setPreviewState('placeholder', reasonToMessage('unavailable'));
          });
      };

      if (immediate || firstPreview || tab.hasCachedPreview) {
        firstPreview = false;
        runFetch();
      } else {
        setPreviewState('loading');
        previewTimer = setTimeout(runFetch, 60);
      }
    }

    function renderPreview(tab, immediate = false) {
      badgesEl.textContent = '';
      badgesEl.style.display = 'none';

      if (!tab) {
        metaTitle.textContent = 'No matching tabs';
        metaUrl.textContent = '';
        setPreviewState('placeholder', 'Try another keyword');
        return;
      }

      const tokens = matcher ? matcher.tokenizeQuery(currentQuery) : [];
      metaTitle.textContent = '';
      appendHighlightedText(metaTitle, tab.title || 'Untitled', tokens);
      metaUrl.textContent = tab.url || '';

      const badges = [];
      if (tab.container && tab.container.name) {
        badges.push({
          label: tab.container.name,
          cls: 'is-container',
          colorCode: tab.container.colorCode || '#94a3b8'
        });
      }
      if (tab.active) badges.push({ label: 'Active', cls: 'is-active' });
      if (tab.pinned) badges.push({ label: 'Pinned', cls: '' });
      if (tab.audible) badges.push({ label: 'Playing', cls: '' });
      if (tab.discarded) badges.push({ label: 'Unloaded', cls: 'is-warn' });
      if (badges.length > 0) {
        badgesEl.style.display = 'flex';
        for (const b of badges) {
          const span = document.createElement('span');
          span.className = `ts-badge ${b.cls}`.trim();
          if (b.colorCode) {
            const dot = document.createElement('span');
            dot.className = 'ts-container-dot';
            dot.style.backgroundColor = b.colorCode;
            span.appendChild(dot);
            span.appendChild(document.createTextNode(b.label));
          } else {
            span.textContent = b.label;
          }
          badgesEl.appendChild(span);
        }
      }

      requestPreview(tab, immediate);
    }

    function updateSelectionUI(newIndex, scrollIntoView = true) {
      if (tabs.length === 0) {
        selectedIndex = 0;
        renderPreview(null);
        return;
      }
      const clamped = ((newIndex % tabs.length) + tabs.length) % tabs.length;
      const prevEl = rowElements[selectedIndex];
      if (prevEl) prevEl.classList.remove('is-selected');
      selectedIndex = clamped;
      const nextEl = rowElements[selectedIndex];
      if (nextEl) {
        nextEl.classList.add('is-selected');
        if (scrollIntoView) {
          nextEl.scrollIntoView({ block: 'nearest' });
        }
      }
      renderPreview(tabs[selectedIndex], false);
    }

    function switchToTab(tab) {
      if (!tab) return;
      api.switchTab(tab.id, tab.windowId).finally(() => close());
    }

    function closeTabItem(tab) {
      if (!tab) return;
      markedTabIds.delete(tab.id);
      localPreviewCache.delete(tab.id);
      updateCountBadge();
      renderHints(interactionMode);
      api.closeTab(tab.id).then(() => {
        if (!destroyed) performSearch(currentQuery, { preserveSelection: true });
      });
    }

    function closeMarkedOrCurrent() {
      if (markedTabIds.size > 0) {
        const ids = Array.from(markedTabIds);
        markedTabIds.clear();
        for (const id of ids) {
          localPreviewCache.delete(id);
        }
        updateCountBadge();
        renderHints(interactionMode);
        const doClose = typeof api.closeTabs === 'function'
          ? api.closeTabs(ids)
          : Promise.all(ids.map((id) => api.closeTab(id)));
        doClose.then(() => {
          if (!destroyed) performSearch(currentQuery, { preserveSelection: true });
        });
        return;
      }
      if (tabs[selectedIndex]) {
        closeTabItem(tabs[selectedIndex]);
      }
    }

    function clearAllMarks() {
      if (markedTabIds.size === 0) return;
      markedTabIds.clear();
      for (const rowEl of rowElements) {
        rowEl.classList.remove('is-marked');
      }
      updateCountBadge();
      renderHints(interactionMode);
    }

    function moveMarkedOrCurrent(direction) {
      if (moving || typeof api.moveTabs !== 'function' || tabs.length === 0) return;
      const targetIds = markedTabIds.size > 0
        ? tabs.filter((t) => markedTabIds.has(t.id)).map((t) => t.id)
        : (tabs[selectedIndex] ? [tabs[selectedIndex].id] : []);
      if (targetIds.length === 0) return;

      const currentTab = tabs[selectedIndex];
      let followTabId;
      if (markedTabIds.size > 0) {
        if (currentTab && targetIds.includes(currentTab.id)) {
          followTabId = currentTab.id;
        } else {
          followTabId = direction === 'up' ? targetIds[0] : targetIds[targetIds.length - 1];
        }
      } else {
        followTabId = targetIds[0];
      }

      moving = true;
      api
        .moveTabs(targetIds, direction)
        .then(() => {
          if (!destroyed) {
            return performSearch(currentQuery, {
              preserveSelection: true,
              focusTabId: followTabId
            });
          }
          return undefined;
        })
        .catch(() => {})
        .finally(() => {
          moving = false;
        });
    }

    function togglePinMarkedOrCurrent() {
      if (moving || typeof api.togglePinTabs !== 'function' || tabs.length === 0) return;
      const targetIds = markedTabIds.size > 0
        ? tabs.filter((t) => markedTabIds.has(t.id)).map((t) => t.id)
        : (tabs[selectedIndex] ? [tabs[selectedIndex].id] : []);
      if (targetIds.length === 0) return;

      const currentTab = tabs[selectedIndex];
      const followTabId = currentTab && targetIds.includes(currentTab.id)
        ? currentTab.id
        : targetIds[0];

      moving = true;
      api
        .togglePinTabs(targetIds)
        .then(() => {
          if (!destroyed) {
            return performSearch(currentQuery, {
              preserveSelection: true,
              focusTabId: followTabId
            });
          }
          return undefined;
        })
        .catch(() => {})
        .finally(() => {
          moving = false;
        });
    }

    function toggleMarkAndAdvance() {
      const tab = tabs[selectedIndex];
      if (!tab) return;
      const rowEl = rowElements[selectedIndex];
      if (markedTabIds.has(tab.id)) {
        markedTabIds.delete(tab.id);
        if (rowEl) rowEl.classList.remove('is-marked');
      } else {
        markedTabIds.add(tab.id);
        if (rowEl) rowEl.classList.add('is-marked');
      }
      updateCountBadge();
      renderHints(interactionMode);
      updateSelectionUI(selectedIndex + 1, true);
    }

    function renderList() {
      listPane.textContent = '';
      rowElements.length = 0;

      updateCountBadge();

      if (tabs.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ts-empty';
        empty.textContent = currentQuery.trim()
          ? `No tabs match "${currentQuery.trim()}"`
          : 'No open tabs found';
        listPane.appendChild(empty);
        renderPreview(null);
        return;
      }

      const tokens = matcher ? matcher.tokenizeQuery(currentQuery) : [];

      tabs.forEach((tab, index) => {
        const row = document.createElement('div');
        row.className = 'ts-item';
        if (index === selectedIndex) row.classList.add('is-selected');
        if (markedTabIds.has(tab.id)) row.classList.add('is-marked');

        // Favicon
        const favWrap = document.createElement('div');
        favWrap.className = 'ts-favicon-wrap';
        if (tab.favIconUrl && !tab.favIconUrl.startsWith('chrome://')) {
          const img = document.createElement('img');
          img.className = 'ts-favicon';
          img.src = tab.favIconUrl;
          img.alt = '';
          img.addEventListener('error', () => {
            img.remove();
            favWrap.insertBefore(createGlobeIcon('ts-favicon-fallback'), favWrap.firstChild);
          });
          favWrap.appendChild(img);
        } else {
          favWrap.appendChild(createGlobeIcon('ts-favicon-fallback'));
        }
        if (tab.active) {
          const dot = document.createElement('span');
          dot.className = 'ts-active-dot';
          favWrap.appendChild(dot);
        }
        row.appendChild(favWrap);

        // Main text
        const main = document.createElement('div');
        main.className = 'ts-item-main';

        const titleRow = document.createElement('div');
        titleRow.className = 'ts-item-title-row';
        const markCheck = document.createElement('span');
        markCheck.className = 'ts-mark-check';
        markCheck.setAttribute('aria-hidden', 'true');
        markCheck.textContent = '✓';
        titleRow.appendChild(markCheck);
        if (tab.pinned) {
          titleRow.appendChild(createPinIcon('ts-pin-icon'));
        }
        if (tab.container && tab.container.colorCode) {
          const cDot = document.createElement('span');
          cDot.className = 'ts-container-dot';
          cDot.style.backgroundColor = tab.container.colorCode;
          cDot.title = tab.container.name || 'Container';
          titleRow.appendChild(cDot);
        }
        const titleEl = document.createElement('div');
        titleEl.className = 'ts-item-title';
        appendHighlightedText(titleEl, tab.title || 'Untitled', tokens);
        titleRow.appendChild(titleEl);
        main.appendChild(titleRow);

        const urlEl = document.createElement('div');
        urlEl.className = 'ts-item-url';
        appendHighlightedText(urlEl, formatDisplayUrl(tab.url), tokens);
        main.appendChild(urlEl);
        row.appendChild(main);

        // Close button
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'ts-close-btn';
        closeBtn.title = `Close tab (${closeShortcutLabel})`;
        closeBtn.textContent = '×';
        closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          closeTabItem(tab);
        });
        row.appendChild(closeBtn);

        row.addEventListener('mousemove', (e) => {
          if (e.clientX === lastPointerX && e.clientY === lastPointerY) return;
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
          if (selectedIndex !== index) {
            updateSelectionUI(index, false);
          }
        });

        row.addEventListener('click', () => switchToTab(tab));

        listPane.appendChild(row);
        rowElements.push(row);

        if (!currentQuery.trim() && tab.pinned) {
          const nextTab = tabs[index + 1];
          if (nextTab && nextTab.windowId === tab.windowId && !nextTab.pinned) {
            const divider = document.createElement('div');
            divider.className = 'ts-pinned-divider';
            divider.textContent = 'Pinned';
            listPane.appendChild(divider);
          }
        }
      });

      const activeRow = rowElements[selectedIndex];
      if (activeRow) activeRow.scrollIntoView({ block: firstPreview ? 'center' : 'nearest' });
      renderPreview(tabs[selectedIndex], firstPreview);
    }

    function performSearch(query, { preserveSelection = false, focusTabId = null } = {}) {
      currentQuery = query;
      const seq = ++searchSeq;
      const prevTabId = focusTabId !== null
        ? focusTabId
        : (preserveSelection && tabs[selectedIndex] ? tabs[selectedIndex].id : null);

      const runPromise = api
        .searchTabs(query)
        .then((res) => {
          if (destroyed || seq !== searchSeq) return;
          tabs = Array.isArray(res && res.results) ? res.results : [];
          totalCount = typeof (res && res.totalCount) === 'number' ? res.totalCount : tabs.length;

          if (preserveSelection && prevTabId !== null) {
            const idx = tabs.findIndex((t) => t.id === prevTabId);
            selectedIndex = idx !== -1 ? idx : Math.min(selectedIndex, Math.max(0, tabs.length - 1));
          } else if (!initializedSelection && !query.trim() && res && Number.isInteger(res.currentTabId)) {
            const idx = tabs.findIndex((t) => t.id === res.currentTabId);
            selectedIndex = idx !== -1 ? idx : 0;
            initializedSelection = true;
          } else {
            selectedIndex = 0;
            initializedSelection = true;
          }

          statusEl.textContent = res && res.backfilling
            ? `Indexing pages (${res.indexedCount || 0}/${totalCount})…`
            : `${res && typeof res.indexedCount === 'number' ? res.indexedCount : 0} indexed`;

          renderList();
        })
        .catch(() => {
          if (destroyed || seq !== searchSeq) return;
          statusEl.textContent = 'Error loading tabs';
        })
        .finally(() => {
          if (pendingSearchPromise === runPromise) {
            pendingSearchPromise = null;
          }
        });
      pendingSearchPromise = runPromise;
      return runPromise;
    }

    function onKeyDown(e) {
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (e.isComposing || e.keyCode === 229) {
        return;
      }

      const isDown = e.key === 'ArrowDown' || (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyN' || e.key.toLowerCase() === 'n')) || (e.key === 'Tab' && !e.shiftKey);
      const isUp = e.key === 'ArrowUp' || (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.key.toLowerCase() === 'p')) || (e.key === 'Tab' && e.shiftKey);
      const isClose = e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyX' || e.key.toLowerCase() === 'x');
      const isEnter = e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey;

      if (interactionMode === 'search') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setMode('normal');
          return;
        }
        if (isEnter) {
          e.preventDefault();
          const openSelected = () => {
            if (!destroyed && tabs[selectedIndex]) {
              switchToTab(tabs[selectedIndex]);
            }
          };
          if (searchTimer || inputEl.value !== currentQuery) {
            if (searchTimer) {
              clearTimeout(searchTimer);
              searchTimer = null;
            }
            performSearch(inputEl.value).then(openSelected);
          } else if (pendingSearchPromise) {
            pendingSearchPromise.then(openSelected);
          } else {
            openSelected();
          }
          return;
        }
        if (isDown) {
          e.preventDefault();
          updateSelectionUI(selectedIndex + 1, true);
          return;
        }
        if (isUp) {
          e.preventDefault();
          updateSelectionUI(selectedIndex - 1, true);
          return;
        }
        if (isClose) {
          e.preventDefault();
          closeMarkedOrCurrent();
          return;
        }
        return;
      }

      // Normal (navigation) mode
      if (e.key === 'Escape') {
        e.preventDefault();
        handleNormalEscape();
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && ((!e.shiftKey && (e.code === 'KeyF' || e.key === 'f')) || e.key === '/')) {
        e.preventDefault();
        setMode('search', { selectAll: true });
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.shiftKey && (e.code === 'KeyJ' || e.key === 'J')) {
        e.preventDefault();
        moveMarkedOrCurrent('down');
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.shiftKey && (e.code === 'KeyK' || e.key === 'K')) {
        e.preventDefault();
        moveMarkedOrCurrent('up');
        return;
      }

      if (isDown || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyJ' || e.key === 'j'))) {
        e.preventDefault();
        updateSelectionUI(selectedIndex + 1, true);
        return;
      }

      if (isUp || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || e.key === 'k'))) {
        e.preventDefault();
        updateSelectionUI(selectedIndex - 1, true);
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyP' || e.key === 'p')) {
        e.preventDefault();
        togglePinMarkedOrCurrent();
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyT' || e.key === 't')) {
        if (typeof onOpenNewTab === 'function') {
          e.preventDefault();
          onOpenNewTab();
          return;
        }
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault();
        toggleMarkAndAdvance();
        return;
      }

      if (isEnter || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyL' || e.key === 'l'))) {
        e.preventDefault();
        if (tabs[selectedIndex]) {
          switchToTab(tabs[selectedIndex]);
        }
        return;
      }

      if (isClose) {
        e.preventDefault();
        closeMarkedOrCurrent();
        return;
      }

      if (!e.metaKey && !e.ctrlKey) {
        e.preventDefault();
      }
    }

    function stopEvent(e) {
      e.stopPropagation();
      e.stopImmediatePropagation();
    }

    window.addEventListener('focus', onWindowFocus);
    if (!externalKeyboard) {
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('keyup', stopEvent, true);
      window.addEventListener('keypress', stopEvent, true);
    }

    rootEl.addEventListener('mousedown', () => {
      pointerDownInside = true;
      if (pointerResetTimer) clearTimeout(pointerResetTimer);
      pointerResetTimer = setTimeout(() => {
        pointerDownInside = false;
        pointerResetTimer = null;
      }, 300);
    }, true);

    rootEl.addEventListener('mouseup', clearPointerFlagSoon, true);

    // Vimium's InsertMode intercepts Escape before our keydown runs and calls blur().
    keySink.addEventListener('blur', (e) => {
      if (destroyed || interactionMode !== 'normal' || internalFocusChange || pointerDownInside) return;
      if (e.relatedTarget !== null || !document.hasFocus()) return;
      handleNormalEscape();
    });

    inputEl.addEventListener('blur', (e) => {
      if (destroyed || interactionMode !== 'search' || internalFocusChange || pointerDownInside) return;
      if (e.relatedTarget !== null || !document.hasFocus()) return;
      setMode('normal');
      setTimeout(() => {
        if (!destroyed && interactionMode === 'normal') {
          withInternalFocus(() => keySink.focus({ preventScroll: true }));
        }
      }, 0);
    });

    panelEl.addEventListener('mouseup', (e) => {
      if (destroyed || interactionMode !== 'normal') return;
      if (e.target === inputEl || e.composedPath().includes(inputEl)) return;
      setTimeout(() => {
        if (!destroyed && interactionMode === 'normal') {
          withInternalFocus(() => keySink.focus({ preventScroll: true }));
        }
      }, 0);
    });

    inputEl.addEventListener('focus', () => {
      if (interactionMode !== 'search' && !destroyed) {
        setMode('search', { selectAll: false });
      }
    });

    if (mode === 'overlay') {
      rootEl.addEventListener('mousedown', (e) => {
        if (e.target === rootEl) {
          e.preventDefault();
          close();
        }
      });
    }

    inputEl.addEventListener('input', () => {
      if (searchTimer) clearTimeout(searchTimer);
      const val = inputEl.value;
      searchTimer = setTimeout(() => {
        searchTimer = null;
        performSearch(val);
      }, 30);
    });

    // Initial load & start in Normal navigation mode (focus hidden input key-sink)
    renderHints('normal');
    performSearch('');
    withInternalFocus(() => keySink.focus({ preventScroll: true }));
    setTimeout(() => {
      if (!destroyed && interactionMode === 'normal') {
        withInternalFocus(() => keySink.focus({ preventScroll: true }));
      }
    }, 0);

    return {
      focus: () => withInternalFocus(() => (interactionMode === 'search' ? inputEl.focus() : keySink.focus({ preventScroll: true }))),
      handleKeyDown: onKeyDown,
      handleKeyPass: stopEvent,
      destroy: close
    };
  }

  root.TabPeekPanel = { createPanelController };
})(typeof globalThis !== 'undefined' ? globalThis : self);
