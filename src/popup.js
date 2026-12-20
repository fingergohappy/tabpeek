(function () {
  'use strict';

  const app = document.getElementById('app');
  if (!app || !globalThis.TabScopePanel) return;

  const shadow = app.attachShadow({ mode: 'open' });

  const api = {
    searchTabs: (query) => browser.runtime.sendMessage({ type: 'SEARCH_TABS', query }),
    getPreview: (tabId) => browser.runtime.sendMessage({ type: 'GET_PREVIEW', tabId }),
    switchTab: (tabId, windowId) => browser.runtime.sendMessage({ type: 'SWITCH_TAB', tabId, windowId }),
    closeTab: (tabId) => browser.runtime.sendMessage({ type: 'CLOSE_TAB', tabId }),
    closeTabs: (tabIds) => browser.runtime.sendMessage({ type: 'CLOSE_TABS', tabIds }),
    moveTabs: (tabIds, direction) => browser.runtime.sendMessage({ type: 'MOVE_TABS', tabIds, direction }),
    togglePinTabs: (tabIds) => browser.runtime.sendMessage({ type: 'TOGGLE_PIN_TABS', tabIds })
  };

  globalThis.TabScopePanel.createPanelController({
    container: shadow,
    mode: 'popup',
    api,
    onClose: () => window.close()
  });
})();
