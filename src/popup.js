(function () {
  'use strict';

  const app = document.getElementById('app');
  if (!app || !globalThis.TabScopePanel) return;

  const shadow = app.attachShadow({ mode: 'open' });
  let activeController = null;

  const panelApi = {
    searchTabs: (query) => browser.runtime.sendMessage({ type: 'SEARCH_TABS', query }),
    getPreview: (tabId) => browser.runtime.sendMessage({ type: 'GET_PREVIEW', tabId }),
    switchTab: (tabId, windowId) => browser.runtime.sendMessage({ type: 'SWITCH_TAB', tabId, windowId }),
    closeTab: (tabId) => browser.runtime.sendMessage({ type: 'CLOSE_TAB', tabId }),
    closeTabs: (tabIds) => browser.runtime.sendMessage({ type: 'CLOSE_TABS', tabIds }),
    moveTabs: (tabIds, direction) => browser.runtime.sendMessage({ type: 'MOVE_TABS', tabIds, direction }),
    togglePinTabs: (tabIds) => browser.runtime.sendMessage({ type: 'TOGGLE_PIN_TABS', tabIds })
  };

  const pickerApi = {
    getContainers: () => browser.runtime.sendMessage({ type: 'GET_CONTAINERS' }),
    createTabInContainer: (cookieStoreId) =>
      browser.runtime.sendMessage({ type: 'CREATE_TAB_IN_CONTAINER', cookieStoreId })
  };

  function clearShadow() {
    shadow.textContent = '';
  }

  function showPicker() {
    if (!globalThis.TabScopeContainerPicker) return;
    if (activeController) {
      const prev = activeController;
      activeController = null;
      prev.destroy();
    }
    clearShadow();
    activeController = globalThis.TabScopeContainerPicker.createContainerPickerController({
      container: shadow,
      mode: 'popup',
      api: pickerApi,
      onClose: () => showPanel(),
      onPicked: () => window.close()
    });
  }

  function showPanel() {
    if (activeController) {
      const prev = activeController;
      activeController = null;
      prev.destroy();
    }
    clearShadow();
    activeController = globalThis.TabScopePanel.createPanelController({
      container: shadow,
      mode: 'popup',
      api: panelApi,
      onClose: () => window.close(),
      onOpenNewTab: () => showPicker()
    });
  }

  showPanel();
})();
