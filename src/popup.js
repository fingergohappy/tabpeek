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
    createTabInContainer: (cookieStoreId, url) =>
      browser.runtime.sendMessage({ type: 'CREATE_TAB_IN_CONTAINER', cookieStoreId, url })
  };

  const bookmarkApi = {
    searchBookmarks: (query) => browser.runtime.sendMessage({ type: 'SEARCH_BOOKMARKS', query }),
    openBookmark: (url, openMode) =>
      browser.runtime.sendMessage({ type: 'OPEN_BOOKMARK', url, mode: openMode })
  };

  function destroyActive() {
    if (activeController) {
      const prev = activeController;
      activeController = null;
      prev.destroy();
    }
    shadow.textContent = '';
  }

  function showPicker({ targetUrl = '', targetTitle = '', onCancelReturn = null } = {}) {
    if (!globalThis.TabPeekContainerPicker) return;
    destroyActive();
    activeController = globalThis.TabPeekContainerPicker.createContainerPickerController({
      container: shadow,
      mode: 'popup',
      targetUrl,
      targetTitle,
      api: pickerApi,
      onClose: () => {
        if (typeof onCancelReturn === 'function') {
          onCancelReturn();
        } else {
          showPanel();
        }
      },
      onPicked: () => window.close()
    });
  }

  function showBookmarks() {
    if (!globalThis.TabPeekBookmarkPicker) return;
    destroyActive();
    activeController = globalThis.TabPeekBookmarkPicker.createBookmarkPickerController({
      container: shadow,
      mode: 'popup',
      api: bookmarkApi,
      onClose: () => window.close(),
      onPickContainer: (bm) =>
        showPicker({
          targetUrl: bm.url,
          targetTitle: bm.title,
          onCancelReturn: () => showBookmarks()
        })
    });
  }

  function showPanel() {
    destroyActive();
    activeController = globalThis.TabPeekPanel.createPanelController({
      container: shadow,
      mode: 'popup',
      api: panelApi,
      onClose: () => window.close(),
      onOpenNewTab: () => showPicker(),
      onOpenBookmarks: () => showBookmarks()
    });
  }

  showPanel();
})();
