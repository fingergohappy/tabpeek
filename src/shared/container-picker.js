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
      align-items: flex-start;
      justify-content: center;
      padding: min(8vh, 64px) 20px 24px;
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
      width: min(460px, 92vw);
      max-height: min(680px, 84vh);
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
      align-items: center;
      justify-content: center;
      background: #0b1220;
      color: #e5e7eb;
    }

    .ts-cp-popup-root .ts-cp-modal {
      width: 480px;
      max-height: 540px;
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

    .ts-cp-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 11px 16px 8px;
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

    .ts-cp-target {
      padding: 6px 16px 8px;
      background: #111827;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      flex-shrink: 0;
    }

    .ts-cp-target-title {
      font-size: 12px;
      font-weight: 500;
      color: #e2e8f0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-target-url {
      font-size: 11px;
      color: #60a5fa;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      opacity: 0.85;
    }

    .ts-cp-search-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px 10px;
      background: #111827;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      flex-shrink: 0;
      transition: border-color 100ms ease;
    }

    .ts-cp-search-bar.is-search {
      border-bottom-color: rgba(96, 165, 250, 0.55);
    }

    .ts-cp-search-icon {
      width: 15px;
      height: 15px;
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
      padding: 8px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
    }

    .ts-cp-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 12px;
      border-radius: 9px;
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
      font-size: 11px;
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
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex-shrink: 0;
      box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.08);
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

    mark.ts-cp-hl {
      background: rgba(250, 204, 21, 0.28);
      color: #fef08a;
      border-radius: 3px;
      padding: 0 1px;
    }

    .ts-cp-current {
      font-size: 10px;
      font-weight: 600;
      color: #6ee7b7;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(52, 211, 153, 0.35);
      border-radius: 999px;
      padding: 1px 7px;
      flex-shrink: 0;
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
      gap: 12px;
      flex-wrap: wrap;
      padding: 9px 14px;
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

  function createSearchIcon() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('class', 'ts-cp-search-icon');

    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', '11');
    circle.setAttribute('cy', '11');
    circle.setAttribute('r', '7');
    svg.appendChild(circle);

    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', 'M20 20l-3.5-3.5');
    svg.appendChild(path);

    return svg;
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
    targetUrl = '',
    targetTitle = '',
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

    const headerEl = document.createElement('div');
    headerEl.className = 'ts-cp-header';
    const titleEl = document.createElement('span');
    titleEl.className = 'ts-cp-title';
    titleEl.textContent = targetUrl ? 'Open in Container' : 'New Tab in Container';
    const subEl = document.createElement('span');
    subEl.className = 'ts-cp-sub';
    subEl.textContent = 'Loading…';
    headerEl.appendChild(titleEl);
    headerEl.appendChild(subEl);
    modalEl.appendChild(headerEl);

    if (targetUrl) {
      const targetBar = document.createElement('div');
      targetBar.className = 'ts-cp-target';
      const targetTitleEl = document.createElement('div');
      targetTitleEl.className = 'ts-cp-target-title';
      targetTitleEl.textContent = targetTitle || targetUrl;
      const targetUrlEl = document.createElement('div');
      targetUrlEl.className = 'ts-cp-target-url';
      targetUrlEl.textContent = targetUrl;
      targetBar.appendChild(targetTitleEl);
      targetBar.appendChild(targetUrlEl);
      modalEl.appendChild(targetBar);
    }

    const searchBar = document.createElement('div');
    searchBar.className = 'ts-cp-search-bar';
    searchBar.appendChild(createSearchIcon());

    const modeBadge = document.createElement('span');
    modeBadge.className = 'ts-cp-mode-badge';
    modeBadge.textContent = 'NORMAL';
    searchBar.appendChild(modeBadge);

    const inputEl = document.createElement('input');
    inputEl.type = 'text';
    inputEl.className = 'ts-cp-input';
    inputEl.placeholder = 'Press f to filter containers…';
    inputEl.setAttribute('autocomplete', 'off');
    inputEl.setAttribute('spellcheck', 'false');
    searchBar.appendChild(inputEl);
    modalEl.appendChild(searchBar);

    const listEl = document.createElement('div');
    listEl.className = 'ts-cp-list';
    modalEl.appendChild(listEl);

    const isMac = /mac/i.test(
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      navigator.userAgent ||
      ''
    );

    const footerEl = document.createElement('div');
    footerEl.className = 'ts-cp-footer';

    function renderHints(modeName) {
      footerEl.textContent = '';
      const hintSpecs = modeName === 'search'
        ? [
            ['Enter / Esc', 'Navigate'],
            [isMac ? '↑↓ ⌃N⌃P' : '↑↓ Ctrl+N/P', 'Move']
          ]
        : [
            ['j/k', 'Move'],
            ['f', 'Search'],
            ['1-9', 'Quick'],
            ['l / Enter', 'Open'],
            ['Esc', 'Cancel']
          ];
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

    modalEl.appendChild(footerEl);

    let destroyed = false;
    let interactionMode = 'normal';
    let internalFocusChange = false;
    let pointerDownInside = false;
    let pointerResetTimer = null;
    let containersSupported = true;
    let allItems = [];
    let filteredItems = [];
    let currentQuery = '';
    let currentCookieStoreId = 'firefox-default';
    let selectedIndex = 0;
    let opening = false;
    let lastPointerX = null;
    let lastPointerY = null;
    const rowElements = [];

    function updateSubLabel() {
      if (!containersSupported) {
        subEl.textContent = 'Containers disabled in Firefox';
        return;
      }
      subEl.textContent = currentQuery.trim()
        ? `${filteredItems.length} / ${allItems.length}`
        : `${allItems.length} options`;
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
        ? 'Type container name… (Enter / Esc to navigate)'
        : 'Press f to filter containers…';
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
      if (filteredItems.length === 0) return;
      const clamped = ((newIndex % filteredItems.length) + filteredItems.length) % filteredItems.length;
      const prevEl = rowElements[selectedIndex];
      if (prevEl) prevEl.classList.remove('is-selected');
      selectedIndex = clamped;
      const nextEl = rowElements[selectedIndex];
      if (nextEl) {
        nextEl.classList.add('is-selected');
        if (scrollIntoView) nextEl.scrollIntoView({ block: 'nearest' });
      }
    }

    function openSelected(item) {
      if (!item || opening) return;
      opening = true;
      api
        .createTabInContainer(item.cookieStoreId, targetUrl)
        .finally(() => {
          if (typeof onPicked === 'function') {
            onPicked(item);
          } else {
            close();
          }
        });
    }

    function applyFilter(query) {
      currentQuery = query;
      const tokens = matcher
        ? matcher.tokenizeQuery(query)
        : query.trim().toLowerCase().split(/\s+/).filter(Boolean);

      if (tokens.length === 0) {
        filteredItems = allItems.slice();
      } else {
        filteredItems = allItems.filter((item) => {
          const nameLower = String(item.name || item.cookieStoreId || '').toLowerCase();
          return tokens.every((token) => nameLower.includes(token));
        });
      }
      selectedIndex = 0;
      updateSubLabel();
      renderList(tokens);
    }

    function renderList(tokens = []) {
      listEl.textContent = '';
      rowElements.length = 0;

      if (filteredItems.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ts-cp-empty';
        empty.textContent = currentQuery.trim()
          ? `No containers match "${currentQuery.trim()}"`
          : 'No containers available';
        listEl.appendChild(empty);
        return;
      }

      filteredItems.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'ts-cp-row';
        if (index === selectedIndex) row.classList.add('is-selected');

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
          if (selectedIndex !== index) {
            updateSelection(index, false);
          }
        });

        row.addEventListener('click', () => openSelected(item));

        listEl.appendChild(row);
        rowElements.push(row);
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
        if (filteredItems[selectedIndex]) openSelected(filteredItems[selectedIndex]);
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        const target = filteredItems[Number(e.key) - 1];
        if (target) openSelected(target);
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
      applyFilter(inputEl.value);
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

    api
      .getContainers()
      .then((res) => {
        if (destroyed) return;
        allItems = Array.isArray(res && res.items) ? res.items : [];
        currentCookieStoreId = (res && res.currentCookieStoreId) || 'firefox-default';
        containersSupported = Boolean(!res || res.supported !== false);
        applyFilter(currentQuery);
      })
      .catch(() => {
        if (destroyed) return;
        subEl.textContent = 'Failed to load';
        renderList([]);
      });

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

  root.TabPeekContainerPicker = { createContainerPickerController };
})(typeof globalThis !== 'undefined' ? globalThis : self);
