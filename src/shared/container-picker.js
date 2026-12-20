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
      width: min(480px, 92vw);
      max-height: min(640px, 84vh);
      display: flex;
      flex-direction: column;
      background: #0f172a;
      border: 1px solid rgba(148, 163, 184, 0.26);
      border-radius: 14px;
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.64), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
      overflow: hidden;
      color: #e5e7eb;
    }

    .ts-cp-modal.is-step-bookmarks {
      width: min(1040px, 92vw);
      height: min(660px, 84vh);
      max-height: none;
    }

    .ts-cp-popup-root {
      width: 800px;
      height: 600px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0b1220;
      color: #e5e7eb;
      overflow: hidden;
    }

    .ts-cp-popup-root .ts-cp-modal {
      width: 480px;
      max-height: 540px;
    }

    .ts-cp-popup-root .ts-cp-modal.is-step-bookmarks {
      width: 100%;
      height: 100%;
      max-height: none;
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

    /* Header (Step 1) */
    .ts-cp-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px 8px;
      background: #111827;
      flex-shrink: 0;
    }

    .ts-cp-title {
      font-size: 13px;
      font-weight: 600;
      color: #f8fafc;
    }

    .ts-cp-sub {
      font-size: 11px;
      color: #64748b;
    }

    /* Search Bar */
    .ts-cp-search-bar {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 9px 14px;
      background: #111827;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      flex-shrink: 0;
      transition: border-color 100ms ease;
    }

    .ts-cp-search-bar.is-search {
      border-bottom-color: rgba(96, 165, 250, 0.65);
    }

    .ts-cp-search-icon {
      width: 16px;
      height: 16px;
      color: #60a5fa;
      flex-shrink: 0;
    }

    .ts-cp-mode-badge {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 9px;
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

    .ts-cp-input {
      flex: 1;
      min-width: 0;
      border: none;
      outline: none;
      background: transparent;
      color: #f9fafb;
      font-size: 14px;
      font-family: inherit;
      line-height: 1.4;
      caret-color: #60a5fa;
    }

    .ts-cp-input::placeholder {
      color: #64748b;
    }

    .ts-cp-back-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1px solid rgba(148, 163, 184, 0.24);
      background: rgba(148, 163, 184, 0.12);
      color: #f1f5f9;
      border-radius: 999px;
      padding: 3px 10px 3px 8px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      max-width: 190px;
      flex-shrink: 0;
      transition: background-color 80ms ease, border-color 80ms ease;
    }

    .ts-cp-back-pill:hover {
      background: rgba(148, 163, 184, 0.22);
      border-color: rgba(148, 163, 184, 0.4);
    }

    .ts-cp-back-label {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-count-badge {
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

    /* Breadcrumb Bar (Step 2) */
    .ts-cp-breadcrumb {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 6px 14px;
      background: #0d1526;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      font-size: 11px;
      color: #64748b;
      overflow-x: auto;
      white-space: nowrap;
      flex-shrink: 0;
      scrollbar-width: none;
    }

    .ts-cp-breadcrumb::-webkit-scrollbar {
      display: none;
    }

    .ts-cp-crumb {
      color: #94a3b8;
      cursor: pointer;
      padding: 1px 5px;
      border-radius: 4px;
      transition: background-color 80ms ease, color 80ms ease;
    }

    .ts-cp-crumb:hover {
      color: #f8fafc;
      background: rgba(148, 163, 184, 0.14);
    }

    .ts-cp-crumb.is-current {
      color: #e2e8f0;
      font-weight: 600;
      cursor: default;
    }

    .ts-cp-crumb-sep {
      color: #475569;
      user-select: none;
    }

    /* Lists */
    .ts-cp-list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 7px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
    }

    .ts-cp-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 11px;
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
      background: rgba(59, 130, 246, 0.2);
      border-color: rgba(96, 165, 250, 0.45);
    }

    .ts-cp-key {
      width: 20px;
      height: 20px;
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
      padding: 1px 7px;
      flex-shrink: 0;
    }

    /* Step 2 Miller-column Body */
    .ts-cp-miller {
      flex: 1;
      min-height: 0;
      display: flex;
    }

    .ts-cp-col-left {
      width: 56%;
      min-width: 0;
      border-right: 1px solid rgba(148, 163, 184, 0.16);
      display: flex;
      flex-direction: column;
      background: #0f172a;
    }

    .ts-cp-col-right {
      width: 44%;
      min-width: 0;
      display: flex;
      flex-direction: column;
      background: #0b1220;
    }

    .ts-cp-item {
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

    .ts-cp-item:hover {
      background: rgba(148, 163, 184, 0.08);
    }

    .ts-cp-item.is-selected {
      background: rgba(59, 130, 246, 0.2);
      border-color: rgba(96, 165, 250, 0.45);
    }

    .ts-cp-icon {
      width: 15px;
      height: 15px;
      margin-top: 2px;
      flex-shrink: 0;
    }

    .ts-cp-icon.is-folder {
      color: #f59e0b;
    }

    .ts-cp-icon.is-bookmark {
      color: #fbbf24;
      opacity: 0.9;
    }

    .ts-cp-icon.is-url {
      color: #60a5fa;
    }

    .ts-cp-icon.is-blank {
      color: #34d399;
    }

    .ts-cp-item-main {
      flex: 1;
      min-width: 0;
    }

    .ts-cp-item-title-row {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }

    .ts-cp-item-title {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 500;
      color: #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-item-url {
      font-size: 11px;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: 1px;
    }

    .ts-cp-item-folder {
      font-size: 10px;
      color: #94a3b8;
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-folder-meta {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      color: #64748b;
      flex-shrink: 0;
      margin-top: 1px;
    }

    .ts-cp-chevron {
      color: #64748b;
      font-size: 14px;
      line-height: 1;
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

    /* Right Preview Column */
    .ts-cp-preview-head {
      padding: 12px 14px 10px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      flex-shrink: 0;
    }

    .ts-cp-preview-title {
      font-size: 13px;
      font-weight: 600;
      color: #f8fafc;
      word-break: break-word;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .ts-cp-preview-sub {
      font-size: 11px;
      color: #64748b;
      margin-top: 3px;
      word-break: break-all;
    }

    .ts-cp-preview-url {
      font-size: 11px;
      color: #60a5fa;
      margin-top: 6px;
      word-break: break-all;
      line-height: 1.4;
    }

    .ts-cp-preview-target {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-top: 10px;
      font-size: 11px;
      color: #cbd5e1;
      background: rgba(148, 163, 184, 0.1);
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 999px;
      padding: 2px 9px;
    }

    .ts-cp-preview-list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 6px 8px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.25) transparent;
    }

    .ts-cp-preview-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 6px;
      font-size: 12px;
      color: #cbd5e1;
    }

    .ts-cp-preview-row-text {
      flex: 1;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-preview-row-count {
      font-size: 10px;
      color: #64748b;
      flex-shrink: 0;
    }

    .ts-cp-empty {
      padding: 28px 16px;
      text-align: center;
      color: #64748b;
      font-size: 12px;
    }

    mark.ts-cp-hl {
      background: rgba(250, 204, 21, 0.28);
      color: #fef08a;
      border-radius: 3px;
      padding: 0 1px;
    }

    /* Footer */
    .ts-cp-footer {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      padding: 8px 14px;
      background: #111827;
      border-top: 1px solid rgba(148, 163, 184, 0.14);
      font-size: 11px;
      color: #64748b;
      flex-shrink: 0;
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

  function createFolderIcon(className = 'ts-cp-icon is-folder') {
    return createSvgIcon(
      [
        {
          tag: 'path',
          attrs: { d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }
        }
      ],
      className
    );
  }

  function createBookmarkIcon(className = 'ts-cp-icon is-bookmark') {
    return createSvgIcon(
      [{ tag: 'path', attrs: { d: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z' } }],
      className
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
      'ts-cp-icon is-url'
    );
  }

  function createPlusIcon() {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M12 5v14' } },
        { tag: 'path', attrs: { d: 'M5 12h14' } }
      ],
      'ts-cp-icon is-blank'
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

    // Step 1 Header
    const headerEl = document.createElement('div');
    headerEl.className = 'ts-cp-header';
    const titleEl = document.createElement('span');
    titleEl.className = 'ts-cp-title';
    titleEl.textContent = 'Step 1 · Choose Container';
    const subEl = document.createElement('span');
    subEl.className = 'ts-cp-sub';
    subEl.textContent = 'Loading…';
    headerEl.appendChild(titleEl);
    headerEl.appendChild(subEl);

    // Search bar (shared structure, swapped context between steps)
    const searchBar = document.createElement('div');
    searchBar.className = 'ts-cp-search-bar';
    const backPill = document.createElement('button');
    backPill.type = 'button';
    backPill.className = 'ts-cp-back-pill';
    backPill.title = 'Back to Container selection (h)';
    const searchIcon = createSearchIcon();
    const modeBadge = document.createElement('span');
    modeBadge.className = 'ts-cp-mode-badge';
    modeBadge.textContent = 'NORMAL';
    const inputEl = document.createElement('input');
    inputEl.type = 'text';
    inputEl.className = 'ts-cp-input';
    inputEl.setAttribute('autocomplete', 'off');
    inputEl.setAttribute('spellcheck', 'false');
    const countBadge = document.createElement('span');
    countBadge.className = 'ts-cp-count-badge';
    searchBar.appendChild(backPill);
    searchBar.appendChild(searchIcon);
    searchBar.appendChild(modeBadge);
    searchBar.appendChild(inputEl);
    searchBar.appendChild(countBadge);

    // Step 1 List
    const containerListEl = document.createElement('div');
    containerListEl.className = 'ts-cp-list';

    // Step 2 Breadcrumb + Miller body
    const breadcrumbEl = document.createElement('div');
    breadcrumbEl.className = 'ts-cp-breadcrumb';

    const millerEl = document.createElement('div');
    millerEl.className = 'ts-cp-miller';

    const leftCol = document.createElement('div');
    leftCol.className = 'ts-cp-col-left';
    const targetListEl = document.createElement('div');
    targetListEl.className = 'ts-cp-list';
    leftCol.appendChild(targetListEl);

    const rightCol = document.createElement('div');
    rightCol.className = 'ts-cp-col-right';
    const previewHead = document.createElement('div');
    previewHead.className = 'ts-cp-preview-head';
    const previewList = document.createElement('div');
    previewList.className = 'ts-cp-preview-list';
    rightCol.appendChild(previewHead);
    rightCol.appendChild(previewList);

    millerEl.appendChild(leftCol);
    millerEl.appendChild(rightCol);

    // Footer
    const footerEl = document.createElement('div');
    footerEl.className = 'ts-cp-footer';

    modalEl.appendChild(headerEl);
    modalEl.appendChild(searchBar);
    modalEl.appendChild(containerListEl);
    modalEl.appendChild(breadcrumbEl);
    modalEl.appendChild(millerEl);
    modalEl.appendChild(footerEl);

    const isMac = /mac/i.test(
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      navigator.userAgent ||
      ''
    );

    // State
    let destroyed = false;
    let step = 'containers'; // 'containers' | 'bookmarks'
    let interactionMode = 'normal'; // 'normal' | 'search'
    let internalFocusChange = false;
    let pointerDownInside = false;
    let pointerResetTimer = null;
    let opening = false;

    // Step 1 state
    let containersSupported = true;
    let allContainers = [];
    let visibleContainers = [];
    let containerQuery = '';
    let containerIndex = 0;
    let selectedContainer = {
      cookieStoreId: 'firefox-default',
      name: 'Default (No Container)',
      colorCode: '#94a3b8'
    };
    let currentCookieStoreId = 'firefox-default';
    const containerRowEls = [];

    // Step 2 state
    let bookmarkTree = [];
    let totalBookmarkCount = 0;
    let treeLoaded = false;
    let folderStack = []; // [{ node, parentIndex }]
    let targetQuery = '';
    let targetItems = [];
    let targetIndex = 0;
    let searchSeq = 0;
    let searchTimer = null;
    let bookmarkMatchedCount = 0;
    const targetRowEls = [];

    let lastPointerX = null;
    let lastPointerY = null;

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

    function onWindowFocus() {
      if (destroyed || interactionMode !== 'normal') return;
      withInternalFocus(() => keySink.focus({ preventScroll: true }));
    }

    function renderBackPill() {
      backPill.textContent = '';
      const arrow = document.createElement('span');
      arrow.textContent = '←';
      const dot = document.createElement('span');
      dot.className = 'ts-cp-dot';
      dot.style.backgroundColor = selectedContainer.colorCode || '#94a3b8';
      const label = document.createElement('span');
      label.className = 'ts-cp-back-label';
      label.textContent = selectedContainer.name || selectedContainer.cookieStoreId;
      backPill.appendChild(arrow);
      backPill.appendChild(dot);
      backPill.appendChild(label);
    }

    function renderHints() {
      footerEl.textContent = '';
      let hintSpecs;
      if (interactionMode === 'search') {
        hintSpecs = [
          ['Enter / Esc', 'Navigate'],
          [isMac ? '↑↓ ⌃N⌃P' : '↑↓ Ctrl+N/P', 'Move']
        ];
      } else if (step === 'containers') {
        hintSpecs = [
          ['j/k', 'Move'],
          ['f / /', 'Filter'],
          ['1-9 / l / Enter', 'Pick & browse bookmarks'],
          ['n', 'Blank tab now'],
          ['Esc', 'Cancel']
        ];
      } else {
        hintSpecs = [
          ['j/k', 'Move'],
          ['l / Enter', 'Open / Enter folder'],
          ['h / ←', folderStack.length > 0 || targetQuery.trim() ? 'Up' : 'Change container'],
          ['f / /', 'Search / URL'],
          ['o', 'Current tab'],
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
        footerEl.appendChild(hint);
      }
    }

    function syncStepUI() {
      const isBookmarks = step === 'bookmarks';
      modalEl.classList.toggle('is-step-bookmarks', isBookmarks);
      headerEl.style.display = isBookmarks ? 'none' : 'flex';
      backPill.style.display = isBookmarks ? 'inline-flex' : 'none';
      countBadge.style.display = isBookmarks ? 'inline-flex' : 'none';
      containerListEl.style.display = isBookmarks ? 'none' : 'block';
      breadcrumbEl.style.display = isBookmarks ? 'flex' : 'none';
      millerEl.style.display = isBookmarks ? 'flex' : 'none';

      if (isBookmarks) {
        renderBackPill();
        inputEl.value = targetQuery;
        inputEl.placeholder = interactionMode === 'search'
          ? 'Search all bookmarks or type URL… (Enter / Esc to navigate)'
          : 'Press f or / to search all bookmarks or enter URL…';
      } else {
        inputEl.value = containerQuery;
        inputEl.placeholder = interactionMode === 'search'
          ? 'Type container name… (Enter / Esc to navigate)'
          : 'Press f to filter containers…';
      }
      renderHints();
    }

    function setMode(nextMode, { selectAll = false } = {}) {
      if (destroyed) return;
      interactionMode = nextMode === 'search' ? 'search' : 'normal';
      const isSearch = interactionMode === 'search';
      searchBar.classList.toggle('is-search', isSearch);
      modeBadge.classList.toggle('is-search', isSearch);
      modeBadge.textContent = isSearch ? 'SEARCH' : 'NORMAL';
      syncStepUI();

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

    function launch(containerItem, url) {
      if (opening) return;
      opening = true;
      const chosen = containerItem || selectedContainer;
      api
        .createTabInContainer(chosen.cookieStoreId, url || '')
        .finally(() => {
          if (typeof onPicked === 'function') {
            onPicked(chosen, url || '');
          } else {
            close();
          }
        });
    }

    function openInCurrentTab(url) {
      if (opening || !url || typeof api.openBookmark !== 'function') return;
      opening = true;
      api.openBookmark(url, 'current').finally(() => close());
    }

    // ---- Step 1: Containers ----
    function updateContainerSelection(newIndex, scrollIntoView = true) {
      if (visibleContainers.length === 0) return;
      const clamped = ((newIndex % visibleContainers.length) + visibleContainers.length) % visibleContainers.length;
      const prevEl = containerRowEls[containerIndex];
      if (prevEl) prevEl.classList.remove('is-selected');
      containerIndex = clamped;
      const nextEl = containerRowEls[containerIndex];
      if (nextEl) {
        nextEl.classList.add('is-selected');
        if (scrollIntoView) nextEl.scrollIntoView({ block: 'nearest' });
      }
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
      containerIndex = 0;

      if (!containersSupported) {
        subEl.textContent = 'Containers disabled in Firefox';
      } else if (containerQuery.trim()) {
        subEl.textContent = `${visibleContainers.length} / ${allContainers.length}`;
      } else {
        subEl.textContent = `${allContainers.length} options`;
      }

      containerListEl.textContent = '';
      containerRowEls.length = 0;

      if (visibleContainers.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ts-cp-empty';
        empty.textContent = `No containers match "${containerQuery.trim()}"`;
        containerListEl.appendChild(empty);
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
          if (containerIndex !== index) {
            updateContainerSelection(index, false);
          }
        });

        row.addEventListener('click', () => {
          chooseContainerAndAdvance(item);
        });

        containerListEl.appendChild(row);
        containerRowEls.push(row);
      });
    }

    function ensureBookmarkTreeLoaded() {
      if (treeLoaded) return Promise.resolve();
      if (typeof api.getBookmarkTree !== 'function') {
        treeLoaded = true;
        return Promise.resolve();
      }
      return api
        .getBookmarkTree()
        .then((res) => {
          if (destroyed) return;
          bookmarkTree = Array.isArray(res && res.tree) ? res.tree : [];
          totalBookmarkCount = typeof (res && res.totalCount) === 'number' ? res.totalCount : 0;
          treeLoaded = true;
        })
        .catch(() => {
          treeLoaded = true;
        });
    }

    function chooseContainerAndAdvance(containerItem) {
      if (!containerItem) return;
      selectedContainer = containerItem;
      step = 'bookmarks';
      interactionMode = 'normal';
      modeBadge.classList.remove('is-search');
      modeBadge.textContent = 'NORMAL';
      searchBar.classList.remove('is-search');
      syncStepUI();
      ensureBookmarkTreeLoaded().then(() => {
        if (destroyed || step !== 'bookmarks') return;
        if (targetQuery.trim()) {
          applyTargetSearch(targetQuery);
        } else {
          renderFolderView(targetIndex);
        }
      });
      withInternalFocus(() => keySink.focus({ preventScroll: true }));
    }

    function goBackToContainers() {
      step = 'containers';
      setMode('normal');
      const idx = visibleContainers.findIndex((c) => c.cookieStoreId === selectedContainer.cookieStoreId);
      if (idx !== -1) {
        updateContainerSelection(idx, true);
      }
    }

    // ---- Step 2: Hierarchical Bookmarks & URL ----
    function renderBreadcrumb() {
      breadcrumbEl.textContent = '';

      if (targetQuery.trim()) {
        const label = document.createElement('span');
        label.className = 'ts-cp-crumb is-current';
        label.textContent = `Search results across all folders (${bookmarkMatchedCount})`;
        breadcrumbEl.appendChild(label);
        return;
      }

      const rootCrumb = document.createElement('span');
      rootCrumb.className = folderStack.length === 0 ? 'ts-cp-crumb is-current' : 'ts-cp-crumb';
      rootCrumb.textContent = 'Bookmarks';
      if (folderStack.length > 0) {
        rootCrumb.addEventListener('click', () => {
          folderStack = [];
          renderFolderView(0);
        });
      }
      breadcrumbEl.appendChild(rootCrumb);

      folderStack.forEach((entry, i) => {
        const sep = document.createElement('span');
        sep.className = 'ts-cp-crumb-sep';
        sep.textContent = '›';
        breadcrumbEl.appendChild(sep);

        const isLast = i === folderStack.length - 1;
        const crumb = document.createElement('span');
        crumb.className = isLast ? 'ts-cp-crumb is-current' : 'ts-cp-crumb';
        crumb.textContent = entry.node.title || 'Folder';
        if (!isLast) {
          crumb.addEventListener('click', () => {
            folderStack = folderStack.slice(0, i + 1);
            renderFolderView(0);
          });
        }
        breadcrumbEl.appendChild(crumb);
      });
    }

    function renderTargetPreview(item) {
      previewHead.textContent = '';
      previewList.textContent = '';

      if (!item) {
        const title = document.createElement('div');
        title.className = 'ts-cp-preview-title';
        title.textContent = 'Nothing selected';
        previewHead.appendChild(title);
        return;
      }

      if (item.type === 'folder') {
        const title = document.createElement('div');
        title.className = 'ts-cp-preview-title';
        title.textContent = item.title || 'Folder';
        const sub = document.createElement('div');
        sub.className = 'ts-cp-preview-sub';
        const children = Array.isArray(item.children) ? item.children : [];
        sub.textContent = `${children.length} direct items · ${item.count || 0} bookmarks total`;
        previewHead.appendChild(title);
        previewHead.appendChild(sub);

        if (children.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'ts-cp-empty';
          empty.textContent = 'Empty folder';
          previewList.appendChild(empty);
          return;
        }

        const shown = children.slice(0, 60);
        for (const child of shown) {
          const row = document.createElement('div');
          row.className = 'ts-cp-preview-row';
          row.appendChild(
            child.type === 'folder'
              ? createFolderIcon('ts-cp-icon is-folder')
              : createBookmarkIcon('ts-cp-icon is-bookmark')
          );
          const text = document.createElement('span');
          text.className = 'ts-cp-preview-row-text';
          text.textContent = child.title || child.url || 'Untitled';
          row.appendChild(text);
          if (child.type === 'folder') {
            const cnt = document.createElement('span');
            cnt.className = 'ts-cp-preview-row-count';
            cnt.textContent = `${child.count || 0} ›`;
            row.appendChild(cnt);
          }
          previewList.appendChild(row);
        }
        return;
      }

      const title = document.createElement('div');
      title.className = 'ts-cp-preview-title';
      title.textContent = item.title || item.url || 'Untitled';
      previewHead.appendChild(title);

      if (item.folder) {
        const sub = document.createElement('div');
        sub.className = 'ts-cp-preview-sub';
        sub.textContent = item.folder;
        previewHead.appendChild(sub);
      }

      if (item.url) {
        const urlEl = document.createElement('div');
        urlEl.className = 'ts-cp-preview-url';
        urlEl.textContent = item.url;
        previewHead.appendChild(urlEl);
      } else {
        const sub = document.createElement('div');
        sub.className = 'ts-cp-preview-sub';
        sub.textContent = 'Opens a blank new tab in the selected container.';
        previewHead.appendChild(sub);
      }

      const targetBadge = document.createElement('div');
      targetBadge.className = 'ts-cp-preview-target';
      const dot = document.createElement('span');
      dot.className = 'ts-cp-dot';
      dot.style.backgroundColor = selectedContainer.colorCode || '#94a3b8';
      const label = document.createElement('span');
      label.textContent = `Open in ${selectedContainer.name || selectedContainer.cookieStoreId}`;
      targetBadge.appendChild(dot);
      targetBadge.appendChild(label);
      previewHead.appendChild(targetBadge);
    }

    function updateTargetSelection(newIndex, scrollIntoView = true) {
      if (targetItems.length === 0) {
        renderTargetPreview(null);
        return;
      }
      const clamped = ((newIndex % targetItems.length) + targetItems.length) % targetItems.length;
      const prevEl = targetRowEls[targetIndex];
      if (prevEl) prevEl.classList.remove('is-selected');
      targetIndex = clamped;
      const nextEl = targetRowEls[targetIndex];
      if (nextEl) {
        nextEl.classList.add('is-selected');
        if (scrollIntoView) nextEl.scrollIntoView({ block: 'nearest' });
      }
      renderTargetPreview(targetItems[targetIndex]);
    }

    function renderTargetList(tokens = [], showFolderPath = false) {
      targetListEl.textContent = '';
      targetRowEls.length = 0;

      if (targetItems.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ts-cp-empty';
        empty.textContent = targetQuery.trim()
          ? `No bookmarks match "${targetQuery.trim()}"`
          : 'This folder is empty';
        targetListEl.appendChild(empty);
        renderTargetPreview(null);
        return;
      }

      targetItems.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'ts-cp-item';
        if (index === targetIndex) row.classList.add('is-selected');

        if (item.type === 'folder') {
          row.appendChild(createFolderIcon());
        } else if (item.type === 'url') {
          row.appendChild(createLinkIcon());
        } else if (item.type === 'blank') {
          row.appendChild(createPlusIcon());
        } else {
          row.appendChild(createBookmarkIcon());
        }

        const main = document.createElement('div');
        main.className = 'ts-cp-item-main';

        const titleRow = document.createElement('div');
        titleRow.className = 'ts-cp-item-title-row';

        const title = document.createElement('div');
        title.className = 'ts-cp-item-title';
        if (item.type === 'bookmark' && tokens.length > 0) {
          appendHighlightedText(title, item.title || item.url || 'Untitled', tokens);
        } else {
          title.textContent = item.title || item.url || 'Untitled';
        }
        titleRow.appendChild(title);

        if (item.type === 'url') {
          const pill = document.createElement('span');
          pill.className = 'ts-cp-pill is-url';
          pill.textContent = 'URL';
          titleRow.appendChild(pill);
        }

        main.appendChild(titleRow);

        if (item.type === 'bookmark' && item.url) {
          const urlEl = document.createElement('div');
          urlEl.className = 'ts-cp-item-url';
          if (tokens.length > 0) {
            appendHighlightedText(urlEl, formatDisplayUrl(item.url), tokens);
          } else {
            urlEl.textContent = formatDisplayUrl(item.url);
          }
          main.appendChild(urlEl);

          if (showFolderPath && item.folder) {
            const folderEl = document.createElement('div');
            folderEl.className = 'ts-cp-item-folder';
            appendHighlightedText(folderEl, item.folder, tokens);
            main.appendChild(folderEl);
          }
        } else if (item.type === 'url' && item.url) {
          const urlEl = document.createElement('div');
          urlEl.className = 'ts-cp-item-url';
          urlEl.textContent = item.url;
          main.appendChild(urlEl);
        }

        row.appendChild(main);

        if (item.type === 'folder') {
          const meta = document.createElement('span');
          meta.className = 'ts-cp-folder-meta';
          const cnt = document.createElement('span');
          cnt.textContent = String(item.count || 0);
          const chev = document.createElement('span');
          chev.className = 'ts-cp-chevron';
          chev.textContent = '›';
          meta.appendChild(cnt);
          meta.appendChild(chev);
          row.appendChild(meta);
        }

        row.addEventListener('mousemove', (e) => {
          if (e.clientX === lastPointerX && e.clientY === lastPointerY) return;
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
          if (targetIndex !== index) {
            updateTargetSelection(index, false);
          }
        });

        row.addEventListener('click', () => {
          updateTargetSelection(index, false);
          activateTargetItem(item);
        });

        targetListEl.appendChild(row);
        targetRowEls.push(row);
      });

      const activeRow = targetRowEls[targetIndex];
      if (activeRow) activeRow.scrollIntoView({ block: 'nearest' });
      renderTargetPreview(targetItems[targetIndex]);
    }

    function renderFolderView(focusIndex = 0) {
      const currentChildren = folderStack.length === 0
        ? bookmarkTree
        : (folderStack[folderStack.length - 1].node.children || []);

      const nextItems = [];
      if (folderStack.length === 0) {
        nextItems.push({ type: 'blank', title: 'New Blank Tab', url: '' });
      }
      for (const child of currentChildren) {
        nextItems.push(child);
      }

      targetItems = nextItems;
      targetIndex = Math.max(0, Math.min(focusIndex, Math.max(0, targetItems.length - 1)));
      countBadge.textContent = `${totalBookmarkCount} bookmarks`;
      renderBreadcrumb();
      renderTargetList([], false);
      renderHints();
    }

    function applyTargetSearch(query) {
      targetQuery = query;
      const trimmed = query.trim();
      if (!trimmed) {
        renderFolderView(0);
        return;
      }

      const tokens = matcher
        ? matcher.tokenizeQuery(query)
        : trimmed.toLowerCase().split(/\s+/).filter(Boolean);
      const directUrl = matcher && typeof matcher.parseDirectUrl === 'function'
        ? matcher.parseDirectUrl(trimmed)
        : null;

      const seq = ++searchSeq;
      const promise = typeof api.searchBookmarks === 'function'
        ? api.searchBookmarks(query).catch(() => ({ totalCount: totalBookmarkCount, matchedCount: 0, results: [] }))
        : Promise.resolve({ totalCount: totalBookmarkCount, matchedCount: 0, results: [] });

      promise.then((res) => {
        if (destroyed || seq !== searchSeq || step !== 'bookmarks') return;
        const bmList = Array.isArray(res && res.results) ? res.results : [];
        totalBookmarkCount = typeof (res && res.totalCount) === 'number' ? res.totalCount : totalBookmarkCount;
        bookmarkMatchedCount = typeof (res && res.matchedCount) === 'number' ? res.matchedCount : bmList.length;

        const nextItems = [];
        if (directUrl) {
          nextItems.push({ type: 'url', title: `Open ${directUrl}`, url: directUrl });
        }
        for (const bm of bmList) {
          nextItems.push({
            type: 'bookmark',
            title: bm.title || bm.url || 'Untitled',
            url: bm.url,
            folder: bm.folder || ''
          });
        }
        if (nextItems.length === 0) {
          nextItems.push({ type: 'blank', title: 'New Blank Tab', url: '' });
        }

        targetItems = nextItems;
        targetIndex = 0;
        countBadge.textContent = `${bookmarkMatchedCount} / ${totalBookmarkCount}`;
        renderBreadcrumb();
        renderTargetList(tokens, true);
        renderHints();
      });
    }

    function activateTargetItem(item) {
      if (!item) return;
      if (item.type === 'folder') {
        folderStack.push({ node: item, parentIndex: targetIndex });
        renderFolderView(0);
        return;
      }
      launch(selectedContainer, item.url || '');
    }

    function stepBackInBookmarks() {
      if (targetQuery.trim()) {
        targetQuery = '';
        inputEl.value = '';
        renderFolderView(0);
        return;
      }
      if (folderStack.length > 0) {
        const popped = folderStack.pop();
        renderFolderView(popped ? popped.parentIndex : 0);
        return;
      }
      goBackToContainers();
    }

    // ---- Keyboard ----
    function onKeyDown(e) {
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (e.isComposing || e.keyCode === 229) return;

      const isDown =
        e.key === 'ArrowDown' ||
        (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyN' || e.key.toLowerCase() === 'n')) ||
        (e.key === 'Tab' && !e.shiftKey);

      const isUp =
        e.key === 'ArrowUp' ||
        (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.key.toLowerCase() === 'p')) ||
        (e.key === 'Tab' && e.shiftKey);

      const isEnter = e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey;

      if (interactionMode === 'search') {
        if (isEnter || e.key === 'Escape') {
          e.preventDefault();
          setMode('normal');
          return;
        }
        if (isDown) {
          e.preventDefault();
          if (step === 'containers') updateContainerSelection(containerIndex + 1, true);
          else updateTargetSelection(targetIndex + 1, true);
          return;
        }
        if (isUp) {
          e.preventDefault();
          if (step === 'containers') updateContainerSelection(containerIndex - 1, true);
          else updateTargetSelection(targetIndex - 1, true);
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

      if (!e.ctrlKey && !e.metaKey && !e.altKey && ((!e.shiftKey && (e.code === 'KeyF' || e.key === 'f')) || e.key === '/')) {
        e.preventDefault();
        setMode('search', { selectAll: true });
        return;
      }

      if (step === 'containers') {
        if (isDown || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyJ' || e.key === 'j'))) {
          e.preventDefault();
          updateContainerSelection(containerIndex + 1, true);
          return;
        }
        if (isUp || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || e.key === 'k'))) {
          e.preventDefault();
          updateContainerSelection(containerIndex - 1, true);
          return;
        }
        if (
          isEnter ||
          (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyL' || e.key === 'l')) ||
          (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === 'ArrowRight')
        ) {
          e.preventDefault();
          if (visibleContainers[containerIndex]) {
            chooseContainerAndAdvance(visibleContainers[containerIndex]);
          }
          return;
        }
        if (
          (e.shiftKey && e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) ||
          (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyN' || e.key === 'n'))
        ) {
          e.preventDefault();
          if (visibleContainers[containerIndex]) {
            launch(visibleContainers[containerIndex], '');
          }
          return;
        }
        if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && e.key >= '1' && e.key <= '9') {
          e.preventDefault();
          const chosen = visibleContainers[Number(e.key) - 1];
          if (chosen) {
            chooseContainerAndAdvance(chosen);
          }
          return;
        }
        if (!e.metaKey && !e.ctrlKey) e.preventDefault();
        return;
      }

      // Step 2: Bookmarks & URL
      if (isDown || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyJ' || e.key === 'j'))) {
        e.preventDefault();
        updateTargetSelection(targetIndex + 1, true);
        return;
      }
      if (isUp || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || e.key === 'k'))) {
        e.preventDefault();
        updateTargetSelection(targetIndex - 1, true);
        return;
      }
      if (
        isEnter ||
        (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyL' || e.key === 'l')) ||
        (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === 'ArrowRight')
      ) {
        e.preventDefault();
        if (targetItems[targetIndex]) {
          activateTargetItem(targetItems[targetIndex]);
        }
        return;
      }
      if (
        (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyH' || e.key === 'h')) ||
        (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'ArrowLeft' || e.key === 'Backspace'))
      ) {
        e.preventDefault();
        stepBackInBookmarks();
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyO' || e.key === 'o')) {
        e.preventDefault();
        const cur = targetItems[targetIndex];
        if (cur && cur.url) openInCurrentTab(cur.url);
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

    backPill.addEventListener('click', (e) => {
      e.stopPropagation();
      goBackToContainers();
    });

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
      close();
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

    inputEl.addEventListener('focus', () => {
      if (!destroyed && interactionMode !== 'search') {
        setMode('search', { selectAll: false });
      }
    });

    inputEl.addEventListener('input', () => {
      const val = inputEl.value;
      if (step === 'containers') {
        applyContainerFilter(val);
        return;
      }
      if (searchTimer) clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        searchTimer = null;
        applyTargetSearch(val);
      }, 30);
    });

    modalEl.addEventListener('mouseup', (e) => {
      if (destroyed || interactionMode !== 'normal') return;
      const path = e.composedPath();
      if (path.includes(inputEl) || path.includes(backPill)) return;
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

    syncStepUI();

    api
      .getContainers()
      .then((res) => {
        if (destroyed) return;
        allContainers = Array.isArray(res && res.items) ? res.items : [];
        currentCookieStoreId = (res && res.currentCookieStoreId) || 'firefox-default';
        if (allContainers[0]) selectedContainer = allContainers[0];
        containersSupported = Boolean(!res || res.supported !== false);
        applyContainerFilter(containerQuery);
      })
      .catch(() => {
        if (destroyed) return;
        subEl.textContent = 'Failed to load';
        applyContainerFilter(containerQuery);
      });

    // Preload bookmark tree in the background so Step 2 opens instantaneously.
    ensureBookmarkTreeLoaded();

    withInternalFocus(() => keySink.focus({ preventScroll: true }));
    setTimeout(() => {
      if (!destroyed && interactionMode === 'normal') {
        withInternalFocus(() => keySink.focus({ preventScroll: true }));
      }
    }, 0);

    return {
      focus: () =>
        withInternalFocus(() =>
          interactionMode === 'search' ? inputEl.focus() : keySink.focus({ preventScroll: true })
        ),
      handleKeyDown: onKeyDown,
      handleKeyPass: stopEvent,
      destroy: close
    };
  }

  root.TabPeekContainerPicker = { createContainerPickerController };
})(typeof globalThis !== 'undefined' ? globalThis : self);
