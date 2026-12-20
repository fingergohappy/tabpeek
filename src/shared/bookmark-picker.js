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

    .ts-bp-backdrop {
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
      animation: ts-bp-fade-in 100ms ease-out;
    }

    @keyframes ts-bp-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .ts-bp-modal {
      width: min(860px, 92vw);
      height: min(680px, 84vh);
      display: flex;
      flex-direction: column;
      background: #0f172a;
      border: 1px solid rgba(148, 163, 184, 0.26);
      border-radius: 14px;
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.64), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
      overflow: hidden;
      color: #e5e7eb;
    }

    .ts-bp-popup-root {
      width: 800px;
      height: 600px;
      display: flex;
      flex-direction: column;
      background: #0f172a;
      color: #e5e7eb;
      overflow: hidden;
    }

    .ts-bp-popup-root .ts-bp-modal {
      width: 100%;
      height: 100%;
      border: none;
      border-radius: 0;
      box-shadow: none;
    }

    .ts-bp-modal:focus,
    .ts-bp-popup-root:focus {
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

    .ts-bp-search-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 16px;
      background: #111827;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      flex-shrink: 0;
      transition: border-color 100ms ease;
    }

    .ts-bp-search-bar.is-search {
      border-bottom-color: rgba(96, 165, 250, 0.55);
    }

    .ts-bp-search-icon {
      width: 17px;
      height: 17px;
      color: #fbbf24;
      flex-shrink: 0;
    }

    .ts-bp-mode-badge {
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

    .ts-bp-mode-badge.is-search {
      color: #dbeafe;
      background: rgba(37, 99, 235, 0.38);
      border-color: rgba(96, 165, 250, 0.65);
    }

    .ts-bp-input {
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

    .ts-bp-input::placeholder {
      color: #64748b;
    }

    .ts-bp-count-badge {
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

    .ts-bp-list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 8px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
    }

    .ts-bp-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 9px 12px;
      border-radius: 8px;
      cursor: pointer;
      user-select: none;
      border: 1px solid transparent;
      transition: background-color 80ms ease;
    }

    .ts-bp-row:hover {
      background: rgba(148, 163, 184, 0.08);
    }

    .ts-bp-row.is-selected {
      background: rgba(59, 130, 246, 0.18);
      border-color: rgba(96, 165, 250, 0.42);
    }

    .ts-bp-icon {
      width: 15px;
      height: 15px;
      margin-top: 2px;
      color: #fbbf24;
      flex-shrink: 0;
      opacity: 0.88;
    }

    .ts-bp-main {
      flex: 1;
      min-width: 0;
    }

    .ts-bp-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .ts-bp-title {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 500;
      color: #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-bp-folder {
      font-size: 10px;
      font-weight: 500;
      color: #94a3b8;
      background: rgba(148, 163, 184, 0.12);
      border: 1px solid rgba(148, 163, 184, 0.18);
      border-radius: 5px;
      padding: 1px 6px;
      max-width: 240px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex-shrink: 0;
    }

    .ts-bp-url {
      font-size: 11px;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: 1px;
    }

    mark.ts-bp-hl {
      background: rgba(250, 204, 21, 0.28);
      color: #fef08a;
      border-radius: 3px;
      padding: 0 1px;
    }

    .ts-bp-empty {
      padding: 36px 20px;
      text-align: center;
      color: #64748b;
      font-size: 13px;
    }

    .ts-bp-footer {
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

    .ts-bp-hints {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .ts-bp-hint {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    kbd.ts-bp-kbd {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10px;
      padding: 1px 5px;
      border-radius: 4px;
      color: #cbd5e1;
      background: rgba(148, 163, 184, 0.14);
      border: 1px solid rgba(148, 163, 184, 0.2);
    }
  `;

  function createBookmarkIcon(className) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('class', className);

    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z');
    svg.appendChild(path);

    return svg;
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
      mark.className = 'ts-bp-hl';
      mark.textContent = safeText.slice(range.start, range.end);
      container.appendChild(mark);
      cursor = range.end;
    }
    if (cursor < safeText.length) {
      container.appendChild(document.createTextNode(safeText.slice(cursor)));
    }
  }

  function createBookmarkPickerController({
    container,
    mode = 'overlay',
    onClose,
    onPickContainer,
    api,
    externalKeyboard = false
  }) {
    const styleEl = document.createElement('style');
    styleEl.textContent = PICKER_CSS;
    container.appendChild(styleEl);

    const rootEl = document.createElement('div');
    rootEl.className = mode === 'popup' ? 'ts-bp-popup-root' : 'ts-bp-backdrop';

    const modalEl = document.createElement('div');
    modalEl.className = 'ts-bp-modal';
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

    const searchBar = document.createElement('div');
    searchBar.className = 'ts-bp-search-bar';
    searchBar.appendChild(createBookmarkIcon('ts-bp-search-icon'));

    const modeBadge = document.createElement('span');
    modeBadge.className = 'ts-bp-mode-badge';
    modeBadge.textContent = 'NORMAL';
    searchBar.appendChild(modeBadge);

    const inputEl = document.createElement('input');
    inputEl.type = 'text';
    inputEl.className = 'ts-bp-input';
    inputEl.placeholder = 'Press f to search bookmarks…';
    inputEl.setAttribute('autocomplete', 'off');
    inputEl.setAttribute('spellcheck', 'false');
    searchBar.appendChild(inputEl);

    const countBadge = document.createElement('span');
    countBadge.className = 'ts-bp-count-badge';
    countBadge.textContent = '0 bookmarks';
    searchBar.appendChild(countBadge);
    modalEl.appendChild(searchBar);

    const listEl = document.createElement('div');
    listEl.className = 'ts-bp-list';
    modalEl.appendChild(listEl);

    const isMac = /mac/i.test(
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      navigator.userAgent ||
      ''
    );

    const footerEl = document.createElement('div');
    footerEl.className = 'ts-bp-footer';
    const hintsEl = document.createElement('div');
    hintsEl.className = 'ts-bp-hints';
    footerEl.appendChild(hintsEl);
    modalEl.appendChild(footerEl);

    function renderHints(modeName) {
      hintsEl.textContent = '';
      const hintSpecs = modeName === 'search'
        ? [
            ['Enter / Esc', 'Navigate'],
            [isMac ? '↑↓ ⌃N⌃P' : '↑↓ Ctrl+N/P', 'Move']
          ]
        : [
            ['j/k', 'Move'],
            ['l / Enter', 'New tab'],
            ['o', 'Current tab'],
            ['t / c', 'Container'],
            ['f', 'Search'],
            ['Esc', 'Dismiss']
          ];
      for (const [keyText, label] of hintSpecs) {
        const hint = document.createElement('span');
        hint.className = 'ts-bp-hint';
        const kbd = document.createElement('kbd');
        kbd.className = 'ts-bp-kbd';
        kbd.textContent = keyText;
        const text = document.createElement('span');
        text.textContent = label;
        hint.appendChild(kbd);
        hint.appendChild(text);
        hintsEl.appendChild(hint);
      }
    }

    let destroyed = false;
    let interactionMode = 'normal';
    let internalFocusChange = false;
    let pointerDownInside = false;
    let pointerResetTimer = null;
    let items = [];
    let totalCount = 0;
    let matchedCount = 0;
    let selectedIndex = 0;
    let currentQuery = '';
    let searchSeq = 0;
    let searchTimer = null;
    let opening = false;
    let lastPointerX = null;
    let lastPointerY = null;
    const rowElements = [];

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

    function setMode(nextMode, { selectAll = false } = {}) {
      if (destroyed) return;
      interactionMode = nextMode === 'search' ? 'search' : 'normal';
      const isSearch = interactionMode === 'search';
      searchBar.classList.toggle('is-search', isSearch);
      modeBadge.classList.toggle('is-search', isSearch);
      modeBadge.textContent = isSearch ? 'SEARCH' : 'NORMAL';
      inputEl.placeholder = isSearch
        ? 'Type title, URL, or folder… (Enter / Esc to navigate)'
        : 'Press f to search bookmarks…';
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

    function updateSelection(newIndex, scrollIntoView = true) {
      if (items.length === 0) return;
      const clamped = ((newIndex % items.length) + items.length) % items.length;
      const prevEl = rowElements[selectedIndex];
      if (prevEl) prevEl.classList.remove('is-selected');
      selectedIndex = clamped;
      const nextEl = rowElements[selectedIndex];
      if (nextEl) {
        nextEl.classList.add('is-selected');
        if (scrollIntoView) nextEl.scrollIntoView({ block: 'nearest' });
      }
    }

    function openBookmarkItem(bm, openMode) {
      if (!bm || opening) return;
      opening = true;
      api
        .openBookmark(bm.url, openMode)
        .finally(() => close());
    }

    function pickContainerForBookmark(bm) {
      if (!bm || typeof onPickContainer !== 'function') return;
      onPickContainer(bm);
    }

    function renderList() {
      listEl.textContent = '';
      rowElements.length = 0;

      countBadge.textContent = currentQuery.trim()
        ? `${matchedCount} / ${totalCount} bookmarks`
        : `${totalCount} bookmarks`;

      if (items.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ts-bp-empty';
        empty.textContent = currentQuery.trim()
          ? `No bookmarks match "${currentQuery.trim()}"`
          : 'No bookmarks found';
        listEl.appendChild(empty);
        return;
      }

      const tokens = matcher ? matcher.tokenizeQuery(currentQuery) : [];

      items.forEach((bm, index) => {
        const row = document.createElement('div');
        row.className = 'ts-bp-row';
        if (index === selectedIndex) row.classList.add('is-selected');

        row.appendChild(createBookmarkIcon('ts-bp-icon'));

        const main = document.createElement('div');
        main.className = 'ts-bp-main';

        const titleRow = document.createElement('div');
        titleRow.className = 'ts-bp-title-row';

        const titleEl = document.createElement('div');
        titleEl.className = 'ts-bp-title';
        appendHighlightedText(titleEl, bm.title || bm.url || 'Untitled', tokens);
        titleRow.appendChild(titleEl);

        if (bm.folder) {
          const folderEl = document.createElement('span');
          folderEl.className = 'ts-bp-folder';
          folderEl.title = bm.folder;
          appendHighlightedText(folderEl, bm.folder, tokens);
          titleRow.appendChild(folderEl);
        }

        main.appendChild(titleRow);

        const urlEl = document.createElement('div');
        urlEl.className = 'ts-bp-url';
        appendHighlightedText(urlEl, formatDisplayUrl(bm.url), tokens);
        main.appendChild(urlEl);

        row.appendChild(main);

        row.addEventListener('mousemove', (e) => {
          if (e.clientX === lastPointerX && e.clientY === lastPointerY) return;
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
          if (selectedIndex !== index) {
            updateSelection(index, false);
          }
        });

        row.addEventListener('click', () => openBookmarkItem(bm, 'new_tab'));

        listEl.appendChild(row);
        rowElements.push(row);
      });
    }

    function performSearch(query) {
      currentQuery = query;
      const seq = ++searchSeq;
      return api
        .searchBookmarks(query)
        .then((res) => {
          if (destroyed || seq !== searchSeq) return;
          items = Array.isArray(res && res.results) ? res.results : [];
          totalCount = typeof (res && res.totalCount) === 'number' ? res.totalCount : items.length;
          matchedCount = typeof (res && res.matchedCount) === 'number' ? res.matchedCount : items.length;
          selectedIndex = 0;
          renderList();
        })
        .catch(() => {
          if (destroyed || seq !== searchSeq) return;
          countBadge.textContent = 'Error';
        });
    }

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

      const isEnter = e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey;

      if (interactionMode === 'search') {
        if (isEnter || e.key === 'Escape') {
          e.preventDefault();
          setMode('normal');
          return;
        }
        if (isDown) {
          e.preventDefault();
          updateSelection(selectedIndex + 1, true);
          return;
        }
        if (isUp) {
          e.preventDefault();
          updateSelection(selectedIndex - 1, true);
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

      if (isDown || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyJ' || e.key === 'j'))) {
        e.preventDefault();
        updateSelection(selectedIndex + 1, true);
        return;
      }

      if (isUp || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || e.key === 'k'))) {
        e.preventDefault();
        updateSelection(selectedIndex - 1, true);
        return;
      }

      if (isEnter || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyL' || e.key === 'l'))) {
        e.preventDefault();
        if (items[selectedIndex]) openBookmarkItem(items[selectedIndex], 'new_tab');
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyO' || e.key === 'o')) {
        e.preventDefault();
        if (items[selectedIndex]) openBookmarkItem(items[selectedIndex], 'current');
        return;
      }

      if (
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.shiftKey &&
        (e.code === 'KeyT' || e.key === 't' || e.code === 'KeyC' || e.key === 'c')
      ) {
        e.preventDefault();
        if (items[selectedIndex]) pickContainerForBookmark(items[selectedIndex]);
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
      if (interactionMode !== 'search' && !destroyed) {
        setMode('search', { selectAll: false });
      }
    });

    inputEl.addEventListener('input', () => {
      if (searchTimer) clearTimeout(searchTimer);
      const val = inputEl.value;
      searchTimer = setTimeout(() => {
        searchTimer = null;
        performSearch(val);
      }, 30);
    });

    modalEl.addEventListener('mouseup', (e) => {
      if (destroyed || interactionMode !== 'normal') return;
      if (e.target === inputEl || e.composedPath().includes(inputEl)) return;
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

  root.TabPeekBookmarkPicker = { createBookmarkPickerController };
})(typeof globalThis !== 'undefined' ? globalThis : self);
