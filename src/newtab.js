(function () {
  'use strict';

  const HOST_ID = 'tabpeek-overlay-host';
  const SETTINGS_KEY = 'tabpeekSettings';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MAX_OMNIBOX_ITEMS = 8;
  const DEFAULT_DOCK_BOOKMARKS = 16;
  const MAX_FOLDER_TABS = 6;
  const STRIP_SUBDOMAIN_RE = /^(?:www|m|app|console|dash|docs|mail|portal|admin|sit|uat|dev)\./i;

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
  let activeView = null;
  let previousFocus = null;

  let currentCookieStoreId = 'firefox-default';
  let bookmarkTree = [];
  let dockRootTabs = [];
  let activeDockTabId = null;
  let activeFolderStack = [];
  let showAllBookmarks = false;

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
  const actionLauncherEl = document.getElementById('nt-action-launcher');
  const actionLauncherKeyEl = document.getElementById('nt-action-launcher-key');
  const footerEl = document.getElementById('nt-footer');

  const dockSectionEl = document.getElementById('nt-bookmarks-section');
  const folderTabsEl = document.getElementById('nt-folder-tabs');
  const dockMoreEl = document.getElementById('nt-dock-more');
  const subfolderBarEl = document.getElementById('nt-subfolder-bar');
  const bookmarksGridEl = document.getElementById('nt-bookmarks-grid');

  const isMac = /mac/i.test(
    (navigator.userAgentData && navigator.userAgentData.platform) ||
    navigator.platform ||
    navigator.userAgent ||
    ''
  );

  function createSvgIcon(paths, className) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.75');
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

  function createBookmarkIcon(className = 'nt-dd-icon') {
    return createSvgIcon(
      [{ tag: 'path', attrs: { d: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z' } }],
      className
    );
  }

  function createHistoryIcon() {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '9' } },
        { tag: 'path', attrs: { d: 'M12 7v5l3 2' } }
      ],
      'nt-dd-icon'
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
      'nt-dd-icon'
    );
  }

  function createWebSearchIcon() {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '11', cy: '11', r: '7' } },
        { tag: 'path', attrs: { d: 'M20 20l-3.5-3.5' } }
      ],
      'nt-dd-icon'
    );
  }

  function createFolderIcon(className = 'nt-folder-chip-icon') {
    return createSvgIcon(
      [
        {
          tag: 'path',
          attrs: { d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }
        }
      ],
      className
    );
  }

  function getSmartMonogram(title, host) {
    const cleanHost = String(host || '').replace(STRIP_SUBDOMAIN_RE, '');
    const fromHost = cleanHost.match(/[a-zA-Z0-9\u4e00-\u9fff]/);
    if (fromHost) return fromHost[0].toUpperCase();
    const fromTitle = String(title || '').match(/[a-zA-Z0-9\u4e00-\u9fff]/);
    return fromTitle ? fromTitle[0].toUpperCase() : '?';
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

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    if (clockEl) clockEl.textContent = `${hh}:${mm}`;

    const dateText = new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    }).format(now);
    if (dateLineEl) dateLineEl.textContent = dateText;
  }

  function formatShortcutLabel(shortcut) {
    if (!shortcut) return '';
    if (!isMac) return shortcut;
    return shortcut
      .replace(/MacCtrl\+/g, '⌃')
      .replace(/Command\+/g, '⌘')
      .replace(/Alt\+/g, '⌥')
      .replace(/Shift\+/g, '⇧');
  }

  function applyKeyLabels() {
    const tabsKey = settings.triggerKey || 'T';
    const launcherKey = settings.newTabTriggerKey || 't';
    if (actionTabsKeyEl) actionTabsKeyEl.textContent = tabsKey;
    if (actionLauncherKeyEl) actionLauncherKeyEl.textContent = launcherKey;
    const defaultGlobal = isMac ? '⌃S' : 'Alt+S';
    const renderFooter = (globalLabel) => {
      if (!footerEl) return;
      footerEl.textContent = globalLabel
        ? `${tabsKey} tabs · ${launcherKey} containers · / search · ${globalLabel} global`
        : `${tabsKey} tabs · ${launcherKey} containers · / search`;
    };
    renderFooter(defaultGlobal);
    if (browser.commands && typeof browser.commands.getAll === 'function') {
      browser.commands
        .getAll()
        .then((cmds) => {
          const switcherCmd = Array.isArray(cmds)
            ? cmds.find((c) => c && c.name === 'open-tab-switcher')
            : null;
          if (switcherCmd && typeof switcherCmd.shortcut === 'string') {
            renderFooter(formatShortcutLabel(switcherCmd.shortcut));
          }
        })
        .catch(() => {});
    }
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
    activeView = 'launcher';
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
    activeView = 'switcher';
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
          containerDotEl.style.backgroundColor = current.colorCode || '#71717a';
          containerNameEl.textContent = current.isDefault ? 'Default' : (current.name || 'Container');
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
        ? 'Default search engine'
        : (item.folder ? `${formatDisplayUrl(item.url)} · ${item.folder}` : formatDisplayUrl(item.url));
      if (subText) {
        const sub = document.createElement('div');
        sub.className = 'nt-dd-sub';
        sub.textContent = subText;
        main.appendChild(sub);
      }
      row.appendChild(main);

      if (item.type === 'url' || item.type === 'web_search' || item.type === 'history') {
        const pill = document.createElement('span');
        pill.className = 'nt-dd-pill';
        pill.textContent = item.type === 'url' ? 'URL' : (item.type === 'web_search' ? 'Search' : 'History');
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

  // ---- Understated Bookmarks Index ----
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
    const toolbar = tree.find((n) => isToolbarFolder(n) && Array.isArray(n.children) && n.children.length > 0);
    if (toolbar) {
      tabs.push({ id: toolbar.id, label: shortTabLabel(toolbar), node: toolbar });
    }
    for (const top of tree) {
      if (tabs.length >= MAX_FOLDER_TABS) break;
      if (!top || top.type !== 'folder' || (toolbar && top.id === toolbar.id)) continue;
      if (!Array.isArray(top.children) || top.children.length === 0) continue;
      tabs.push({ id: top.id, label: shortTabLabel(top), node: top });
    }
    return tabs;
  }

  function getActiveDockRoot() {
    return dockRootTabs.find((t) => t.id === activeDockTabId) || dockRootTabs[0] || null;
  }

  function getActiveDockFolder() {
    if (activeFolderStack.length > 0) {
      return activeFolderStack[activeFolderStack.length - 1];
    }
    const root = getActiveDockRoot();
    return root ? root.node : null;
  }

  function renderDock() {
    const activeRoot = getActiveDockRoot();
    const activeFolder = getActiveDockFolder();
    if (!activeFolder || dockRootTabs.length === 0) {
      dockSectionEl.hidden = true;
      return;
    }

    dockSectionEl.hidden = false;
    folderTabsEl.textContent = '';

    if (activeFolderStack.length > 0 && activeRoot) {
      const rootBtn = document.createElement('button');
      rootBtn.type = 'button';
      rootBtn.className = 'nt-folder-tab';
      rootBtn.textContent = activeRoot.label;
      rootBtn.addEventListener('click', () => {
        activeFolderStack = [];
        showAllBookmarks = false;
        renderDock();
      });
      folderTabsEl.appendChild(rootBtn);

      activeFolderStack.forEach((folderNode, i) => {
        const sep = document.createElement('span');
        sep.className = 'nt-crumb-sep';
        sep.textContent = '›';
        folderTabsEl.appendChild(sep);

        const isLast = i === activeFolderStack.length - 1;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isLast ? 'nt-folder-tab is-active' : 'nt-folder-tab';
        btn.textContent = folderNode.title || 'Folder';
        if (!isLast) {
          btn.addEventListener('click', () => {
            activeFolderStack = activeFolderStack.slice(0, i + 1);
            showAllBookmarks = false;
            renderDock();
          });
        }
        folderTabsEl.appendChild(btn);
      });
    } else {
      for (const tab of dockRootTabs) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = tab.id === activeDockTabId ? 'nt-folder-tab is-active' : 'nt-folder-tab';
        btn.textContent = tab.label;
        btn.addEventListener('click', () => {
          activeDockTabId = tab.id;
          activeFolderStack = [];
          showAllBookmarks = false;
          renderDock();
        });
        folderTabsEl.appendChild(btn);
      }
    }

    const rawChildren = Array.isArray(activeFolder.children) ? activeFolder.children : [];
    const subfolders = rawChildren.filter((n) => n && n.type === 'folder');
    const bookmarks = rawChildren.filter((n) => n && n.type === 'bookmark' && n.url);

    // Subfolder chip strip
    subfolderBarEl.textContent = '';
    if (subfolders.length === 0) {
      subfolderBarEl.hidden = true;
    } else {
      subfolderBarEl.hidden = false;
      for (const folder of subfolders) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'nt-folder-chip';
        chip.appendChild(createFolderIcon('nt-folder-chip-icon'));

        const name = document.createElement('span');
        name.className = 'nt-folder-chip-name';
        name.textContent = folder.title || 'Folder';
        chip.appendChild(name);

        const count = Number(folder.count) || 0;
        if (count > 0) {
          const countEl = document.createElement('span');
          countEl.className = 'nt-folder-chip-count';
          countEl.textContent = String(count);
          chip.appendChild(countEl);
        }

        chip.addEventListener('click', () => {
          activeFolderStack.push(folder);
          showAllBookmarks = false;
          renderDock();
        });
        subfolderBarEl.appendChild(chip);
      }
    }

    // Show all / Show less toggle
    if (bookmarks.length > DEFAULT_DOCK_BOOKMARKS) {
      dockMoreEl.hidden = false;
      dockMoreEl.textContent = showAllBookmarks ? 'Show less' : `Show all (${bookmarks.length})`;
    } else {
      dockMoreEl.hidden = true;
    }

    // 4-column matte bookmark tile grid
    bookmarksGridEl.textContent = '';
    if (bookmarks.length === 0) {
      bookmarksGridEl.hidden = true;
      return;
    }
    bookmarksGridEl.hidden = false;
    const visibleBookmarks = showAllBookmarks
      ? bookmarks
      : bookmarks.slice(0, DEFAULT_DOCK_BOOKMARKS);

    for (const node of visibleBookmarks) {
      const card = document.createElement('a');
      card.className = 'nt-bm-card';
      card.href = node.url;
      card.title = `${node.title || node.url}\n${node.url}`;

      const host = extractHost(node.url);
      const badge = document.createElement('span');
      badge.className = 'nt-bm-badge';
      badge.textContent = getSmartMonogram(node.title, host);
      card.appendChild(badge);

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
        showAllBookmarks = false;
        renderDock();
      })
      .catch(() => {});
  }

  // ---- Events ----
  dockMoreEl.addEventListener('click', () => {
    showAllBookmarks = !showAllBookmarks;
    renderDock();
  });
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
        openContainerLauncher();
      } else {
        openTabSwitcher();
      }
      return Promise.resolve({ ok: true, toggled: 'opened' });
    });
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
  applyKeyLabels();
  updateClock();
  setInterval(updateClock, 5000);
  refreshSettings();
  refreshContainerSummary();
  refreshTabSummary();
  loadBookmarksDock();
})();
