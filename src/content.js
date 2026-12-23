(function () {
  'use strict';

  const HOST_ID = 'tabpeek-overlay-host';
  const SETTINGS_KEY = 'tabpeekSettings';

  let settings = {
    enabled: true,
    triggerKey: 'T',
    newTabEnabled: true,
    newTabTriggerKey: 't',
    excludedHosts: []
  };

  let hostEl = null;
  let controller = null;
  let activeView = null;
  let previousFocus = null;
  let lastIndexedSignature = '';
  let loadIndexTimer = null;

  function loadSettings() {
    browser.runtime
      .sendMessage({ type: 'GET_SETTINGS' })
      .then((res) => {
        if (res && typeof res === 'object') {
          settings = {
            enabled: typeof res.enabled === 'boolean' ? res.enabled : true,
            triggerKey: typeof res.triggerKey === 'string' && res.triggerKey ? res.triggerKey : 'T',
            newTabEnabled: typeof res.newTabEnabled === 'boolean' ? res.newTabEnabled : true,
            newTabTriggerKey: typeof res.newTabTriggerKey === 'string' && res.newTabTriggerKey ? res.newTabTriggerKey : 't',
            excludedHosts: Array.isArray(res.excludedHosts) ? res.excludedHosts : []
          };
        }
      })
      .catch(() => {});
  }

  function isHostExcluded() {
    const host = (window.location.hostname || '').toLowerCase();
    if (!host || !Array.isArray(settings.excludedHosts)) return false;
    return settings.excludedHosts.some((pattern) => {
      const clean = String(pattern || '').trim().toLowerCase();
      if (!clean) return false;
      return host === clean || host.endsWith(`.${clean}`);
    });
  }

  function isEditableElement(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    const contentEditableAttr = el.getAttribute && el.getAttribute('contenteditable');
    if (contentEditableAttr === '' || contentEditableAttr === 'true') return true;
    const role = el.getAttribute && el.getAttribute('role');
    if (role === 'textbox' || role === 'searchbox' || role === 'combobox') return true;
    return false;
  }

  function isEventInEditable(e) {
    if (typeof e.composedPath === 'function') {
      const path = e.composedPath();
      for (const node of path) {
        if (isEditableElement(node)) return true;
      }
    }
    let active = document.activeElement;
    while (active) {
      if (isEditableElement(active)) return true;
      if (active.shadowRoot && active.shadowRoot.activeElement) {
        active = active.shadowRoot.activeElement;
      } else {
        break;
      }
    }
    return false;
  }

  function matchesKey(e, targetKey) {
    if (!targetKey) return false;
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (targetKey.length === 1) {
      const isLowerLetter = targetKey >= 'a' && targetKey <= 'z';
      if (isLowerLetter && e.shiftKey) return false;
      const isUpperLetter = targetKey >= 'A' && targetKey <= 'Z';
      if (isUpperLetter && !e.shiftKey) return false;
      return e.key === targetKey;
    }
    return e.key.toLowerCase() === targetKey.toLowerCase();
  }

  function closeOverlay() {
    activeView = null;
    if (controller) {
      const current = controller;
      controller = null;
      current.destroy();
    }
    if (hostEl) {
      if (hostEl.open && typeof hostEl.close === 'function') {
        try {
          hostEl.close();
        } catch {
          // Ignore dialog close errors.
        }
      }
      hostEl.remove();
      hostEl = null;
      browser.runtime.sendMessage({ type: 'WARM_PREVIEW' }).catch(() => {});
    }
    if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
      try {
        previousFocus.focus({ preventScroll: true });
      } catch {
        // Ignore focus restore errors.
      }
    }
    previousFocus = null;
  }

  function mountOverlayHost() {
    previousFocus = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.id = HOST_ID;
    dialog.style.cssText = [
      'all: initial',
      'display: block',
      'position: fixed',
      'inset: 0',
      'width: 100vw',
      'height: 100vh',
      'max-width: none',
      'max-height: none',
      'margin: 0',
      'padding: 0',
      'border: none',
      'background: transparent',
      'overflow: visible',
      'z-index: 2147483647',
      'pointer-events: auto'
    ].join('; ') + ';';

    const backdropStyle = document.createElement('style');
    backdropStyle.textContent = `#${HOST_ID}::backdrop { background: transparent; }`;
    dialog.appendChild(backdropStyle);

    const shadowMount = document.createElement('div');
    shadowMount.style.cssText = 'all: initial; display: block; width: 100%; height: 100%;';
    dialog.appendChild(shadowMount);
    const shadow = shadowMount.attachShadow({ mode: 'open' });

    // Let TabPeek controllers handle Escape (Search -> Normal, Clear marks -> Close).
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
    });

    hostEl = dialog;
    document.documentElement.appendChild(dialog);
    if (typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch {
        // Fallback to non-modal display if showModal is unavailable.
      }
    }
    return shadow;
  }

  function openContainerPicker() {
    if (hostEl || !globalThis.TabPeekContainerPicker) return;
    if (!document.documentElement) return;

    const shadow = mountOverlayHost();
    const api = {
      getContainers: () => browser.runtime.sendMessage({ type: 'GET_CONTAINERS' }),
      getBookmarkTree: () => browser.runtime.sendMessage({ type: 'GET_BOOKMARK_TREE' }),
      searchBookmarks: (query, includeHistory) =>
        browser.runtime.sendMessage({ type: 'SEARCH_BOOKMARKS', query, includeHistory }),
      setHistorySuggestions: (enabled) =>
        browser.runtime.sendMessage({ type: 'SET_HISTORY_SUGGESTIONS', enabled }),
      openBookmark: (url, openMode) =>
        browser.runtime.sendMessage({ type: 'OPEN_BOOKMARK', url, mode: openMode }),
      createTabInContainer: (cookieStoreId, url) =>
        browser.runtime.sendMessage({ type: 'CREATE_TAB_IN_CONTAINER', cookieStoreId, url }),
      searchWebInContainer: (query, cookieStoreId, openMode) =>
        browser.runtime.sendMessage({
          type: 'SEARCH_WEB_IN_CONTAINER',
          query,
          cookieStoreId,
          mode: openMode
        })
    };

    controller = globalThis.TabPeekContainerPicker.createContainerPickerController({
      container: shadow,
      mode: 'overlay',
      api,
      externalKeyboard: true,
      onClose: closeOverlay,
      onPicked: closeOverlay
    });
    activeView = 'launcher';
  }

  function openOverlay() {
    if (hostEl || !globalThis.TabPeekPanel) return;
    if (!document.documentElement) return;

    const shadow = mountOverlayHost();

    const api = {
      searchTabs: (query) => browser.runtime.sendMessage({ type: 'SEARCH_TABS', query }),
      getPreview: (tabId) => browser.runtime.sendMessage({ type: 'GET_PREVIEW', tabId }),
      switchTab: (tabId, windowId) => browser.runtime.sendMessage({ type: 'SWITCH_TAB', tabId, windowId }),
      closeTab: (tabId) => browser.runtime.sendMessage({ type: 'CLOSE_TAB', tabId }),
      closeTabs: (tabIds) => browser.runtime.sendMessage({ type: 'CLOSE_TABS', tabIds }),
      moveTabs: (tabIds, direction) => browser.runtime.sendMessage({ type: 'MOVE_TABS', tabIds, direction }),
      togglePinTabs: (tabIds) => browser.runtime.sendMessage({ type: 'TOGGLE_PIN_TABS', tabIds })
    };

    controller = globalThis.TabPeekPanel.createPanelController({
      container: shadow,
      mode: 'overlay',
      api,
      externalKeyboard: true,
      onClose: closeOverlay,
      onOpenNewTab: () => {
        closeOverlay();
        openContainerPicker();
      }
    });
    activeView = 'switcher';
  }

  function onKeyDown(e) {
    if (controller) {
      controller.handleKeyDown(e);
      return;
    }
    if (hostEl) return;
    if (e.isComposing || e.keyCode === 229) return;
    if (e.repeat) return;
    if (isHostExcluded()) return;
    if (isEventInEditable(e)) return;

    if (settings.enabled && matchesKey(e, settings.triggerKey || 'T')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openOverlay();
      return;
    }

    if (settings.newTabEnabled && matchesKey(e, settings.newTabTriggerKey || 't')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openContainerPicker();
    }
  }

  function onKeyPass(e) {
    if (controller) {
      controller.handleKeyPass(e);
    }
  }

  function sendPageContent() {
    if (!document.body) return;
    const raw = document.body.innerText || '';
    const trimmed = raw.trim();
    if (!trimmed) return;
    const maxChars = globalThis.TabPeekMatcher ? globalThis.TabPeekMatcher.MAX_CONTENT_CHARS : 40000;
    const sample = trimmed.slice(0, maxChars);
    const sig = `${window.location.href}|${sample.length}|${sample.slice(0, 120)}|${sample.slice(-120)}`;
    if (sig === lastIndexedSignature) return;
    lastIndexedSignature = sig;

    browser.runtime
      .sendMessage({
        type: 'INDEX_CONTENT',
        url: window.location.href,
        text: sample
      })
      .catch(() => {});
  }

  loadSettings();

  if (browser.storage && browser.storage.onChanged) {
    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local' || !changes[SETTINGS_KEY]) return;
      const next = changes[SETTINGS_KEY].newValue;
      if (next && typeof next === 'object') {
        settings = {
          enabled: typeof next.enabled === 'boolean' ? next.enabled : true,
          triggerKey: typeof next.triggerKey === 'string' && next.triggerKey ? next.triggerKey : 'T',
          newTabEnabled: typeof next.newTabEnabled === 'boolean' ? next.newTabEnabled : true,
          newTabTriggerKey: typeof next.newTabTriggerKey === 'string' && next.newTabTriggerKey ? next.newTabTriggerKey : 't',
          excludedHosts: Array.isArray(next.excludedHosts) ? next.excludedHosts : []
        };
      }
    });
  }

  if (browser.runtime && browser.runtime.onMessage) {
    browser.runtime.onMessage.addListener((message) => {
      if (!message || message.type !== 'OPEN_OVERLAY') return undefined;
      const view = message.view === 'launcher' ? 'launcher' : 'switcher';
      if (controller && activeView === view) {
        closeOverlay();
        return Promise.resolve({ ok: true, toggled: 'closed' });
      }
      if (controller) {
        closeOverlay();
      }
      if (view === 'launcher') {
        openContainerPicker();
      } else {
        openOverlay();
      }
      return Promise.resolve({ ok: true, toggled: 'opened' });
    });
  }

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyPass, true);
  window.addEventListener('keypress', onKeyPass, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      sendPageContent();
    }, { once: true });
  } else {
    sendPageContent();
  }

  window.addEventListener('load', () => {
    if (loadIndexTimer) clearTimeout(loadIndexTimer);
    loadIndexTimer = setTimeout(() => {
      loadIndexTimer = null;
      sendPageContent();
    }, 1200);
  }, { once: true });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      sendPageContent();
    }
  });
})();
