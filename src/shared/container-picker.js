(function (root) {
  'use strict';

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
      padding: min(14vh, 110px) 20px 24px;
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
      width: min(440px, 92vw);
      max-height: min(500px, 80vh);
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
      width: 460px;
      max-height: 520px;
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
      padding: 13px 16px;
      background: #111827;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      flex-shrink: 0;
    }

    .ts-cp-title {
      font-size: 14px;
      font-weight: 600;
      color: #f8fafc;
    }

    .ts-cp-sub {
      font-size: 11px;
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

    // Hidden non-readonly input so Vimium yields single-key shortcuts.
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
    titleEl.textContent = 'New Tab in Container';
    const subEl = document.createElement('span');
    subEl.className = 'ts-cp-sub';
    subEl.textContent = 'Pick identity';
    headerEl.appendChild(titleEl);
    headerEl.appendChild(subEl);
    modalEl.appendChild(headerEl);

    const listEl = document.createElement('div');
    listEl.className = 'ts-cp-list';
    modalEl.appendChild(listEl);

    const footerEl = document.createElement('div');
    footerEl.className = 'ts-cp-footer';
    const hintSpecs = [
      ['j/k ↑↓', 'Move'],
      ['1-9', 'Quick open'],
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
    modalEl.appendChild(footerEl);

    let destroyed = false;
    let items = [];
    let currentCookieStoreId = 'firefox-default';
    let selectedIndex = 0;
    let opening = false;
    let lastPointerX = null;
    let lastPointerY = null;
    const rowElements = [];

    function close() {
      if (destroyed) return;
      destroyed = true;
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

    function openSelected(item) {
      if (!item || opening) return;
      opening = true;
      api
        .createTabInContainer(item.cookieStoreId)
        .finally(() => {
          if (typeof onPicked === 'function') {
            onPicked(item);
          } else {
            close();
          }
        });
    }

    function renderList() {
      listEl.textContent = '';
      rowElements.length = 0;

      if (items.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ts-cp-empty';
        empty.textContent = 'No containers available';
        listEl.appendChild(empty);
        return;
      }

      items.forEach((item, index) => {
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
        nameEl.textContent = item.name || item.cookieStoreId;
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

      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }

      const isDown =
        e.key === 'ArrowDown' ||
        (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyN' || e.key.toLowerCase() === 'n')) ||
        (e.key === 'Tab' && !e.shiftKey) ||
        (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyJ' || e.key === 'j'));

      if (isDown) {
        e.preventDefault();
        updateSelection(selectedIndex + 1, true);
        return;
      }

      const isUp =
        e.key === 'ArrowUp' ||
        (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.key.toLowerCase() === 'p')) ||
        (e.key === 'Tab' && e.shiftKey) ||
        (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || e.key === 'k'));

      if (isUp) {
        e.preventDefault();
        updateSelection(selectedIndex - 1, true);
        return;
      }

      const isEnter = e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (isEnter || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyL' || e.key === 'l'))) {
        e.preventDefault();
        if (items[selectedIndex]) openSelected(items[selectedIndex]);
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        const target = items[Number(e.key) - 1];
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

    if (!externalKeyboard) {
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('keyup', stopEvent, true);
      window.addEventListener('keypress', stopEvent, true);
    }

    modalEl.addEventListener('mouseup', () => {
      if (destroyed) return;
      setTimeout(() => {
        if (!destroyed) keySink.focus({ preventScroll: true });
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

    api
      .getContainers()
      .then((res) => {
        if (destroyed) return;
        items = Array.isArray(res && res.items) ? res.items : [];
        currentCookieStoreId = (res && res.currentCookieStoreId) || 'firefox-default';
        selectedIndex = 0;
        subEl.textContent = res && res.supported
          ? `${items.length} options`
          : 'Containers disabled in Firefox';
        renderList();
      })
      .catch(() => {
        if (destroyed) return;
        subEl.textContent = 'Failed to load';
        renderList();
      });

    keySink.focus({ preventScroll: true });
    setTimeout(() => {
      if (!destroyed) keySink.focus({ preventScroll: true });
    }, 0);

    return {
      focus: () => keySink.focus({ preventScroll: true }),
      handleKeyDown: onKeyDown,
      handleKeyPass: stopEvent,
      destroy: close
    };
  }

  root.TabScopeContainerPicker = { createContainerPickerController };
})(typeof globalThis !== 'undefined' ? globalThis : self);
