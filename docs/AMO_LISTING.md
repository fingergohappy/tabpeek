# TabPeek — Mozilla AMO Public Listing Kit

Ready-to-copy metadata for submitting `dist/tabpeek.zip` to [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/) under **On this site**.

---

## Basic Info

- **Add-on Name**: `TabPeek`
- **Add-on Slug**: `tabpeek`
- **Extension ID (`gecko.id`)**: `tabpeek@fingergohappy.github.io`
- **Categories**: `Tabs`, `Search Tools`
- **Tags**: `tab switcher`, `tab search`, `vim`, `keyboard`, `containers`, `preview`, `thumbnail`, `productivity`
- **License**: `MIT License` (included in `LICENSE`)
- **Homepage / Support URL**: `https://github.com/fingergohappy/tabpeek`

---

## Summary (en-US, ≤ 250 chars)

```text
Keyboard-first Firefox tab switcher with title, URL, and full-text page content search, live background thumbnail preview, Vim-style navigation/reordering, batch close, pinning, and a Container Picker for new tabs.
```

## Summary (zh-CN, ≤ 250 chars)

```text
键盘优先的 Firefox 标签页切换器：支持标题、URL 与网页正文全文搜索、后台标签实时缩略图预览、Vim 双模式导航/重排/多选批量关闭/置顶固定，以及按 t 快速选择 Container 新建标签页。
```

---

## Description (en-US)

```text
TabPeek is a fast, zero-dependency, keyboard-first tab switcher built specifically for Firefox.

Why TabPeek?
Most tab switchers only filter titles and URLs, and cannot show live previews of background tabs. TabPeek uses Firefox's native tabs.captureTab() and contextualIdentities APIs to give you an instant, full-viewport switcher with real background thumbnails and a fast Container Picker for new tabs.

Key Features
• Full-text search: Filter open tabs by title, URL, and rendered page body text (multi-token AND matching, CJK + English supported).
• Live thumbnail preview: See a crisp, real-time screenshot of any loaded tab—even background tabs you haven't visited yet.
• Vim-style two-mode workflow: Opens in NORMAL mode so you can navigate immediately without conflicts (and coexists smoothly with Vimium).
  - j / k / ↑ / ↓ / Ctrl+N / Ctrl+P — move through tabs
  - J / K (Shift+J / Shift+K) — reorder current or marked tab(s) in the tab bar
  - p — pin or unpin current / marked tab(s) (pinned tabs stay grouped at the top)
  - Space — mark / unmark tab and move down for batch actions
  - Ctrl+X — close all marked tabs (or the current tab if none marked)
  - l / Enter — switch to the selected tab (works across windows)
  - f / / — enter SEARCH mode (Enter switches immediately, Esc returns to NORMAL mode)
  - Esc — clear all marks first, or dismiss panel
• 3-Column New Tab Launcher (lowercase t): Stable workspace with Containers (left), indented expandable Bookmark Tree (Bookmarks Toolbar auto-expanded) + optional History suggestions + Direct URL entry + Firefox default search engine fallback (center), and live folder/item Preview (right). Lock any container with Enter (jumps straight to search/URL) or 1–9/j/k, press n/Shift+Enter for an instant blank tab, toggle/expand/collapse folders with Enter/l/h, search bookmarks/history/URLs/web with f//, press o for the current tab, and toggle history suggestions live with Shift+H.
• Cross-platform global shortcuts (work inside text inputs & restricted pages, customizable in Options): Ctrl+T / Ctrl+Shift+T on macOS (`MacCtrl+T` / `MacCtrl+Shift+T`), Alt+T / Alt+Shift+T on Windows & Linux. Opens the full-viewport overlay on normal pages (even while typing) and automatically falls back to the popup in the matching view on restricted pages.
• Optional New Tab Page (off by default): Enable in Options to replace new about:newtab tabs with a minimalist matte start page (clock, Container & open-tab status, bookmark/history/URL/web omnibox, 4-column bookmark tile grid & folder chips) with direct single-key T, t, and / support.
• Clean & isolated: Shadow DOM UI prevents style bleed from host pages. Zero external dependencies, zero analytics, zero network requests.

Coexisting with Vimium
Add the following to Vimium Options:
  unmap T
  unmap t

Privacy
100% local. TabPeek caches normalized page text only in ephemeral browser.storage.session memory and tab thumbnails in RAM for the current session. Nothing is ever sent to any server.

Source Code & License
MIT License — https://github.com/fingergohappy/tabpeek
Built by fingergohappy & 基米.
```

## Description (zh-CN)

```text
TabPeek 是一款轻量、零依赖、键盘优先的 Firefox 标签页切换器。

核心特性
• 全文搜索：同时过滤标题、URL 与网页正文内容（支持多词 AND、中英文混合）。
• 实时缩略图预览：利用 Firefox 原生 tabs.captureTab() 实时抓取后台已加载标签页截图，不用切过去就能看清页面。
• Vim 双模式操作（打开默认 NORMAL 模式，与 Vimium 和平共处）：
  - j / k / ↑ / ↓ / Ctrl+N / Ctrl+P：上下移动
  - J / K：在标签栏中上移 / 下移当前或已标记标签页
  - p：固定 / 取消固定标签页（固定组始终置顶并带分隔线）
  - Space：多选标记并自动下移
  - Ctrl+X：批量关闭已标记标签页（未标记时关闭当前高亮项）
  - l / Enter：跨窗口秒切到目标标签页
  - f / /：进入 SEARCH 搜索模式（Enter 直接切换，Esc 退回 NORMAL）
  - Esc：有标记先清空标记，无标记直接关闭面板
• Container 选择器（小写 t）：支持 f 搜索与 1–9 数字键一键在指定 Firefox 容器中新建标签页。
• 跨平台全局快捷键（输入框内也能唤出，支持在设置页自定义改键/重置）：macOS 默认 `⌃T` / `⌃⇧T`（`MacCtrl+T` / `MacCtrl+Shift+T`），Windows & Linux 默认 `Alt+T` / `Alt+Shift+T`。普通网页直接拉起全屏大面板（含输入中），受限页面自动兜底弹出对应界面的 popup。
• 可选极简新标签页（默认关闭）：可在设置中按需开启，用哑光极简起始页（时钟、当前 Container / 标签数、书签/历史/URL/网页搜索框与四列书签网格）替换 about:newtab，直接支持单键 T / t / /。
• 纯本地、零依赖、零遥测、零网络请求；Shadow DOM 样式隔离不污染原网页。

与 Vimium 共存
在 Vimium 设置中添加：
  unmap T
  unmap t

开源协议：MIT License — https://github.com/fingergohappy/tabpeek
Author: fingergohappy & 基米
```

---

## Privacy Policy

```text
TabPeek does not collect, store externally, sell, or transmit any user data.

- Page body text extracted for full-text search is normalized locally and stored only in Firefox's ephemeral browser.storage.session storage (cleared when the browser closes or when the user clicks "Clear Cache" in Options).
- Tab thumbnail previews generated via browser.tabs.captureTab() are held strictly in memory in a bounded LRU cache (max 40 entries, 30s TTL) and cleared when tabs navigate or close.
- User preferences (trigger keys, excluded hostnames) are stored locally via browser.storage.local.
- Container metadata (names and color codes) is read locally via browser.contextualIdentities solely to display the Container Picker and container badges.
- TabPeek makes zero network requests and includes no analytics, ads, or third-party scripts.
```

---

## Notes for Reviewer (AMO Review Form)

```text
Thank you for reviewing TabPeek!

1. Code structure & build:
   TabPeek has zero runtime or build dependencies, no minified/obfuscated code, and no third-party libraries. The submitted zip contains the exact plain-text source files from the repository. Static DOM safety is verified via `scripts/check.mjs` (no innerHTML, outerHTML, insertAdjacentHTML, or document.write anywhere in src/).

2. Permissions justification:
   - `tabs`: Query open tabs, switch/close/move/pin tabs, and capture thumbnail previews via `browser.tabs.captureTab()`.
   - `<all_urls>` (host_permissions & content_scripts): Required by Firefox for `browser.tabs.captureTab()` on arbitrary background tabs, injecting the Shadow DOM switcher overlay on single-key triggers (`T` / `t`), and extracting local `document.body.innerText` for in-memory full-text tab search.
   - `scripting`: Used only in `backfillUnindexedTabs()` to read `document.body.innerText` from tabs that were already open before the extension started/loaded.
   - `storage`: Stores user preferences in `storage.local` and ephemeral content search index in `storage.session`.
   - `contextualIdentities` & `cookies`: Required together in Firefox to list the user's Containers and create new tabs inside a chosen `cookieStoreId` via `browser.tabs.create()`. TabPeek never reads, modifies, or transmits any cookie values.
   - `bookmarks`: Reads the user's bookmarks locally via `browser.bookmarks.getTree()` solely for the unified `t` New Tab Launcher so bookmarks can be searched and opened directly in any Firefox Container.
   - `history`: Reads recent browsing history locally via `browser.history.search()` only when the user has history suggestions enabled (toggleable live with `Shift+H` or in Options). Nothing is stored externally or transmitted.
   - `search`: Calls `browser.search.search({ query, tabId })` solely when the user explicitly selects the web search fallback item inside the `t` New Tab Launcher or New Tab omnibox, running the query with Firefox's configured default search engine inside the chosen Container (or current tab).
   - `src/newtab.html` (optional, off by default): Does NOT use `chrome_url_overrides.newtab`. Only when the user explicitly checks "Use TabPeek minimalist New Tab page" in Options (`customNewTabEnabled: true`), `background.js` redirects newly opened `about:newtab` tabs to the local `src/newtab.html` via `browser.tabs.update(tabId, { url, loadReplace: true })` (never touching `about:blank` or normal links). Zero network requests.
   - `commands`: Two global commands (`open-tab-switcher`: `MacCtrl+T` / `Alt+T`, `open-new-tab-launcher`: `MacCtrl+Shift+T` / `Alt+Shift+T`) send `OPEN_OVERLAY` to the active tab so the overlay works inside text inputs, falling back to `browser.action.openPopup()` on restricted pages (with `CONSUME_POPUP_VIEW` choosing the matching view). Customizable inside Options via `browser.commands.update()` / `reset()`.

3. Data collection & network:
   Zero network requests. `data_collection_permissions.required` is set to `["none"]`.

4. Quick testing steps:
   - Load any normal webpage (e.g. MDN / Wikipedia).
   - Press Shift+T (`T`) to open the tab switcher, use `j`/`k` to preview background tabs, press `f` to search page body text, `Enter`/`Esc` to return to NORMAL mode, `Space` to mark tabs, `p` to pin, `J`/`K` to reorder, `Ctrl+X` to close, `l`/`Enter` to switch.
   - Press lowercase `t` to open the New Tab in Container picker (`f` to filter, `1`-`9` or `Enter` to open).
   - On restricted pages (e.g. `about:newtab`), press Alt+T (Option+T on macOS) or click the toolbar icon.
```

---

## Screenshots Checklist (recommended 1280×800 or full window)

1. **Main switcher overlay (`T`)**: showing the left tab list (with pinned section + container dots) and crisp right-hand live thumbnail preview.
2. **Search + multi-select (`f` then `Space`)**: showing keyword highlighting and emerald marked rows with `N marked` badge.
3. **Container Picker (`t`)**: showing the compact modal with colored container dots, `1`–`9` shortcuts, and `f` search bar.
