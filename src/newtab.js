(function () {
  'use strict';

  const HOST_ID = 'tabpeek-overlay-host';
  const SETTINGS_KEY = 'tabpeekSettings';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MAX_OMNIBOX_ITEMS = 8;
  const MAX_DOCK_TILES = 24;
  const MAX_FOLDER_TABS = 6;

  const MONOGRAM_PALETTES = [
    { bg: 'rgba(56, 139, 253, 0.16)', fg: '#93c5fd', border: 'rgba(96, 165, 250, 0.28)' },
    { bg: 'rgba(212, 175, 114, 0.16)', fg: '#e6c68e', border: 'rgba(212, 175, 114, 0.30)' },
    { bg: 'rgba(16, 185, 129, 0.15)', fg: '#6ee7b7', border: 'rgba(52, 211, 153, 0.26)' },
    { bg: 'rgba(139, 92, 246, 0.16)', fg: '#c4b5fd', border: 'rgba(167, 139, 250, 0.28)' },
    { bg: 'rgba(244, 114, 182, 0.14)', fg: '#f9a8d4', border: 'rgba(244, 114, 182, 0.26)' },
    { bg: 'rgba(45, 212, 191, 0.14)', fg: '#5eead4', border: 'rgba(45, 212, 191, 0.26)' }
  ];

  const matcher = globalThis.TabPeekMatcher;

  let settings = {
    enabled: true,
    triggerKey: 'T',
    newTabEnabled: true,
    newTabTriggerKey: 't',
    historySuggestionsEnabled: true
  };

  let hostEl = null;
  let controller = null;
  let previousFocus = null;

  let currentCookieStoreId = 'firefox-default';
  let bookmarkTree = [];
  let dockRootTabs = [];
  let activeDockTabId = null;
  let activeFolderStack = [];

  let omniboxItems = [];
  let omniboxIndex = 0;
  let omniboxQuery = '';
  let omniboxSeq = 0;
  let omniboxTimer = null;
  let pendingOmniboxPromise = null;

  // DOM refs
  const clockEl = document.getElementById('nt-clock');
  const dateLineEl = document.getElementById('nt-date-line');
  const containerPillEl = document.getElementById('nt-container-pill');
  const containerDotEl = document.getElementById('nt-container-dot');
  const containerNameEl = document.getElementById('nt-container-name');
  const tabsPillEl = document.getElementById('nt-tabs-pill');
  const tabsCountEl = document.getElementById('nt-tabs-count');
  const optionsBtnEl = document.getElementById('nt-options-btn');

  const omniboxWrapEl = document.getElementById('nt-omnibox-wrap');
  const searchInputEl = document.getElementById('nt-search-input');
  const dropdownEl = document.getElementById('nt-dropdown');

  const actionTabsEl = document.getElementById('nt-action-tabs');
  const actionTabsKeyEl = document.getElementById('nt-action-tabs-key');
  const actionTabsSubEl = document.getElementById('nt-action-tabs-sub');
  const actionLauncherEl = document.getElementById('nt-action-launcher');
  const actionLauncherKeyEl = document.getElementById('nt-action-launcher-key');
  const actionLauncherSubEl = document.getElementById('nt-action-launcher-sub');

  const footerTabsKeyEl = document.getElementById('nt-footer-tabs-key');
  const footerLauncherKeyEl = document.getElementById('nt-footer-launcher-key');
  const footerPopupHintEl = document.getElementById('nt-footer-popup-hint');

  const dockSectionEl = document.getElementById('nt-bookmarks-section');
  const folderTabsEl = document.getElementById('nt-folder-tabs');
  const bookmarksGridEl = document.getElementById('nt-bookmarks-grid');

  const isMac = /mac/i.test(
    (navigator.userAgentData && navigator.userAgentData.platform) ||
    navigator.platform ||
    navigator.userAgent ||
    ''
  );

  if (footerPopupHintEl) {
    footerPopupHintEl.textContent = '';
    const kbd = document.createElement('kbd');
    kbd.textContent = isMac ? '⌥T' : 'Alt+T';
    footerPopupHintEl.appendChild(kbd);
    footerPopupHintEl.appendChild(document.createTextNode('Popup'));
  }

  function createSvgIcon(paths, className) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    if (className) svg.setAttribute('class', className);
    for (const spec of paths) {
      const el = document.createElementNS(SVG_NS, spec.tag);
      for (const [k, v] of Object.entries(spec.attrs)) {
        el.setAttribute(k, v);
      }
      svg.appendChild(el);
    }
    return svg;
  }

  function createBookmarkIcon() {
    return createSvgIcon(
      [{ tag: 'path', attrs: { d: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z' } }],
      'nt-dd-icon is-bookmark'
    );
  }

  function createHistoryIcon() {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '9' } },
        { tag: 'path', attrs: { d: 'M12 7v5l3 2' } }
      ],
      'nt-dd-icon is-history'
    );
  }

  function createUrlIcon() {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '9' } },
        { tag: 'path', attrs: { d: 'M3 12h18' } },
        { tag: 'path', attrs: { d: 'M12 3a14 14 0 0 1 0 18' } },
        { tag: 'path', attrs: { d: 'M12 3a14 14 0 0 0 0 18' } }
      ],
      'nt-dd-icon is-url'
    );
  }

  function createWebSearchIcon() {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '11', cy: '11', r: '7' } },
        { tag: 'path', attrs: { d: 'M20 20l-3.5-3.5' } }
      ],
      'nt-dd-icon is-web-search'
    );
  }

  function createFolderIcon() {
    return createSvgIcon([
      {
        tag: 'path',
        attrs: { d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }
      }
    ]);
  }

  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i += 1) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }

  function extractHost(rawUrl) {
    if (!rawUrl) return '';
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.hostname.replace(/^www\./, '');
      }
      return parsed.protocol.replace(/:$/, '');
    } catch {
      return rawUrl;
    }
  }

  function formatDisplayUrl(rawUrl) {
    if (!rawUrl) return '';
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const host = parsed.hostname.replace(/^www\./, '');
        const path = parsed.pathname === '/' ? '' : parsed.pathname;
        return `${host}${path}`;
      }
      return rawUrl;
    } catch {
      return rawUrl;
    }
  }

  function getMonogram(title, host) {
    const source = (host || title || '?').trim();
    const match = source.match(/[a-zA-Z0-9\u4e00-\u9fff]/);
    return match ? match[0].toUpperCase() : '?';
  }

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    if (clockEl) clockEl.textContent = `${hh}:${mm}`;

    const hour = now.getHours();
    let greeting = 'Late night';
    if (hour >= 5 && hour < 12) greeting = 'Good morning';
    else if (hour >= 12 && hour < 18) greeting = 'Good afternoon';
    else if (hour >= 18 && hour < 23) greeting = 'Good evening';

    const dateText = new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    }).format(now);
    if (dateLineEl) dateLineEl.textContent = `${greeting} · ${dateText}`;
  }

  function applyKeyLabels() {
    const tabsKey = settings.triggerKey || 'T';
    const launcherKey = settings.newTabTriggerKey || 't';
    if (actionTabsKeyEl) actionTabsKeyEl.textContent = tabsKey;
    if (actionLauncherKeyEl) actionLauncherKeyEl.textContent = launcherKey;
    if (footerTabsKeyEl) footerTabsKeyEl.textContent = tabsKey;
    if (footerLauncherKeyEl) footerLauncherKeyEl.textContent = launcherKey;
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

  function isToolbarFolder(node) {
    if (!node || node.type !== 'folder') return false;
    if (node.id === 'toolbar_____') return true;
    const title = String(node.title || '').toLowerCase();
    return title.includes('toolbar') || title.includes('工具栏');
  }

  // ---- Overlays ----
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
    refreshTabSummary();
  }

  function mountOverlayHost() {
    previousFocus = document.activeElement;
    hostEl = document.createElement('div');
    hostEl.id = HOST_ID;
    hostEl.style.cssText = 'all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: auto;';
    const shadow = hostEl.attachShadow({ mode: 'open' });
    document.documentElement.appendChild(hostEl);
    return shadow;
  }

  function openContainerLauncher() {
    if (hostEl || !globalThis.TabPeekContainerPicker) return;
    hideDropdown();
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
  }

  function openTabSwitcher() {
    if (hostEl || !globalThis.TabPeekPanel) return;
    hideDropdown();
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
        openContainerLauncher();
      }
    });
  }

  // ---- Navigation helpers ----
  function openTarget(item, { newTab = false } = {}) {
    if (!item) return;
    if (item.type === 'web_search') {
      browser.runtime
        .sendMessage({
          type: 'SEARCH_WEB_IN_CONTAINER',
          query: item.query,
          cookieStoreId: currentCookieStoreId,
          mode: newTab ? 'new_tab' : 'current'
        })
        .catch(() => {});
      return;
    }
    if (!item.url) return;
    if (newTab) {
      browser.runtime
        .sendMessage({
          type: 'CREATE_TAB_IN_CONTAINER',
          cookieStoreId: currentCookieStoreId,
          url: item.url
        })
        .catch(() => {});
    } else {
      browser.runtime
        .sendMessage({
          type: 'OPEN_BOOKMARK',
          url: item.url,
          mode: 'current'
        })
        .catch(() => {});
    }
  }

  // ---- Status summaries ----
  function refreshSettings() {
    return browser.runtime
      .sendMessage({ type: 'GET_SETTINGS' })
      .then((res) => {
        if (!res || typeof res !== 'object') return;
        settings = {
          enabled: typeof res.enabled === 'boolean' ? res.enabled : true,
          triggerKey: typeof res.triggerKey === 'string' && res.triggerKey ? res.triggerKey : 'T',
          newTabEnabled: typeof res.newTabEnabled === 'boolean' ? res.newTabEnabled : true,
          newTabTriggerKey: typeof res.newTabTriggerKey === 'string' && res.newTabTriggerKey ? res.newTabTriggerKey : 't',
          historySuggestionsEnabled: typeof res.historySuggestionsEnabled === 'boolean'
            ? res.historySuggestionsEnabled
            : true
        };
        applyKeyLabels();
      })
      .catch(() => {});
  }

  function refreshContainerSummary() {
    return browser.runtime
      .sendMessage({ type: 'GET_CONTAINERS' })
      .then((res) => {
        if (!res) return;
        const items = Array.isArray(res.items) ? res.items : [];
        currentCookieStoreId = res.currentCookieStoreId || 'firefox-default';
        const current = items.find((c) => c.cookieStoreId === currentCookieStoreId) || items[0];
        if (current) {
          containerDotEl.style.backgroundColor = current.colorCode || '#94a3b8';
          containerNameEl.textContent = current.isDefault ? 'Default' : (current.name || 'Container');
        }
        const customCount = items.filter((c) => !c.isDefault).length;
        if (customCount > 0) {
          actionLauncherSubEl.textContent = `${customCount} containers · Bookmarks & Search`;
        } else {
          actionLauncherSubEl.textContent = 'Bookmarks, URL & default search';
        }
      })
      .catch(() => {});
  }

  function refreshTabSummary() {
    return browser.runtime
      .sendMessage({ type: 'SEARCH_TABS', query: '' })
      .then((res) => {
        if (!res || typeof res.totalCount !== 'number') return;
        const count = res.totalCount;
        tabsCountEl.textContent = `${count} ${count === 1 ? 'tab' : 'tabs'}`;
        actionTabsSubEl.textContent = `${count} open · Full-text & thumbnails`;
      })
      .catch(() => {});
  }

  // ---- Omnibox ----
  function hideDropdown() {
    dropdownEl.hidden = true;
    dropdownEl.textContent = '';
    omniboxItems = [];
    omniboxIndex = 0;
  }

  function updateDropdownHighlight(nextIndex) {
    const rows = dropdownEl.querySelectorAll('.nt-dd-item');
    if (rows.length === 0) return;
    const clamped = ((nextIndex % rows.length) + rows.length) % rows.length;
    if (rows[omniboxIndex]) rows[omniboxIndex].classList.remove('is-selected');
    omniboxIndex = clamped;
    if (rows[omniboxIndex]) {
      rows[omniboxIndex].classList.add('is-selected');
      rows[omniboxIndex].scrollIntoView({ block: 'nearest' });
    }
  }

  function renderDropdown() {
    dropdownEl.textContent = '';
    if (omniboxItems.length === 0) {
      dropdownEl.hidden = true;
      return;
    }

    omniboxItems.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'nt-dd-item';
      if (index === omniboxIndex) row.classList.add('is-selected');

      if (item.type === 'url') {
        row.appendChild(createUrlIcon());
      } else if (item.type === 'web_search') {
        row.appendChild(createWebSearchIcon());
      } else if (item.type === 'history') {
        row.appendChild(createHistoryIcon());
      } else {
        row.appendChild(createBookmarkIcon());
      }

      const main = document.createElement('div');
      main.className = 'nt-dd-main';
      const title = document.createElement('div');
      title.className = 'nt-dd-title';
      title.textContent = item.title || item.url || '';
      main.appendChild(title);

      const subText = item.type === 'web_search'
        ? 'Search with Firefox default engine'
        : (item.folder ? `${formatDisplayUrl(item.url)} · ${item.folder}` : formatDisplayUrl(item.url));
      if (subText) {
        const sub = document.createElement('div');
        sub.className = 'nt-dd-sub';
        sub.textContent = subText;
        main.appendChild(sub);
      }
      row.appendChild(main);

      if (item.type === 'url') {
        const pill = document.createElement('span');
        pill.className = 'nt-dd-pill is-url';
        pill.textContent = 'URL';
        row.appendChild(pill);
      } else if (item.type === 'web_search') {
        const pill = document.createElement('span');
        pill.className = 'nt-dd-pill is-search';
        pill.textContent = 'Search';
        row.appendChild(pill);
      } else if (item.type === 'history') {
        const pill = document.createElement('span');
        pill.className = 'nt-dd-pill is-history';
        pill.textContent = 'History';
        row.appendChild(pill);
      }

      row.addEventListener('mousemove', () => {
        if (omniboxIndex !== index) updateDropdownHighlight(index);
      });

      row.addEventListener('mousedown', (e) => {
        e.preventDefault();
        openTarget(item, { newTab: e.metaKey || e.ctrlKey || e.button === 1 });
      });

      dropdownEl.appendChild(row);
    });

    const footer = document.createElement('div');
    footer.className = 'nt-dd-footer';
    const left = document.createElement('span');
    left.textContent = 'Enter open · ↑↓ select · Esc close';
    const right = document.createElement('span');
    right.textContent = `${isMac ? '⌘' : 'Ctrl'}+Enter new tab`;
    footer.appendChild(left);
    footer.appendChild(right);
    dropdownEl.appendChild(footer);

    dropdownEl.hidden = false;
  }

  function runOmniboxSearch(rawValue) {
    omniboxQuery = rawValue;
    const trimmed = rawValue.trim();
    if (!trimmed) {
      pendingOmniboxPromise = null;
      hideDropdown();
      return Promise.resolve();
    }

    const directUrl = matcher && typeof matcher.parseDirectUrl === 'function'
      ? matcher.parseDirectUrl(trimmed)
      : null;

    const seq = ++omniboxSeq;
    const runPromise = browser.runtime
      .sendMessage({
        type: 'SEARCH_BOOKMARKS',
        query: rawValue,
        includeHistory: Boolean(settings.historySuggestionsEnabled)
      })
      .catch(() => ({ results: [], historyResults: [] }))
      .then((res) => {
        if (seq !== omniboxSeq) return;
        const bmList = Array.isArray(res && res.results) ? res.results : [];
        const hList = settings.historySuggestionsEnabled && Array.isArray(res && res.historyResults)
          ? res.historyResults
          : [];

        const next = [];
        if (directUrl) {
          next.push({ type: 'url', title: `Open ${directUrl}`, url: directUrl });
        }

        const reserveSearch = !directUrl && (bmList.length > 0 || hList.length > 0);
        const itemCap = reserveSearch ? MAX_OMNIBOX_ITEMS - 1 : MAX_OMNIBOX_ITEMS;

        for (const bm of bmList) {
          if (next.length >= itemCap) break;
          next.push({
            type: 'bookmark',
            title: bm.title || bm.url || 'Untitled',
            url: bm.url,
            folder: bm.folder || ''
          });
        }
        for (const h of hList) {
          if (next.length >= itemCap) break;
          next.push({
            type: 'history',
            title: h.title || h.url || 'Untitled',
            url: h.url
          });
        }
        if (!directUrl) {
          next.push({
            type: 'web_search',
            title: `Search "${trimmed}"`,
            query: trimmed,
            url: ''
          });
        }

        omniboxItems = next;
        omniboxIndex = 0;
        renderDropdown();
      })
      .finally(() => {
        if (pendingOmniboxPromise === runPromise) {
          pendingOmniboxPromise = null;
        }
      });

    pendingOmniboxPromise = runPromise;
    return runPromise;
  }

  // ---- Curated Bookmarks Dock ----
  function shortTabLabel(node) {
    if (!node) return 'Bookmarks';
    const raw = String(node.title || 'Folder').trim();
    if (isToolbarFolder(node)) {
      return raw.replace(/^Bookmarks\s+/i, '') || 'Toolbar';
    }
    return raw;
  }

  function buildDockRootTabs(tree) {
    const tabs = [];
    const toolbar = tree.find((n) => isToolbarFolder(n));
    const rootFolder = toolbar || tree.find((n) => n && n.type === 'folder' && Array.isArray(n.children) && n.children.length > 0);

    if (rootFolder) {
      tabs.push({ id: rootFolder.id, label: shortTabLabel(rootFolder), node: rootFolder });
      const subfolders = (rootFolder.children || []).filter(
        (c) => c && c.type === 'folder' && Array.isArray(c.children) && c.children.length > 0
      );
      for (const sf of subfolders) {
        if (tabs.length >= MAX_FOLDER_TABS) break;
        tabs.push({ id: sf.id, label: sf.title || 'Folder', node: sf });
      }
    }

    for (const top of tree) {
      if (tabs.length >= MAX_FOLDER_TABS) break;
      if (!top || top.type !== 'folder' || (rootFolder && top.id === rootFolder.id)) continue;
      if (!Array.isArray(top.children) || top.children.length === 0) continue;
      tabs.push({ id: top.id, label: shortTabLabel(top), node: top });
    }

    return tabs;
  }

  function getActiveDockFolder() {
    if (activeFolderStack.length > 0) {
      return activeFolderStack[activeFolderStack.length - 1];
    }
    const found = dockRootTabs.find((t) => t.id === activeDockTabId);
    return found ? found.node : (dockRootTabs[0] ? dockRootTabs[0].node : null);
  }

  function renderDock() {
    const activeFolder = getActiveDockFolder();
    if (!activeFolder || !Array.isArray(activeFolder.children) || activeFolder.children.length === 0) {
      if (dockRootTabs.length === 0) {
        dockSectionEl.hidden = true;
        return;
      }
    }

    dockSectionEl.hidden = false;
    folderTabsEl.textContent = '';

    if (activeFolderStack.length > 0) {
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'nt-folder-tab is-back';
      backBtn.textContent = '← Back';
      backBtn.addEventListener('click', () => {
        activeFolderStack.pop();
        renderDock();
      });
      folderTabsEl.appendChild(backBtn);

      const currentLabel = document.createElement('span');
      currentLabel.className = 'nt-folder-tab is-active';
      currentLabel.textContent = activeFolder.title || 'Folder';
      folderTabsEl.appendChild(currentLabel);
    } else {
      for (const tab of dockRootTabs) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = tab.id === activeDockTabId ? 'nt-folder-tab is-active' : 'nt-folder-tab';
        btn.textContent = tab.label;
        btn.addEventListener('click', () => {
          activeDockTabId = tab.id;
          activeFolderStack = [];
          renderDock();
        });
        folderTabsEl.appendChild(btn);
      }
    }

    bookmarksGridEl.textContent = '';
    const children = activeFolder && Array.isArray(activeFolder.children)
      ? activeFolder.children.slice(0, MAX_DOCK_TILES)
      : [];

    for (const node of children) {
      if (node.type === 'folder') {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'nt-bm-card is-folder';

        const badge = document.createElement('span');
        badge.className = 'nt-bm-folder-badge';
        badge.appendChild(createFolderIcon());
        card.appendChild(badge);

        const text = document.createElement('span');
        text.className = 'nt-bm-text';
        const title = document.createElement('span');
        title.className = 'nt-bm-title';
        title.textContent = node.title || 'Folder';
        const meta = document.createElement('span');
        meta.className = 'nt-bm-host';
        const count = Number(node.count) || 0;
        meta.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
        text.appendChild(title);
        text.appendChild(meta);
        card.appendChild(text);

        card.addEventListener('click', () => {
          activeFolderStack.push(node);
          renderDock();
        });
        bookmarksGridEl.appendChild(card);
        continue;
      }

      if (node.type === 'bookmark' && node.url) {
        const card = document.createElement('a');
        card.className = 'nt-bm-card';
        card.href = node.url;
        card.title = `${node.title || node.url}\n${node.url}`;

        const host = extractHost(node.url);
        const palette = MONOGRAM_PALETTES[hashString(host || node.url) % MONOGRAM_PALETTES.length];
        const mono = document.createElement('span');
        mono.className = 'nt-bm-monogram';
        mono.textContent = getMonogram(node.title, host);
        mono.style.backgroundColor = palette.bg;
        mono.style.color = palette.fg;
        mono.style.borderColor = palette.border;
        card.appendChild(mono);

        const text = document.createElement('span');
        text.className = 'nt-bm-text';
        const title = document.createElement('span');
        title.className = 'nt-bm-title';
        title.textContent = node.title || host || node.url;
        const hostEl = document.createElement('span');
        hostEl.className = 'nt-bm-host';
        hostEl.textContent = host || node.url;
        text.appendChild(title);
        text.appendChild(hostEl);
        card.appendChild(text);

        card.addEventListener('click', (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) {
            e.preventDefault();
            openTarget({ type: 'bookmark', url: node.url }, { newTab: true });
            return;
          }
          e.preventDefault();
          openTarget({ type: 'bookmark', url: node.url }, { newTab: false });
        });

        card.addEventListener('auxclick', (e) => {
          if (e.button === 1) {
            e.preventDefault();
            openTarget({ type: 'bookmark', url: node.url }, { newTab: true });
          }
        });

        bookmarksGridEl.appendChild(card);
      }
    }
  }

  function loadBookmarksDock() {
    return browser.runtime
      .sendMessage({ type: 'GET_BOOKMARK_TREE' })
      .then((res) => {
        if (!res) return;
        bookmarkTree = Array.isArray(res.tree) ? res.tree : [];
        if (typeof res.historySuggestionsEnabled === 'boolean') {
          settings.historySuggestionsEnabled = res.historySuggestionsEnabled;
        }
        dockRootTabs = buildDockRootTabs(bookmarkTree);
        activeDockTabId = dockRootTabs[0] ? dockRootTabs[0].id : null;
        activeFolderStack = [];
        renderDock();
      })
      .catch(() => {});
  }

  // ---- Events ----
  containerPillEl.addEventListener('click', () => openContainerLauncher());
  actionLauncherEl.addEventListener('click', () => openContainerLauncher());
  tabsPillEl.addEventListener('click', () => openTabSwitcher());
  actionTabsEl.addEventListener('click', () => openTabSwitcher());
  optionsBtnEl.addEventListener('click', () => {
    if (browser.runtime && typeof browser.runtime.openOptionsPage === 'function') {
      browser.runtime.openOptionsPage().catch(() => {});
    }
  });

  searchInputEl.addEventListener('input', () => {
    if (omniboxTimer) clearTimeout(omniboxTimer);
    const val = searchInputEl.value;
    if (!val.trim()) {
      omniboxQuery = '';
      pendingOmniboxPromise = null;
      hideDropdown();
      return;
    }
    omniboxTimer = setTimeout(() => {
      omniboxTimer = null;
      runOmniboxSearch(val);
    }, 25);
  });

  searchInputEl.addEventListener('focus', () => {
    if (searchInputEl.value.trim() && omniboxItems.length === 0) {
      runOmniboxSearch(searchInputEl.value);
    } else if (omniboxItems.length > 0) {
      dropdownEl.hidden = false;
    }
  });

  searchInputEl.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      hideDropdown();
      searchInputEl.blur();
      return;
    }
    if (e.key === 'ArrowDown' || (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyN' || e.key.toLowerCase() === 'n'))) {
      if (omniboxItems.length > 0) {
        e.preventDefault();
        updateDropdownHighlight(omniboxIndex + 1);
      }
      return;
    }
    if (e.key === 'ArrowUp' || (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.key.toLowerCase() === 'p'))) {
      if (omniboxItems.length > 0) {
        e.preventDefault();
        updateDropdownHighlight(omniboxIndex - 1);
      }
      return;
    }
    if (e.key === 'Enter') {
      const rawVal = searchInputEl.value;
      if (!rawVal.trim()) return;
      e.preventDefault();
      const newTab = e.metaKey || e.ctrlKey;
      const launchSelected = () => {
        const chosen = omniboxItems[omniboxIndex] || {
          type: 'web_search',
          query: rawVal.trim(),
          url: ''
        };
        openTarget(chosen, { newTab });
      };
      if (omniboxTimer || rawVal !== omniboxQuery) {
        if (omniboxTimer) {
          clearTimeout(omniboxTimer);
          omniboxTimer = null;
        }
        runOmniboxSearch(rawVal).then(launchSelected);
      } else if (pendingOmniboxPromise) {
        pendingOmniboxPromise.then(launchSelected);
      } else {
        launchSelected();
      }
    }
  });

  document.addEventListener('mousedown', (e) => {
    if (!omniboxWrapEl.contains(e.target)) {
      dropdownEl.hidden = true;
    }
  });

  function onKeyDown(e) {
    if (controller) {
      controller.handleKeyDown(e);
      return;
    }
    if (hostEl) return;
    if (e.isComposing || e.keyCode === 229 || e.repeat) return;

    const active = document.activeElement;
    if (active === searchInputEl || (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable))) {
      return;
    }

    if (matchesKey(e, settings.triggerKey || 'T')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openTabSwitcher();
      return;
    }

    if (matchesKey(e, settings.newTabTriggerKey || 't')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openContainerLauncher();
      return;
    }

    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === '/' || (!e.shiftKey && (e.code === 'KeyF' || e.key === 'f')))) {
      e.preventDefault();
      e.stopImmediatePropagation();
      searchInputEl.focus();
      if (searchInputEl.value) searchInputEl.select();
    }
  }

  function onKeyPass(e) {
    if (controller) {
      controller.handleKeyPass(e);
    }
  }

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyPass, true);
  window.addEventListener('keypress', onKeyPass, true);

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
          historySuggestionsEnabled: typeof next.historySuggestionsEnabled === 'boolean'
            ? next.historySuggestionsEnabled
            : true
        };
        applyKeyLabels();
      }
    });
  }

  // Boot
  updateClock();
  setInterval(updateClock, 5000);
  refreshSettings();
  refreshContainerSummary();
  refreshTabSummary();
  loadBookmarksDock();
})();
