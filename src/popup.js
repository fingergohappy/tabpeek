(function () {
  'use strict';

  const app = document.getElementById('app');
  if (!app || !globalThis.TabPeekPanel) return;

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

  function destroyActive() {
    if (activeController) {
      const prev = activeController;
      activeController = null;
      prev.destroy();
    }
    shadow.textContent = '';
  }

  function showPicker() {
    if (!globalThis.TabPeekContainerPicker) return;
    destroyActive();
    activeController = globalThis.TabPeekContainerPicker.createContainerPickerController({
      container: shadow,
      mode: 'popup',
      api: pickerApi,
      onClose: () => showPanel(),
      onPicked: () => window.close()
    });
  }

  function showPanel() {
    destroyActive();
    activeController = globalThis.TabPeekPanel.createPanelController({
      container: shadow,
      mode: 'popup',
      api: panelApi,
      onClose: () => window.close(),
      onOpenNewTab: () => showPicker()
    });
  }

  browser.runtime
    .sendMessage({ type: 'CONSUME_POPUP_VIEW' })
    .then((res) => {
      if (res && res.view === 'launcher') {
        showPicker();
      } else {
        showPanel();
      }
    })
    .catch(() => showPanel());
})();
