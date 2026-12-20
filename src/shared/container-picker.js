(function (root) {
  'use strict';

  const matcher = root.TabPeekMatcher;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PICKER_CSS = `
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

    .ts-cp-backdrop {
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
      animation: ts-cp-fade-in 100ms ease-out;
    }

    @keyframes ts-cp-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .ts-cp-modal {
      width: min(980px, 92vw);
      height: min(640px, 84vh);
      display: flex;
      flex-direction: column;
      background: #0f172a;
      border: 1px solid rgba(148, 163, 184, 0.26);
      border-radius: 14px;
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.64), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
      overflow: hidden;
      color: #e5e7eb;
    }

    .ts-cp-popup-root {
      width: 800px;
      height: 600px;
      display: flex;
      flex-direction: column;
      background: #0f172a;
      color: #e5e7eb;
      overflow: hidden;
    }

    .ts-cp-popup-root .ts-cp-modal {
      width: 100%;
      height: 100%;
      border: none;
      border-radius: 0;
      box-shadow: none;
    }

    .ts-cp-modal:focus,
    .ts-cp-popup-root:focus {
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

    .ts-cp-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 11px 16px;
      background: #111827;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      flex-shrink: 0;
    }

    .ts-cp-topbar-left {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }

    .ts-cp-title {
      font-size: 14px;
      font-weight: 600;
      color: #f8fafc;
      white-space: nowrap;
    }

    .ts-cp-mode-badge {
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

    .ts-cp-mode-badge.is-search {
      color: #dbeafe;
      background: rgba(37, 99, 235, 0.38);
      border-color: rgba(96, 165, 250, 0.65);
    }

    .ts-cp-opening-wrap {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 11px;
      color: #64748b;
      min-width: 0;
    }

    .ts-cp-selected-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 600;
      color: #e2e8f0;
      background: rgba(148, 163, 184, 0.12);
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 999px;
      padding: 2px 10px;
      max-width: 240px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex-shrink: 0;
    }

    .ts-cp-body {
      flex: 1;
      min-height: 0;
      display: flex;
    }

    .ts-cp-pane {
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }

    .ts-cp-pane-left {
      width: 33%;
      min-width: 240px;
      max-width: 310px;
      flex-shrink: 0;
      border-right: 1px solid rgba(148, 163, 184, 0.16);
      background: #0d1526;
    }

    .ts-cp-pane-right {
      flex: 1;
      background: #0b1220;
    }

    .ts-cp-pane-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #64748b;
      border-bottom: 1px solid rgba(148, 163, 184, 0.1);
      flex-shrink: 0;
      user-select: none;
    }

    .ts-cp-pane.is-active .ts-cp-pane-header {
      color: #93c5fd;
      background: rgba(59, 130, 246, 0.07);
    }

    .ts-cp-pane-count {
      font-weight: 600;
      letter-spacing: 0.02em;
      text-transform: none;
      color: #64748b;
    }

    .ts-cp-search-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: rgba(15, 23, 42, 0.72);
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      flex-shrink: 0;
      transition: border-color 100ms ease, background-color 100ms ease;
    }

    .ts-cp-search-bar.is-search {
      border-bottom-color: rgba(96, 165, 250, 0.7);
      background: rgba(30, 58, 138, 0.18);
    }

    .ts-cp-search-icon {
      width: 14px;
      height: 14px;
      color: #64748b;
      flex-shrink: 0;
    }

    .ts-cp-pane.is-active .ts-cp-search-icon,
    .ts-cp-search-bar.is-search .ts-cp-search-icon {
      color: #60a5fa;
    }

    .ts-cp-input {
      flex: 1;
      min-width: 0;
      border: none;
      outline: none;
      background: transparent;
      color: #f9fafb;
      font-size: 13px;
      font-family: inherit;
      line-height: 1.4;
      caret-color: #60a5fa;
    }

    .ts-cp-input::placeholder {
      color: #64748b;
    }

    .ts-cp-list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 6px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
    }

    .ts-cp-row {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 8px 10px;
      border-radius: 8px;
      cursor: pointer;
      user-select: none;
      border: 1px solid transparent;
      transition: background-color 80ms ease;
    }

    .ts-cp-row:hover {
      background: rgba(148, 163, 184, 0.08);
    }

    .ts-cp-row.is-selected {
      background: rgba(16, 185, 129, 0.12);
      border-color: rgba(52, 211, 153, 0.35);
    }

    .ts-cp-pane.is-active .ts-cp-row.is-selected {
      background: rgba(59, 130, 246, 0.2);
      border-color: rgba(96, 165, 250, 0.48);
    }

    .ts-cp-key {
      width: 19px;
      height: 19px;
      border-radius: 5px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10px;
      font-weight: 600;
      color: #94a3b8;
      background: rgba(148, 163, 184, 0.12);
      border: 1px solid rgba(148, 163, 184, 0.2);
      flex-shrink: 0;
    }

    .ts-cp-key.is-empty {
      visibility: hidden;
    }

    .ts-cp-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      flex-shrink: 0;
      box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.1);
    }

    .ts-cp-name {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 500;
      color: #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-current {
      font-size: 9px;
      font-weight: 700;
      color: #6ee7b7;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(52, 211, 153, 0.35);
      border-radius: 999px;
      padding: 1px 6px;
      flex-shrink: 0;
    }

    .ts-cp-target-row {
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

    .ts-cp-target-row:hover {
      background: rgba(148, 163, 184, 0.08);
    }

    .ts-cp-target-row.is-selected {
      background: rgba(148, 163, 184, 0.1);
      border-color: rgba(148, 163, 184, 0.22);
    }

    .ts-cp-pane.is-active .ts-cp-target-row.is-selected {
      background: rgba(59, 130, 246, 0.2);
      border-color: rgba(96, 165, 250, 0.48);
    }

    .ts-cp-target-icon {
      width: 15px;
      height: 15px;
      margin-top: 2px;
      flex-shrink: 0;
      color: #94a3b8;
    }

    .ts-cp-target-icon.is-bookmark {
      color: #fbbf24;
    }

    .ts-cp-target-icon.is-url {
      color: #60a5fa;
    }

    .ts-cp-target-icon.is-blank {
      color: #34d399;
    }

    .ts-cp-target-main {
      flex: 1;
      min-width: 0;
    }

    .ts-cp-target-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .ts-cp-target-title {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 500;
      color: #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-pill {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      padding: 1px 6px;
      border-radius: 4px;
      flex-shrink: 0;
    }

    .ts-cp-pill.is-url {
      color: #93c5fd;
      background: rgba(59, 130, 246, 0.2);
      border: 1px solid rgba(96, 165, 250, 0.35);
    }

    .ts-cp-pill.is-folder {
      font-weight: 500;
      letter-spacing: 0;
      text-transform: none;
      font-size: 10px;
      color: #94a3b8;
      background: rgba(148, 163, 184, 0.12);
      border: 1px solid rgba(148, 163, 184, 0.18);
      max-width: 200px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-target-url {
      font-size: 11px;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: 1px;
    }

    mark.ts-cp-hl {
      background: rgba(250, 204, 21, 0.28);
      color: #fef08a;
      border-radius: 3px;
      padding: 0 1px;
    }

    .ts-cp-empty {
      padding: 24px 16px;
      text-align: center;
      color: #64748b;
      font-size: 12px;
    }

    .ts-cp-footer {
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

    .ts-cp-hints {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .ts-cp-hint {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    kbd.ts-cp-kbd {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10px;
      padding: 1px 5px;
      border-radius: 4px;
      color: #cbd5e1;
      background: rgba(148, 163, 184, 0.14);
      border: 1px solid rgba(148, 163, 184, 0.2);
    }
  `;

  function createSvgIcon(paths, className) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('class', className);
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
      'ts-cp-search-icon'
    );
  }

  function createBookmarkIcon() {
    return createSvgIcon(
      [{ tag: 'path', attrs: { d: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z' } }],
      'ts-cp-target-icon is-bookmark'
    );
  }

  function createLinkIcon() {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '9' } },
        { tag: 'path', attrs: { d: 'M3 12h18' } },
        { tag: 'path', attrs: { d: 'M12 3a14 14 0 0 1 0 18' } },
        { tag: 'path', attrs: { d: 'M12 3a14 14 0 0 0 0 18' } }
      ],
      'ts-cp-target-icon is-url'
    );
  }

  function createPlusIcon() {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M12 5v14' } },
        { tag: 'path', attrs: { d: 'M5 12h14' } }
      ],
      'ts-cp-target-icon is-blank'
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
      mark.className = 'ts-cp-hl';
      mark.textContent = safeText.slice(range.start, range.end);
      container.appendChild(mark);
      cursor = range.end;
    }
    if (cursor < safeText.length) {
      container.appendChild(document.createTextNode(safeText.slice(cursor)));
    }
  }

  function createContainerPickerController({
    container,
    mode = 'overlay',
    onClose,
    onPicked,
    api,
    externalKeyboard = false
  }) {
    const styleEl = document.createElement('style');
    styleEl.textContent = PICKER_CSS;
    container.appendChild(styleEl);

    const rootEl = document.createElement('div');
    rootEl.className = mode === 'popup' ? 'ts-cp-popup-root' : 'ts-cp-backdrop';

    const modalEl = document.createElement('div');
    modalEl.className = 'ts-cp-modal';
    modalEl.tabIndex = -1;
    rootEl.appendChild(modalEl);
    container.appendChild(rootEl);

    // Hidden non-readonly input so Vimium yields single-key shortcuts in Normal mode.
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
    modalEl.appendChild(keySink);

    // Top bar
    const topBar = document.createElement('div');
    topBar.className = 'ts-cp-topbar';

    const topLeft = document.createElement('div');
    topLeft.className = 'ts-cp-topbar-left';
    const titleEl = document.createElement('span');
    titleEl.className = 'ts-cp-title';
    titleEl.textContent = 'New Tab';
    const modeBadge = document.createElement('span');
    modeBadge.className = 'ts-cp-mode-badge';
    modeBadge.textContent = 'NORMAL';
    topLeft.appendChild(titleEl);
    topLeft.appendChild(modeBadge);

    const openingWrap = document.createElement('div');
    openingWrap.className = 'ts-cp-opening-wrap';
    const openingLabel = document.createElement('span');
    openingLabel.textContent = 'Opening in';
    const selectedPill = document.createElement('span');
    selectedPill.className = 'ts-cp-selected-pill';
    openingWrap.appendChild(openingLabel);
    openingWrap.appendChild(selectedPill);

    topBar.appendChild(topLeft);
    topBar.appendChild(openingWrap);
    modalEl.appendChild(topBar);

    // Two-column body with independent search inputs
    const bodyEl = document.createElement('div');
    bodyEl.className = 'ts-cp-body';

    // Left pane: Containers
    const leftPane = document.createElement('div');
    leftPane.className = 'ts-cp-pane ts-cp-pane-left is-active';

    const leftHeader = document.createElement('div');
    leftHeader.className = 'ts-cp-pane-header';
    const leftTitle = document.createElement('span');
    leftTitle.textContent = '1 · Containers';
    const leftCount = document.createElement('span');
    leftCount.className = 'ts-cp-pane-count';
    leftHeader.appendChild(leftTitle);
    leftHeader.appendChild(leftCount);

    const containerSearchBar = document.createElement('div');
    containerSearchBar.className = 'ts-cp-search-bar';
    containerSearchBar.appendChild(createSearchIcon());
    const containerInputEl = document.createElement('input');
    containerInputEl.type = 'text';
    containerInputEl.className = 'ts-cp-input';
    containerInputEl.placeholder = 'f to filter…';
    containerInputEl.setAttribute('autocomplete', 'off');
    containerInputEl.setAttribute('spellcheck', 'false');
    containerSearchBar.appendChild(containerInputEl);

    const containerListEl = document.createElement('div');
    containerListEl.className = 'ts-cp-list';

    leftPane.appendChild(leftHeader);
    leftPane.appendChild(containerSearchBar);
    leftPane.appendChild(containerListEl);

    // Right pane: Bookmarks & Direct URL
    const rightPane = document.createElement('div');
    rightPane.className = 'ts-cp-pane ts-cp-pane-right';

    const rightHeader = document.createElement('div');
    rightHeader.className = 'ts-cp-pane-header';
    const rightTitle = document.createElement('span');
    rightTitle.textContent = '2 · URL or Bookmarks';
    const rightCount = document.createElement('span');
    rightCount.className = 'ts-cp-pane-count';
    rightHeader.appendChild(rightTitle);
    rightHeader.appendChild(rightCount);

    const targetSearchBar = document.createElement('div');
    targetSearchBar.className = 'ts-cp-search-bar';
    targetSearchBar.appendChild(createSearchIcon());
    const targetInputEl = document.createElement('input');
    targetInputEl.type = 'text';
    targetInputEl.className = 'ts-cp-input';
    targetInputEl.placeholder = '/ or f to search bookmarks or enter URL…';
    targetInputEl.setAttribute('autocomplete', 'off');
    targetInputEl.setAttribute('spellcheck', 'false');
    targetSearchBar.appendChild(targetInputEl);

    const targetListEl = document.createElement('div');
    targetListEl.className = 'ts-cp-list';

    rightPane.appendChild(rightHeader);
    rightPane.appendChild(targetSearchBar);
    rightPane.appendChild(targetListEl);

    bodyEl.appendChild(leftPane);
    bodyEl.appendChild(rightPane);
    modalEl.appendChild(bodyEl);

    const isMac = /mac/i.test(
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      navigator.userAgent ||
      ''
    );

    const footerEl = document.createElement('div');
    footerEl.className = 'ts-cp-footer';
    const hintsEl = document.createElement('div');
    hintsEl.className = 'ts-cp-hints';
    footerEl.appendChild(hintsEl);
    modalEl.appendChild(footerEl);

    function renderHints() {
      hintsEl.textContent = '';
      let hintSpecs;
      if (interactionMode === 'search') {
        hintSpecs = [
          ['Enter / Esc', 'Done typing'],
          [isMac ? '↑↓ ⌃N⌃P' : '↑↓ Ctrl+N/P', 'Move'],
          ['Tab', activePane === 'containers' ? 'To bookmarks' : 'To containers']
        ];
      } else if (activePane === 'containers') {
        hintSpecs = [
          ['j/k', 'Move'],
          ['l / → / Tab', 'Bookmarks / URL'],
          ['/', 'Search bookmarks'],
          ['f', 'Filter containers'],
          ['1-9 / Enter', 'Open'],
          ['Esc', 'Cancel']
        ];
      } else {
        hintSpecs = [
          ['j/k', 'Move'],
          ['f / /', 'Search / URL'],
          ['h / ← / Tab', 'Containers'],
          ['l / Enter', 'Open in container'],
          ['o', 'Current tab'],
          ['1-9', 'Open in #'],
          ['Esc', 'Cancel']
        ];
      }
      for (const [keyText, label] of hintSpecs) {
        const hint = document.createElement('span');
        hint.className = 'ts-cp-hint';
        const kbd = document.createElement('kbd');
        kbd.className = 'ts-cp-kbd';
        kbd.textContent = keyText;
        const text = document.createElement('span');
        text.textContent = label;
        hint.appendChild(kbd);
        hint.appendChild(text);
        hintsEl.appendChild(hint);
      }
    }

    // State
    let destroyed = false;
    let interactionMode = 'normal';
    let activePane = 'containers';
    let internalFocusChange = false;
    let pointerDownInside = false;
    let pointerResetTimer = null;
    let opening = false;

    let containersSupported = true;
    let allContainers = [];
    let visibleContainers = [];
    let containerIndex = 0;
    let selectedContainerId = 'firefox-default';
    let currentCookieStoreId = 'firefox-default';
    let containerQuery = '';

    let targets = [];
    let targetIndex = 0;
    let targetQuery = '';
    let bookmarkMatchedCount = 0;
    let bookmarkTotalCount = 0;
    let searchSeq = 0;
    let searchTimer = null;

    let lastPointerX = null;
    let lastPointerY = null;
    const containerRowEls = [];
    const targetRowEls = [];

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

    function getActiveInput() {
      return activePane === 'targets' ? targetInputEl : containerInputEl;
    }

    function getSelectedContainer() {
      return (
        visibleContainers.find((c) => c.cookieStoreId === selectedContainerId) ||
        allContainers.find((c) => c.cookieStoreId === selectedContainerId) ||
        visibleContainers[containerIndex] ||
        allContainers[0] ||
        { cookieStoreId: 'firefox-default', name: 'Default (No Container)', colorCode: '#94a3b8' }
      );
    }

    function updateSelectedPill() {
      selectedPill.textContent = '';
      const chosen = getSelectedContainer();
      const dot = document.createElement('span');
      dot.className = 'ts-cp-dot';
      dot.style.backgroundColor = chosen.colorCode || '#94a3b8';
      const label = document.createElement('span');
      label.textContent = chosen.name || chosen.cookieStoreId;
      label.style.overflow = 'hidden';
      label.style.textOverflow = 'ellipsis';
      selectedPill.appendChild(dot);
      selectedPill.appendChild(label);
    }

    function syncVisualState() {
      leftPane.classList.toggle('is-active', activePane === 'containers');
      rightPane.classList.toggle('is-active', activePane === 'targets');

      const isSearch = interactionMode === 'search';
      modeBadge.classList.toggle('is-search', isSearch);
      modeBadge.textContent = isSearch ? 'SEARCH' : 'NORMAL';
      containerSearchBar.classList.toggle('is-search', isSearch && activePane === 'containers');
      targetSearchBar.classList.toggle('is-search', isSearch && activePane === 'targets');
      renderHints();
    }

    function setActivePane(pane) {
      activePane = pane === 'targets' ? 'targets' : 'containers';
      syncVisualState();
    }

    function setMode(nextMode, { pane = activePane, selectAll = false } = {}) {
      if (destroyed) return;
      activePane = pane === 'targets' ? 'targets' : 'containers';
      interactionMode = nextMode === 'search' ? 'search' : 'normal';
      syncVisualState();

      withInternalFocus(() => {
        if (interactionMode === 'search') {
          const targetInput = getActiveInput();
          targetInput.focus();
          if (selectAll && targetInput.value) {
            targetInput.select();
          }
        } else {
          containerInputEl.blur();
          targetInputEl.blur();
          keySink.value = '';
          keySink.focus({ preventScroll: true });
        }
      });
    }

    function onWindowFocus() {
      if (destroyed || interactionMode !== 'normal') return;
      withInternalFocus(() => keySink.focus({ preventScroll: true }));
    }

    function close() {
      if (destroyed) return;
      destroyed = true;
      if (searchTimer) clearTimeout(searchTimer);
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

    function updateContainerSelection(newIndex, scrollIntoView = true) {
      if (visibleContainers.length === 0) return;
      const clamped = ((newIndex % visibleContainers.length) + visibleContainers.length) % visibleContainers.length;
      const prevEl = containerRowEls[containerIndex];
      if (prevEl) prevEl.classList.remove('is-selected');
      containerIndex = clamped;
      selectedContainerId = visibleContainers[containerIndex].cookieStoreId;
      const nextEl = containerRowEls[containerIndex];
      if (nextEl) {
        nextEl.classList.add('is-selected');
        if (scrollIntoView) nextEl.scrollIntoView({ block: 'nearest' });
      }
      updateSelectedPill();
    }

    function updateTargetSelection(newIndex, scrollIntoView = true) {
      if (targets.length === 0) return;
      const clamped = ((newIndex % targets.length) + targets.length) % targets.length;
      const prevEl = targetRowEls[targetIndex];
      if (prevEl) prevEl.classList.remove('is-selected');
      targetIndex = clamped;
      const nextEl = targetRowEls[targetIndex];
      if (nextEl) {
        nextEl.classList.add('is-selected');
        if (scrollIntoView) nextEl.scrollIntoView({ block: 'nearest' });
      }
    }

    function launch(containerItem, targetItem) {
      if (opening) return;
      const chosenContainer = containerItem || getSelectedContainer();
      const chosenTarget = targetItem || targets[targetIndex] || { type: 'blank', url: '' };
      opening = true;
      api
        .createTabInContainer(chosenContainer.cookieStoreId, chosenTarget.url || '')
        .finally(() => {
          if (typeof onPicked === 'function') {
            onPicked(chosenContainer, chosenTarget);
          } else {
            close();
          }
        });
    }

    function openInCurrentTab(targetItem) {
      if (opening || !targetItem || !targetItem.url) return;
      if (typeof api.openBookmark !== 'function') return;
      opening = true;
      api.openBookmark(targetItem.url, 'current').finally(() => close());
    }

    function applyContainerFilter(query) {
      containerQuery = query;
      const tokens = matcher
        ? matcher.tokenizeQuery(query)
        : query.trim().toLowerCase().split(/\s+/).filter(Boolean);

      if (tokens.length === 0) {
        visibleContainers = allContainers.slice();
      } else {
        visibleContainers = allContainers.filter((item) => {
          const nameLower = String(item.name || item.cookieStoreId || '').toLowerCase();
          return tokens.every((token) => nameLower.includes(token));
        });
      }

      const existingIdx = visibleContainers.findIndex((c) => c.cookieStoreId === selectedContainerId);
      if (existingIdx !== -1) {
        containerIndex = existingIdx;
      } else if (visibleContainers.length > 0) {
        containerIndex = 0;
        selectedContainerId = visibleContainers[0].cookieStoreId;
      } else {
        containerIndex = 0;
      }

      renderContainers(tokens);
    }

    function renderContainers(tokens = []) {
      containerListEl.textContent = '';
      containerRowEls.length = 0;

      if (!containersSupported) {
        leftCount.textContent = 'Disabled';
      } else if (containerQuery.trim()) {
        leftCount.textContent = `${visibleContainers.length} / ${allContainers.length}`;
      } else {
        leftCount.textContent = String(allContainers.length);
      }

      if (visibleContainers.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ts-cp-empty';
        empty.textContent = `No containers match "${containerQuery.trim()}"`;
        containerListEl.appendChild(empty);
        updateSelectedPill();
        return;
      }

      visibleContainers.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'ts-cp-row';
        if (index === containerIndex) row.classList.add('is-selected');

        const keyBadge = document.createElement('span');
        keyBadge.className = index < 9 ? 'ts-cp-key' : 'ts-cp-key is-empty';
        keyBadge.textContent = index < 9 ? String(index + 1) : '';
        row.appendChild(keyBadge);

        const dot = document.createElement('span');
        dot.className = 'ts-cp-dot';
        dot.style.backgroundColor = item.colorCode || '#94a3b8';
        row.appendChild(dot);

        const nameEl = document.createElement('span');
        nameEl.className = 'ts-cp-name';
        appendHighlightedText(nameEl, item.name || item.cookieStoreId, tokens);
        row.appendChild(nameEl);

        if (item.cookieStoreId === currentCookieStoreId) {
          const cur = document.createElement('span');
          cur.className = 'ts-cp-current';
          cur.textContent = 'Current';
          row.appendChild(cur);
        }

        row.addEventListener('mousemove', (e) => {
          if (e.clientX === lastPointerX && e.clientY === lastPointerY) return;
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
          if (interactionMode === 'normal') {
            setActivePane('containers');
          }
          if (containerIndex !== index) {
            updateContainerSelection(index, false);
          }
        });

        row.addEventListener('click', () => {
          updateContainerSelection(index, false);
          launch(item, targets[targetIndex]);
        });

        containerListEl.appendChild(row);
        containerRowEls.push(row);
      });

      updateSelectedPill();
    }

    function applyTargetSearch(query) {
      targetQuery = query;
      const trimmed = query.trim();
      const tokens = matcher
        ? matcher.tokenizeQuery(query)
        : trimmed.toLowerCase().split(/\s+/).filter(Boolean);

      const directUrl = matcher && typeof matcher.parseDirectUrl === 'function'
        ? matcher.parseDirectUrl(trimmed)
        : null;

      const seq = ++searchSeq;
      const bookmarksPromise = typeof api.searchBookmarks === 'function'
        ? api.searchBookmarks(query).catch(() => ({ totalCount: 0, matchedCount: 0, results: [] }))
        : Promise.resolve({ totalCount: 0, matchedCount: 0, results: [] });

      bookmarksPromise.then((res) => {
        if (destroyed || seq !== searchSeq) return;
        const bmList = Array.isArray(res && res.results) ? res.results : [];
        bookmarkTotalCount = typeof (res && res.totalCount) === 'number' ? res.totalCount : bmList.length;
        bookmarkMatchedCount = typeof (res && res.matchedCount) === 'number' ? res.matchedCount : bmList.length;

        const nextTargets = [];
        if (directUrl) {
          nextTargets.push({ type: 'url', title: `Open ${directUrl}`, url: directUrl });
        } else if (!trimmed || bmList.length === 0) {
          nextTargets.push({ type: 'blank', title: 'New Blank Tab', url: '' });
        }

        for (const bm of bmList) {
          nextTargets.push({
            type: 'bookmark',
            title: bm.title || bm.url || 'Untitled',
            url: bm.url,
            folder: bm.folder || ''
          });
        }

        targets = nextTargets;
        targetIndex = 0;
        renderTargets(tokens);
      });
    }

    function renderTargets(tokens = []) {
      targetListEl.textContent = '';
      targetRowEls.length = 0;

      rightCount.textContent = targetQuery.trim()
        ? `${bookmarkMatchedCount} / ${bookmarkTotalCount}`
        : `${bookmarkTotalCount} bookmarks`;

      targets.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'ts-cp-target-row';
        if (index === targetIndex) row.classList.add('is-selected');

        if (item.type === 'url') {
          row.appendChild(createLinkIcon());
        } else if (item.type === 'blank') {
          row.appendChild(createPlusIcon());
        } else {
          row.appendChild(createBookmarkIcon());
        }

        const main = document.createElement('div');
        main.className = 'ts-cp-target-main';

        const titleRow = document.createElement('div');
        titleRow.className = 'ts-cp-target-title-row';

        const titleEl = document.createElement('div');
        titleEl.className = 'ts-cp-target-title';
        if (item.type === 'bookmark') {
          appendHighlightedText(titleEl, item.title || item.url || 'Untitled', tokens);
        } else {
          titleEl.textContent = item.title;
        }
        titleRow.appendChild(titleEl);

        if (item.type === 'url') {
          const pill = document.createElement('span');
          pill.className = 'ts-cp-pill is-url';
          pill.textContent = 'URL';
          titleRow.appendChild(pill);
        } else if (item.type === 'bookmark' && item.folder) {
          const pill = document.createElement('span');
          pill.className = 'ts-cp-pill is-folder';
          pill.title = item.folder;
          appendHighlightedText(pill, item.folder, tokens);
          titleRow.appendChild(pill);
        }

        main.appendChild(titleRow);

        if (item.url) {
          const urlEl = document.createElement('div');
          urlEl.className = 'ts-cp-target-url';
          if (item.type === 'bookmark') {
            appendHighlightedText(urlEl, formatDisplayUrl(item.url), tokens);
          } else {
            urlEl.textContent = item.url;
          }
          main.appendChild(urlEl);
        }

        row.appendChild(main);

        row.addEventListener('mousemove', (e) => {
          if (e.clientX === lastPointerX && e.clientY === lastPointerY) return;
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
          if (interactionMode === 'normal') {
            setActivePane('targets');
          }
          if (targetIndex !== index) {
            updateTargetSelection(index, false);
          }
        });

        row.addEventListener('click', () => {
          updateTargetSelection(index, false);
          launch(getSelectedContainer(), item);
        });

        targetListEl.appendChild(row);
        targetRowEls.push(row);
      });
    }

    function moveInActivePane(delta) {
      if (activePane === 'targets') {
        updateTargetSelection(targetIndex + delta, true);
      } else {
        updateContainerSelection(containerIndex + delta, true);
      }
    }

    function onKeyDown(e) {
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (e.isComposing || e.keyCode === 229) return;

      const isDown =
        e.key === 'ArrowDown' ||
        (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyN' || e.key.toLowerCase() === 'n'));

      const isUp =
        e.key === 'ArrowUp' ||
        (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.key.toLowerCase() === 'p'));

      const isEnter = e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey;

      if (interactionMode === 'search') {
        if (isEnter || e.key === 'Escape') {
          e.preventDefault();
          setMode('normal', { pane: activePane });
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          setMode('normal', { pane: activePane === 'containers' ? 'targets' : 'containers' });
          return;
        }
        if (isDown) {
          e.preventDefault();
          moveInActivePane(1);
          return;
        }
        if (isUp) {
          e.preventDefault();
          moveInActivePane(-1);
          return;
        }
        return;
      }

      // Normal mode
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }

      if (isDown || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyJ' || e.key === 'j'))) {
        e.preventDefault();
        moveInActivePane(1);
        return;
      }

      if (isUp || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || e.key === 'k'))) {
        e.preventDefault();
        moveInActivePane(-1);
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        setActivePane(activePane === 'containers' ? 'targets' : 'containers');
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === '/') {
        e.preventDefault();
        setMode('search', { pane: 'targets', selectAll: true });
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyF' || e.key === 'f')) {
        e.preventDefault();
        setMode('search', { pane: activePane, selectAll: true });
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        setActivePane('containers');
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        setActivePane('targets');
        return;
      }

      if (activePane === 'containers') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyL' || e.key === 'l')) {
          e.preventDefault();
          setActivePane('targets');
          return;
        }
        if (isEnter) {
          e.preventDefault();
          launch(getSelectedContainer(), targets[targetIndex]);
          return;
        }
      } else {
        if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyH' || e.key === 'h')) {
          e.preventDefault();
          setActivePane('containers');
          return;
        }
        if (isEnter || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyL' || e.key === 'l'))) {
          e.preventDefault();
          launch(getSelectedContainer(), targets[targetIndex]);
          return;
        }
        if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyO' || e.key === 'o')) {
          e.preventDefault();
          const cur = targets[targetIndex];
          if (cur && cur.url) openInCurrentTab(cur);
          return;
        }
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        const chosen = visibleContainers[Number(e.key) - 1];
        if (chosen) {
          updateContainerSelection(Number(e.key) - 1, false);
          launch(chosen, targets[targetIndex]);
        }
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

    function handleSearchInputBlur(e, pane) {
      if (destroyed || interactionMode !== 'search' || activePane !== pane || internalFocusChange || pointerDownInside) {
        return;
      }
      if (e.relatedTarget !== null || !document.hasFocus()) return;
      setMode('normal', { pane });
      setTimeout(() => {
        if (!destroyed && interactionMode === 'normal') {
          withInternalFocus(() => keySink.focus({ preventScroll: true }));
        }
      }, 0);
    }

    // Vimium's InsertMode intercepts Escape before our keydown runs and calls blur().
    keySink.addEventListener('blur', (e) => {
      if (destroyed || interactionMode !== 'normal' || internalFocusChange || pointerDownInside) return;
      if (e.relatedTarget !== null || !document.hasFocus()) return;
      close();
    });

    containerInputEl.addEventListener('blur', (e) => handleSearchInputBlur(e, 'containers'));
    targetInputEl.addEventListener('blur', (e) => handleSearchInputBlur(e, 'targets'));

    containerInputEl.addEventListener('focus', () => {
      if (!destroyed && (interactionMode !== 'search' || activePane !== 'containers')) {
        setMode('search', { pane: 'containers', selectAll: false });
      }
    });

    targetInputEl.addEventListener('focus', () => {
      if (!destroyed && (interactionMode !== 'search' || activePane !== 'targets')) {
        setMode('search', { pane: 'targets', selectAll: false });
      }
    });

    containerInputEl.addEventListener('input', () => {
      applyContainerFilter(containerInputEl.value);
    });

    targetInputEl.addEventListener('input', () => {
      if (searchTimer) clearTimeout(searchTimer);
      const val = targetInputEl.value;
      searchTimer = setTimeout(() => {
        searchTimer = null;
        applyTargetSearch(val);
      }, 30);
    });

    modalEl.addEventListener('mouseup', (e) => {
      if (destroyed || interactionMode !== 'normal') return;
      const path = e.composedPath();
      if (path.includes(containerInputEl) || path.includes(targetInputEl)) return;
      setTimeout(() => {
        if (!destroyed && interactionMode === 'normal') {
          withInternalFocus(() => keySink.focus({ preventScroll: true }));
        }
      }, 0);
    });

    if (mode === 'overlay') {
      rootEl.addEventListener('mousedown', (e) => {
        if (e.target === rootEl) {
          e.preventDefault();
          close();
        }
      });
    }

    syncVisualState();

    api
      .getContainers()
      .then((res) => {
        if (destroyed) return;
        allContainers = Array.isArray(res && res.items) ? res.items : [];
        currentCookieStoreId = (res && res.currentCookieStoreId) || 'firefox-default';
        selectedContainerId = allContainers[0] ? allContainers[0].cookieStoreId : 'firefox-default';
        containersSupported = Boolean(!res || res.supported !== false);
        applyContainerFilter(containerQuery);
      })
      .catch(() => {
        if (destroyed) return;
        leftCount.textContent = 'Error';
        applyContainerFilter(containerQuery);
      });

    applyTargetSearch('');

    withInternalFocus(() => keySink.focus({ preventScroll: true }));
    setTimeout(() => {
      if (!destroyed && interactionMode === 'normal') {
        withInternalFocus(() => keySink.focus({ preventScroll: true }));
      }
    }, 0);

    return {
      focus: () =>
        withInternalFocus(() =>
          interactionMode === 'search' ? getActiveInput().focus() : keySink.focus({ preventScroll: true })
        ),
      handleKeyDown: onKeyDown,
      handleKeyPass: stopEvent,
      destroy: close
    };
  }

  root.TabPeekContainerPicker = { createContainerPickerController };
})(typeof globalThis !== 'undefined' ? globalThis : self);
