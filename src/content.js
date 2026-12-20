(function () {
  'use strict';

  const HOST_ID = 'tabscope-overlay-host';
  const SETTINGS_KEY = 'tabscopeSettings';

  let settings = {
    enabled: true,
    triggerKey: 'T',
    excludedHosts: []
  };

  let hostEl = null;
  let controller = null;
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

  function matchesTriggerKey(e) {
    const trigger = settings.triggerKey || 'T';
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (trigger.length === 1) {
      const isLowerLetter = trigger >= 'a' && trigger <= 'z';
      if (isLowerLetter && e.shiftKey) return false;
      const isUpperLetter = trigger >= 'A' && trigger <= 'Z';
      if (isUpperLetter && !e.shiftKey) return false;
      return e.key === trigger;
    }
    return e.key.toLowerCase() === trigger.toLowerCase();
  }

  function closeOverlay() {
    if (controller) {
      const current = controller;
      controller = null;
      current.destroy();
    }
    if (hostEl) {
      hostEl.remove();
      hostEl = null;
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

  function openOverlay() {
    if (hostEl || !globalThis.TabScopePanel) return;
    if (!document.documentElement) return;

    previousFocus = document.activeElement;

    hostEl = document.createElement('div');
    hostEl.id = HOST_ID;
    hostEl.style.cssText = 'all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: auto;';

    const shadow = hostEl.attachShadow({ mode: 'open' });
    document.documentElement.appendChild(hostEl);

    const api = {
      searchTabs: (query) => browser.runtime.sendMessage({ type: 'SEARCH_TABS', query }),
      getPreview: (tabId) => browser.runtime.sendMessage({ type: 'GET_PREVIEW', tabId }),
      switchTab: (tabId, windowId) => browser.runtime.sendMessage({ type: 'SWITCH_TAB', tabId, windowId }),
      closeTab: (tabId) => browser.runtime.sendMessage({ type: 'CLOSE_TAB', tabId }),
      closeTabs: (tabIds) => browser.runtime.sendMessage({ type: 'CLOSE_TABS', tabIds }),
      moveTabs: (tabIds, direction) => browser.runtime.sendMessage({ type: 'MOVE_TABS', tabIds, direction }),
      togglePinTabs: (tabIds) => browser.runtime.sendMessage({ type: 'TOGGLE_PIN_TABS', tabIds })
    };

    controller = globalThis.TabScopePanel.createPanelController({
      container: shadow,
      mode: 'overlay',
      api,
      externalKeyboard: true,
      onClose: closeOverlay
    });
  }

  function onKeyDown(e) {
    if (controller) {
      controller.handleKeyDown(e);
      return;
    }
    if (hostEl) return;
    if (!settings.enabled) return;
    if (e.isComposing || e.keyCode === 229) return;
    if (e.repeat) return;
    if (!matchesTriggerKey(e)) return;
    if (isHostExcluded()) return;
    if (isEventInEditable(e)) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    openOverlay();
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
    const maxChars = globalThis.TabScopeMatcher ? globalThis.TabScopeMatcher.MAX_CONTENT_CHARS : 40000;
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
          excludedHosts: Array.isArray(next.excludedHosts) ? next.excludedHosts : []
        };
      }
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
