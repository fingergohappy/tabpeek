(function () {
  'use strict';

  const matcher = globalThis.TabPeekMatcher;

  const SETTINGS_KEY = 'tabpeekSettings';
  const SESSION_INDEX_KEY = 'contentIndex';
  const DEFAULT_SETTINGS = {
    enabled: true,
    triggerKey: 'T',
    newTabEnabled: true,
    newTabTriggerKey: 't',
    historySuggestionsEnabled: true,
    customNewTabEnabled: false,
    excludedHosts: []
  };

  const MAX_SESSION_CONTENT_CHARS = 25000;
  const MAX_SESSION_ENTRIES = 150;
  const MAX_PREVIEW_ENTRIES = 40;
  const PREVIEW_TTL_MS = 30000;
  const BACKFILL_BATCH_SIZE = 5;

  const RESTRICTED_PREFIXES = [
    'about:',
    'moz-extension:',
    'chrome:',
    'resource:',
    'view-source:',
    'data:',
    'blob:',
    'javascript:'
  ];

  const RESTRICTED_HOSTS = [
    'addons.mozilla.org',
    'accounts-static.cdn.mozilla.net',
    'accounts.firefox.com',
    'addons.cdn.mozilla.net',
    'content.cdn.mozilla.net',
    'discovery.addons.mozilla.org',
    'oauth.accounts.firefox.com',
    'profile.accounts.firefox.com',
    'support.mozilla.org',
    'sync.services.mozilla.com'
  ];

  /** @type {Map<number, { text: string, url: string, updatedAt: number }>} */
  const contentIndex = new Map();
  /** @type {Map<number, { dataUrl: string, url: string, capturedAt: number }>} */
  const previewCache = new Map();
  /** @type {Set<number>} */
  const pendingBackfill = new Set();

  /** @type {Array<object> | null} */
  let bookmarkTreeCache = null;
  /** @type {Array<{ id: string, title: string, url: string, folder: string, dateAdded: number }> | null} */
  let bookmarksCache = null;
  /** @type {{ items: Array<object>, fetchedAt: number } | null} */
  let historyCache = null;
  const HISTORY_CACHE_TTL_MS = 15000;
  const HISTORY_LOOKBACK_MS = 90 * 24 * 60 * 60 * 1000;

  let sessionHydrated = false;
  let hydrationPromise = null;
  let persistTimer = null;
  let activeWarmTimer = null;
  let cachedSettings = null;
  let pendingPopupView = null;

  function hasSessionStorage() {
    return Boolean(browser.storage && browser.storage.session);
  }

  function isRestrictedUrl(url) {
    if (typeof url !== 'string' || !url) return true;
    const lower = url.toLowerCase();
    for (const prefix of RESTRICTED_PREFIXES) {
      if (lower.startsWith(prefix)) return true;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:' && parsed.protocol !== 'file:') {
        return true;
      }
      if (RESTRICTED_HOSTS.includes(parsed.hostname.toLowerCase())) {
        return true;
      }
      return false;
    } catch {
      return true;
    }
  }

  function isIndexableHttpUrl(url) {
    if (typeof url !== 'string' || !url) return false;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
      return !RESTRICTED_HOSTS.includes(parsed.hostname.toLowerCase());
    } catch {
      return false;
    }
  }

  function sanitizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const enabled = typeof src.enabled === 'boolean' ? src.enabled : DEFAULT_SETTINGS.enabled;
    let triggerKey = typeof src.triggerKey === 'string' ? src.triggerKey.trim() : DEFAULT_SETTINGS.triggerKey;
    if (!triggerKey) triggerKey = DEFAULT_SETTINGS.triggerKey;
    const newTabEnabled = typeof src.newTabEnabled === 'boolean' ? src.newTabEnabled : DEFAULT_SETTINGS.newTabEnabled;
    let newTabTriggerKey = typeof src.newTabTriggerKey === 'string' ? src.newTabTriggerKey.trim() : DEFAULT_SETTINGS.newTabTriggerKey;
    if (!newTabTriggerKey) newTabTriggerKey = DEFAULT_SETTINGS.newTabTriggerKey;
    const historySuggestionsEnabled = typeof src.historySuggestionsEnabled === 'boolean'
      ? src.historySuggestionsEnabled
      : DEFAULT_SETTINGS.historySuggestionsEnabled;
    const customNewTabEnabled = typeof src.customNewTabEnabled === 'boolean'
      ? src.customNewTabEnabled
      : DEFAULT_SETTINGS.customNewTabEnabled;
    const excludedHosts = Array.isArray(src.excludedHosts)
      ? Array.from(
          new Set(
            src.excludedHosts
              .map((h) => String(h || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
              .filter(Boolean)
          )
        )
      : [];
    return {
      enabled,
      triggerKey,
      newTabEnabled,
      newTabTriggerKey,
      historySuggestionsEnabled,
      customNewTabEnabled,
      excludedHosts
    };
  }

  async function loadBookmarkData() {
    if (bookmarkTreeCache && bookmarksCache) {
      return { tree: bookmarkTreeCache, flat: bookmarksCache };
    }
    if (!browser.bookmarks || typeof browser.bookmarks.getTree !== 'function') {
      return { tree: [], flat: [] };
    }
    try {
      const rawTree = await browser.bookmarks.getTree();
      bookmarkTreeCache = matcher.buildBookmarkTree(rawTree);
      bookmarksCache = matcher.flattenBookmarkTreeNodes(bookmarkTreeCache, []);
      return { tree: bookmarkTreeCache, flat: bookmarksCache };
    } catch {
      return { tree: [], flat: [] };
    }
  }

  async function getAllBookmarks() {
    const { flat } = await loadBookmarkData();
    return flat;
  }

  async function getRecentHistory() {
    if (historyCache && Date.now() - historyCache.fetchedAt < HISTORY_CACHE_TTL_MS) {
      return historyCache.items;
    }
    if (!browser.history || typeof browser.history.search !== 'function') {
      return [];
    }
    try {
      const items = await browser.history.search({
        text: '',
        maxResults: 500,
        startTime: Date.now() - HISTORY_LOOKBACK_MS
      });
      const list = Array.isArray(items) ? items : [];
      historyCache = { items: list, fetchedAt: Date.now() };
      return list;
    } catch {
      return [];
    }
  }

  async function queryContainers() {
    if (!browser.contextualIdentities || typeof browser.contextualIdentities.query !== 'function') {
      return { supported: false, containers: [] };
    }
    try {
      const list = await browser.contextualIdentities.query({});
      if (!Array.isArray(list)) {
        return { supported: false, containers: [] };
      }
      return {
        supported: true,
        containers: list.map((c) => ({
          cookieStoreId: c.cookieStoreId,
          name: c.name,
          color: c.color,
          colorCode: c.colorCode || '#94a3b8',
          icon: c.icon,
          iconUrl: c.iconUrl
        }))
      };
    } catch {
      return { supported: false, containers: [] };
    }
  }

  async function getSettings() {
    const data = await browser.storage.local.get(SETTINGS_KEY);
    cachedSettings = sanitizeSettings(data[SETTINGS_KEY]);
    return cachedSettings;
  }

  async function saveSettings(next) {
    const sanitized = sanitizeSettings(next);
    await browser.storage.local.set({ [SETTINGS_KEY]: sanitized });
    cachedSettings = sanitized;
    return sanitized;
  }

  function maybeRedirectToCustomNewTab(tabId, url) {
    if (!Number.isInteger(tabId) || url !== 'about:newtab') return;
    const run = (s) => {
      if (!s || !s.customNewTabEnabled) return;
      const targetUrl = browser.runtime.getURL('src/newtab.html');
      browser.tabs.update(tabId, { url: targetUrl, loadReplace: true }).catch(() => {});
    };
    if (cachedSettings) {
      run(cachedSettings);
    } else {
      getSettings().then(run).catch(() => {});
    }
  }

  async function ensureSessionHydrated() {
    if (sessionHydrated) return;
    if (hydrationPromise) {
      await hydrationPromise;
      return;
    }
    hydrationPromise = (async () => {
      try {
        if (hasSessionStorage()) {
          const data = await browser.storage.session.get(SESSION_INDEX_KEY);
          const stored = data[SESSION_INDEX_KEY];
          if (stored && typeof stored === 'object') {
            for (const [idStr, entry] of Object.entries(stored)) {
              const tabId = Number(idStr);
              if (!Number.isInteger(tabId) || !entry || typeof entry.text !== 'string') continue;
              if (!contentIndex.has(tabId)) {
                contentIndex.set(tabId, {
                  text: entry.text,
                  url: typeof entry.url === 'string' ? entry.url : '',
                  updatedAt: Number(entry.updatedAt) || Date.now()
                });
              }
            }
          }
        }
      } catch {
        // Ignore session storage errors and fall back to memory only.
      } finally {
        sessionHydrated = true;
        hydrationPromise = null;
      }
    })();
    await hydrationPromise;
  }

  function schedulePersistIndex() {
    if (!hasSessionStorage()) return;
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(async () => {
      persistTimer = null;
      try {
        const entries = Array.from(contentIndex.entries())
          .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
          .slice(0, MAX_SESSION_ENTRIES);
        const payload = {};
        for (const [tabId, entry] of entries) {
          payload[String(tabId)] = {
            text: entry.text.slice(0, MAX_SESSION_CONTENT_CHARS),
            url: entry.url,
            updatedAt: entry.updatedAt
          };
        }
        await browser.storage.session.set({ [SESSION_INDEX_KEY]: payload });
      } catch {
        // Ignore quota or transient storage failures.
      }
    }, 800);
  }

  function setIndexedContent(tabId, url, rawText) {
    if (!Number.isInteger(tabId)) return;
    const text = matcher.normalizeText(rawText).slice(0, matcher.MAX_CONTENT_CHARS);
    contentIndex.set(tabId, {
      text,
      url: typeof url === 'string' ? url : '',
      updatedAt: Date.now()
    });
    if (contentIndex.size > MAX_SESSION_ENTRIES * 2) {
      const oldest = Array.from(contentIndex.entries())
        .sort((a, b) => a[1].updatedAt - b[1].updatedAt)
        .slice(0, contentIndex.size - MAX_SESSION_ENTRIES);
      for (const [id] of oldest) {
        contentIndex.delete(id);
      }
    }
    schedulePersistIndex();
  }

  function getCachedPreview(tabId, currentUrl) {
    const entry = previewCache.get(tabId);
    if (!entry) return null;
    if (entry.url !== currentUrl) {
      previewCache.delete(tabId);
      return null;
    }
    // Refresh LRU order.
    previewCache.delete(tabId);
    previewCache.set(tabId, entry);
    return entry;
  }

  function setCachedPreview(tabId, url, dataUrl) {
    if (previewCache.has(tabId)) {
      previewCache.delete(tabId);
    }
    previewCache.set(tabId, {
      dataUrl,
      url,
      capturedAt: Date.now()
    });
    while (previewCache.size > MAX_PREVIEW_ENTRIES) {
      const oldestKey = previewCache.keys().next().value;
      if (oldestKey === undefined) break;
      previewCache.delete(oldestKey);
    }
  }

  async function captureTabPreview(tabId, { force = false, overlayTabId = null } = {}) {
    let tab;
    try {
      tab = await browser.tabs.get(tabId);
    } catch {
      return { ok: false, reason: 'unavailable' };
    }

    if (tab.discarded) {
      return { ok: false, reason: 'discarded' };
    }
    if (isRestrictedUrl(tab.url)) {
      return { ok: false, reason: 'restricted' };
    }

    const cached = getCachedPreview(tabId, tab.url);

    // Avoid capturing a recursive screenshot while TabPeek's overlay covers this tab.
    if (overlayTabId !== null && tabId === overlayTabId) {
      if (cached) {
        return { ok: true, dataUrl: cached.dataUrl, cached: true };
      }
      return { ok: false, reason: 'current_overlay' };
    }

    if (!force) {
      if (cached && Date.now() - cached.capturedAt < PREVIEW_TTL_MS) {
        return { ok: true, dataUrl: cached.dataUrl, cached: true };
      }
    }

    try {
      const dataUrl = await browser.tabs.captureTab(tabId, {
        format: 'jpeg',
        quality: 82,
        scale: 1
      });
      if (!dataUrl) {
        return { ok: false, reason: 'unavailable' };
      }
      setCachedPreview(tabId, tab.url, dataUrl);
      return { ok: true, dataUrl, cached: false };
    } catch {
      const stale = getCachedPreview(tabId, tab.url);
      if (stale) {
        return { ok: true, dataUrl: stale.dataUrl, cached: true };
      }
      return { ok: false, reason: 'unavailable' };
    }
  }

  async function backfillTab(tab) {
    if (!tab || !Number.isInteger(tab.id) || tab.discarded || !isIndexableHttpUrl(tab.url)) {
      return;
    }
    if (pendingBackfill.has(tab.id)) return;
    pendingBackfill.add(tab.id);
    try {
      const results = await browser.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => (document.body ? document.body.innerText : '')
      });
      const text = results && results[0] && typeof results[0].result === 'string'
        ? results[0].result
        : '';
      if (text) {
        setIndexedContent(tab.id, tab.url, text);
      }
    } catch {
      // Tab may be restricted, still loading, or closed.
    } finally {
      pendingBackfill.delete(tab.id);
    }
  }

  async function backfillUnindexedTabs(tabs) {
    const targets = tabs.filter((tab) => {
      if (!tab || !Number.isInteger(tab.id) || tab.discarded || !isIndexableHttpUrl(tab.url)) {
        return false;
      }
      if (pendingBackfill.has(tab.id)) return false;
      const existing = contentIndex.get(tab.id);
      return !existing || existing.url !== tab.url;
    });

    for (let i = 0; i < targets.length; i += BACKFILL_BATCH_SIZE) {
      const batch = targets.slice(i, i + BACKFILL_BATCH_SIZE);
      await Promise.all(batch.map((tab) => backfillTab(tab)));
    }
  }

  async function searchTabs(query, senderTabId) {
    await ensureSessionHydrated();
    const tabs = await browser.tabs.query({});

    const needsBackfill = tabs.some((tab) => {
      if (!tab || tab.discarded || !isIndexableHttpUrl(tab.url)) return false;
      const existing = contentIndex.get(tab.id);
      return !existing || existing.url !== tab.url;
    });

    let backfilling = false;
    if (needsBackfill) {
      backfilling = true;
      const backfillPromise = backfillUnindexedTabs(tabs);
      if (contentIndex.size === 0 || !query) {
        await Promise.race([
          backfillPromise,
          new Promise((resolve) => setTimeout(resolve, 350))
        ]);
      }
    }

    const { containers } = await queryContainers();
    const containerMap = new Map();
    for (const c of containers) {
      containerMap.set(c.cookieStoreId, { name: c.name, colorCode: c.colorCode });
    }

    const enriched = tabs.map((tab) => {
      const indexed = contentIndex.get(tab.id);
      const validText = indexed && indexed.url === tab.url ? indexed.text : '';
      const cached = getCachedPreview(tab.id, tab.url);
      const containerInfo = tab.cookieStoreId && tab.cookieStoreId !== 'firefox-default'
        ? containerMap.get(tab.cookieStoreId) || null
        : null;
      return {
        id: tab.id,
        windowId: tab.windowId,
        index: Number.isInteger(tab.index) ? tab.index : 0,
        title: tab.title || tab.url || 'Untitled',
        url: tab.url || '',
        favIconUrl: tab.favIconUrl || '',
        active: Boolean(tab.active),
        pinned: Boolean(tab.pinned),
        audible: Boolean(tab.audible),
        discarded: Boolean(tab.discarded),
        lastAccessed: Number(tab.lastAccessed) || 0,
        contentText: validText,
        container: containerInfo,
        hasCachedPreview: Boolean(cached && (tab.id === senderTabId || Date.now() - cached.capturedAt < PREVIEW_TTL_MS))
      };
    });

    const activeTab = tabs.find((t) => t.id === senderTabId) || tabs.find((t) => t.active);
    const currentWindowId = activeTab ? activeTab.windowId : null;
    const results = matcher.scoreAndFilterTabs(enriched, query || '', { currentWindowId });

    return {
      totalCount: tabs.length,
      indexedCount: contentIndex.size,
      backfilling,
      currentTabId: activeTab ? activeTab.id : null,
      currentWindowId,
      results
    };
  }

  function scheduleWarmPreview(tabId) {
    if (activeWarmTimer) clearTimeout(activeWarmTimer);
    activeWarmTimer = setTimeout(async () => {
      activeWarmTimer = null;
      try {
        const tab = await browser.tabs.get(tabId);
        if (!tab.active) return;
        await captureTabPreview(tabId, { force: false });
      } catch {
        // Tab closed or unavailable.
      }
    }, 350);
  }

  browser.tabs.onRemoved.addListener((tabId) => {
    contentIndex.delete(tabId);
    previewCache.delete(tabId);
    pendingBackfill.delete(tabId);
    schedulePersistIndex();
  });

  browser.tabs.onCreated.addListener((tab) => {
    if (tab && Number.isInteger(tab.id)) {
      maybeRedirectToCustomNewTab(tab.id, tab.url);
    }
  });

  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.url === 'about:newtab') {
      maybeRedirectToCustomNewTab(tabId, changeInfo.url);
    }
    if (changeInfo.url || changeInfo.status === 'loading') {
      previewCache.delete(tabId);
      if (changeInfo.url) {
        const existing = contentIndex.get(tabId);
        if (existing && existing.url !== changeInfo.url) {
          contentIndex.delete(tabId);
          schedulePersistIndex();
        }
      }
    }
    if (changeInfo.status === 'complete' && tab && tab.active) {
      scheduleWarmPreview(tabId);
    }
  });

  browser.tabs.onActivated.addListener(({ tabId }) => {
    scheduleWarmPreview(tabId);
  });

  function isTabOverlayCapable(url) {
    if (typeof url !== 'string' || !url) return false;
    try {
      const ownNewTabUrl = browser.runtime.getURL('src/newtab.html');
      if (url.startsWith(ownNewTabUrl)) return true;
    } catch {
      // Ignore runtime.getURL errors.
    }
    return !isRestrictedUrl(url);
  }

  function openPopupFallback(view) {
    pendingPopupView = { view, setAt: Date.now() };
    if (browser.action && typeof browser.action.openPopup === 'function') {
      browser.action.openPopup().catch(() => {});
    }
  }

  if (browser.commands && browser.commands.onCommand) {
    browser.commands.onCommand.addListener((command, tab) => {
      let view = null;
      if (command === 'open-tab-switcher') {
        view = 'switcher';
      } else if (command === 'open-new-tab-launcher') {
        view = 'launcher';
      }
      if (!view) return;

      if (tab && Number.isInteger(tab.id) && !tab.discarded && isTabOverlayCapable(tab.url)) {
        browser.tabs
          .sendMessage(tab.id, { type: 'OPEN_OVERLAY', view })
          .catch(() => {
            openPopupFallback(view);
          });
        return;
      }

      if (tab && tab.url) {
        // Synchronously open popup on restricted/discarded tabs to keep user gesture context.
        openPopupFallback(view);
        return;
      }

      browser.tabs
        .query({ active: true, currentWindow: true })
        .then((tabs) => {
          const activeTab = tabs && tabs[0];
          if (activeTab && Number.isInteger(activeTab.id) && !activeTab.discarded && isTabOverlayCapable(activeTab.url)) {
            return browser.tabs
              .sendMessage(activeTab.id, { type: 'OPEN_OVERLAY', view })
              .catch(() => {
                openPopupFallback(view);
              });
          }
          openPopupFallback(view);
          return undefined;
        })
        .catch(() => {
          openPopupFallback(view);
        });
    });
  }

  if (browser.bookmarks) {
    const invalidateBookmarks = () => {
      bookmarkTreeCache = null;
      bookmarksCache = null;
    };
    browser.bookmarks.onCreated.addListener(invalidateBookmarks);
    browser.bookmarks.onRemoved.addListener(invalidateBookmarks);
    browser.bookmarks.onChanged.addListener(invalidateBookmarks);
    browser.bookmarks.onMoved.addListener(invalidateBookmarks);
  }

  if (browser.history) {
    const invalidateHistory = () => {
      historyCache = null;
    };
    if (browser.history.onVisited) {
      browser.history.onVisited.addListener(invalidateHistory);
    }
    if (browser.history.onVisitRemoved) {
      browser.history.onVisitRemoved.addListener(invalidateHistory);
    }
  }

  browser.runtime.onMessage.addListener((message, sender) => {
    if (!message || typeof message.type !== 'string') return undefined;

    switch (message.type) {
      case 'INDEX_CONTENT': {
        if (sender && sender.tab && Number.isInteger(sender.tab.id)) {
          const url = message.url || sender.tab.url || '';
          setIndexedContent(sender.tab.id, url, message.text || '');
        }
        return Promise.resolve({ ok: true });
      }

      case 'SEARCH_TABS':
      case 'GET_TABS': {
        const senderTabId = sender && sender.tab ? sender.tab.id : null;
        return searchTabs(message.query || '', senderTabId);
      }

      case 'GET_PREVIEW': {
        if (!Number.isInteger(message.tabId)) {
          return Promise.resolve({ ok: false, reason: 'unavailable' });
        }
        const overlayTabId = sender && sender.tab && Number.isInteger(sender.tab.id)
          ? sender.tab.id
          : null;
        return captureTabPreview(message.tabId, {
          force: Boolean(message.force),
          overlayTabId
        });
      }

      case 'WARM_PREVIEW': {
        if (sender && sender.tab && Number.isInteger(sender.tab.id)) {
          scheduleWarmPreview(sender.tab.id);
        }
        return Promise.resolve({ ok: true });
      }

      case 'SWITCH_TAB': {
        if (!Number.isInteger(message.tabId)) {
          return Promise.resolve({ ok: false });
        }
        return (async () => {
          const tab = await browser.tabs.get(message.tabId);
          const windowId = Number.isInteger(message.windowId) ? message.windowId : tab.windowId;
          await browser.tabs.update(message.tabId, { active: true });
          if (Number.isInteger(windowId)) {
            await browser.windows.update(windowId, { focused: true });
          }
          return { ok: true };
        })().catch(() => ({ ok: false }));
      }

      case 'CLOSE_TAB': {
        if (!Number.isInteger(message.tabId)) {
          return Promise.resolve({ ok: false });
        }
        return (async () => {
          await browser.tabs.remove(message.tabId);
          contentIndex.delete(message.tabId);
          previewCache.delete(message.tabId);
          schedulePersistIndex();
          return { ok: true };
        })().catch(() => ({ ok: false }));
      }

      case 'CLOSE_TABS': {
        const ids = Array.isArray(message.tabIds)
          ? Array.from(new Set(message.tabIds.filter((id) => Number.isInteger(id))))
          : [];
        if (ids.length === 0) {
          return Promise.resolve({ ok: false });
        }
        return (async () => {
          await browser.tabs.remove(ids);
          for (const id of ids) {
            contentIndex.delete(id);
            previewCache.delete(id);
          }
          schedulePersistIndex();
          return { ok: true };
        })().catch(() => ({ ok: false }));
      }

      case 'MOVE_TABS': {
        const ids = Array.isArray(message.tabIds)
          ? Array.from(new Set(message.tabIds.filter((id) => Number.isInteger(id))))
          : [];
        const direction = message.direction === 'up' || message.direction === 'down'
          ? message.direction
          : null;
        if (ids.length === 0 || !direction) {
          return Promise.resolve({ ok: false, moved: false });
        }
        return (async () => {
          const allTabs = await browser.tabs.query({});
          const ops = matcher.computeMoveOperations(allTabs, ids, direction);
          for (const op of ops) {
            await browser.tabs.move(op.tabIds, { windowId: op.windowId, index: op.index });
          }
          return { ok: true, moved: ops.length > 0 };
        })().catch(() => ({ ok: false, moved: false }));
      }

      case 'TOGGLE_PIN_TABS': {
        const ids = Array.isArray(message.tabIds)
          ? Array.from(new Set(message.tabIds.filter((id) => Number.isInteger(id))))
          : [];
        if (ids.length === 0) {
          return Promise.resolve({ ok: false });
        }
        return (async () => {
          const fetched = [];
          for (const id of ids) {
            try {
              const tab = await browser.tabs.get(id);
              if (tab) fetched.push(tab);
            } catch {
              // Tab may have been closed.
            }
          }
          if (fetched.length === 0) return { ok: false };

          const nextPinned = fetched.some((t) => !t.pinned);
          fetched.sort((a, b) => (nextPinned ? a.index - b.index : b.index - a.index));
          for (const tab of fetched) {
            await browser.tabs.update(tab.id, { pinned: nextPinned });
          }
          return { ok: true, pinned: nextPinned };
        })().catch(() => ({ ok: false }));
      }

      case 'GET_CONTAINERS': {
        return (async () => {
          const { supported, containers } = await queryContainers();
          let currentCookieStoreId = 'firefox-default';
          if (sender && sender.tab && sender.tab.cookieStoreId) {
            currentCookieStoreId = sender.tab.cookieStoreId;
          } else {
            const activeTabs = await browser.tabs.query({ active: true, currentWindow: true });
            if (activeTabs[0] && activeTabs[0].cookieStoreId) {
              currentCookieStoreId = activeTabs[0].cookieStoreId;
            }
          }
          const items = [
            {
              cookieStoreId: 'firefox-default',
              name: 'Default (No Container)',
              colorCode: '#94a3b8',
              isDefault: true
            },
            ...containers
          ];
          return { supported, currentCookieStoreId, items };
        })();
      }

      case 'CREATE_TAB_IN_CONTAINER': {
        return (async () => {
          const props = { active: true };
          if (typeof message.url === 'string' && message.url.trim()) {
            props.url = message.url.trim();
          } else {
            const s = cachedSettings || (await getSettings());
            if (s && s.customNewTabEnabled) {
              props.url = browser.runtime.getURL('src/newtab.html');
            }
          }
          if (message.cookieStoreId && message.cookieStoreId !== 'firefox-default') {
            props.cookieStoreId = message.cookieStoreId;
          }
          const created = await browser.tabs.create(props);
          return { ok: true, tabId: created.id };
        })().catch(() => ({ ok: false }));
      }

      case 'SEARCH_WEB_IN_CONTAINER': {
        const query = typeof message.query === 'string' ? message.query.trim() : '';
        if (!query) {
          return Promise.resolve({ ok: false });
        }
        const openMode = message.mode === 'current' ? 'current' : 'new_tab';
        return (async () => {
          if (!browser.search || typeof browser.search.search !== 'function') {
            return { ok: false, reason: 'unavailable' };
          }
          if (openMode === 'current') {
            let activeTab = sender && sender.tab ? sender.tab : null;
            if (!activeTab) {
              const activeTabs = await browser.tabs.query({ active: true, currentWindow: true });
              activeTab = activeTabs[0] || null;
            }
            if (activeTab && Number.isInteger(activeTab.id)) {
              await browser.search.search({ query, tabId: activeTab.id });
              return { ok: true, tabId: activeTab.id };
            }
          }
          const props = { active: true };
          if (message.cookieStoreId && message.cookieStoreId !== 'firefox-default') {
            props.cookieStoreId = message.cookieStoreId;
          }
          const created = await browser.tabs.create(props);
          await browser.search.search({ query, tabId: created.id });
          return { ok: true, tabId: created.id };
        })().catch(() => ({ ok: false }));
      }

      case 'GET_BOOKMARK_TREE': {
        return (async () => {
          const [{ tree, flat }, settings] = await Promise.all([loadBookmarkData(), getSettings()]);
          const historySuggestionsEnabled = Boolean(settings.historySuggestionsEnabled);
          let recentHistory = [];
          if (historySuggestionsEnabled) {
            const rawHistory = await getRecentHistory();
            const rootBookmarkUrls = tree.filter((n) => n.type === 'bookmark' && n.url).map((n) => n.url);
            recentHistory = matcher.scoreAndFilterHistory(rawHistory, '', rootBookmarkUrls, 8).results;
          }
          return {
            tree,
            totalCount: flat.length,
            historySuggestionsEnabled,
            recentHistory
          };
        })();
      }

      case 'SEARCH_BOOKMARKS': {
        return (async () => {
          const [all, settings] = await Promise.all([getAllBookmarks(), getSettings()]);
          const query = message.query || '';
          const { matchedCount, results } = matcher.scoreAndFilterBookmarks(all, query, 120);
          const includeHistory = typeof message.includeHistory === 'boolean'
            ? message.includeHistory
            : Boolean(settings.historySuggestionsEnabled);
          let historyResults = [];
          let historyMatchedCount = 0;
          if (includeHistory) {
            const rawHistory = await getRecentHistory();
            const excludeUrls = results.map((b) => b.url);
            const limit = query.trim() ? 30 : 8;
            const hRes = matcher.scoreAndFilterHistory(rawHistory, query, excludeUrls, limit);
            historyResults = hRes.results;
            historyMatchedCount = hRes.matchedCount;
          }
          return {
            totalCount: all.length,
            matchedCount,
            results,
            historyResults,
            historyMatchedCount
          };
        })();
      }

      case 'SET_HISTORY_SUGGESTIONS': {
        return (async () => {
          const current = await getSettings();
          const saved = await saveSettings({
            ...current,
            historySuggestionsEnabled: Boolean(message.enabled)
          });
          return saved;
        })();
      }

      case 'OPEN_BOOKMARK': {
        if (typeof message.url !== 'string' || !message.url.trim()) {
          return Promise.resolve({ ok: false });
        }
        const url = message.url.trim();
        const openMode = message.mode === 'current' ? 'current' : 'new_tab';
        return (async () => {
          let activeTab = sender && sender.tab ? sender.tab : null;
          if (!activeTab) {
            const activeTabs = await browser.tabs.query({ active: true, currentWindow: true });
            activeTab = activeTabs[0] || null;
          }
          if (openMode === 'current' && activeTab && Number.isInteger(activeTab.id)) {
            await browser.tabs.update(activeTab.id, { url });
            return { ok: true, tabId: activeTab.id };
          }
          const props = { url, active: true };
          if (activeTab && activeTab.cookieStoreId && activeTab.cookieStoreId !== 'firefox-default') {
            props.cookieStoreId = activeTab.cookieStoreId;
          }
          const created = await browser.tabs.create(props);
          return { ok: true, tabId: created.id };
        })().catch(() => ({ ok: false }));
      }

      case 'CONSUME_POPUP_VIEW': {
        if (pendingPopupView && Date.now() - pendingPopupView.setAt < 5000) {
          const view = pendingPopupView.view;
          pendingPopupView = null;
          return Promise.resolve({ view });
        }
        pendingPopupView = null;
        return Promise.resolve({ view: 'switcher' });
      }

      case 'GET_SETTINGS': {
        return getSettings();
      }

      case 'SAVE_SETTINGS': {
        return saveSettings(message.settings);
      }

      case 'CLEAR_CACHE': {
        contentIndex.clear();
        previewCache.clear();
        if (persistTimer) {
          clearTimeout(persistTimer);
          persistTimer = null;
        }
        return (async () => {
          if (hasSessionStorage()) {
            await browser.storage.session.remove(SESSION_INDEX_KEY).catch(() => {});
          }
          return { ok: true };
        })();
      }

      default:
        return undefined;
    }
  });

  // Warm up settings and index for already-open tabs on startup.
  (async () => {
    await Promise.all([ensureSessionHydrated(), getSettings().catch(() => {})]);
    try {
      const tabs = await browser.tabs.query({});
      await backfillUnindexedTabs(tabs);
    } catch {
      // Ignore startup backfill errors.
    }
  })();
})();
