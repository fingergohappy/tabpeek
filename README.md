# TabPeek

A lightweight, zero-dependency Firefox (MV3) tab switcher that opens on `T` (`Shift+T`) with:

- Left pane: fast tab list filtered in real time by **title**, **URL**, and **page body text**
- Right pane: live **thumbnail preview** (`tabs.captureTab`) with status badges and matched text snippets
- Shadow DOM overlay isolated from host page CSS, an **optional** minimalist New Tab page (off by default — enable in extension Options to use `T`, `t`, and `/` directly on new tabs), plus cross-platform global shortcuts that work **even inside text inputs** (opening the full overlay on normal pages and automatically falling back to the popup on restricted pages like `about:newtab` / `about:config`)

## Shortcuts

### Global Shortcuts (work inside inputs & restricted pages, customizable in Options)

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| Open Tab Switcher | `⌃S` (`MacCtrl+S`) | `Alt+S` |
| Open New Tab & Container Launcher | `⌃⇧S` (`MacCtrl+Shift+S`) | `Alt+Shift+S` |

On normal web pages (and TabPeek's optional New Tab page), global shortcuts open or toggle the **full-viewport overlay** even when focus is inside an input/editor or on an excluded host. On restricted Firefox pages (`about:newtab`, `about:config`, Add-ons Manager), they automatically fall back to opening the popup directly in the matching view. You can rebind, clear, or reset both shortcuts right inside TabPeek **Options** (synced with Firefox's Manage Extension Shortcuts).

### In-Page Single-Key Triggers (outside inputs)

- `T` (`Shift+T`) — open TabPeek on normal web pages (single-key trigger, ignored inside inputs/editors; customizable in extension options)
- `t` — open 3-column **New Tab Launcher** (stable workspace: **Containers** | **Bookmarks Tree / History / URL / Web Search** | **Live Preview**)
  - **Containers (left)**: `j`/`k` move (locks `Opening in` container), `Enter` / `l` / `→` / `Tab` / `1`–`9` / clicking a container (or `Enter` after filtering containers) locks it and auto-focuses the center search/URL input (`Esc` drops into tree `NORMAL` mode), `f`/`/` filter containers, `n`/`Shift+Enter` open a blank tab immediately
  - **Bookmarks / History / URL / Search (center)**: indented expandable tree with Firefox's **Bookmarks Toolbar** auto-expanded on open; `j`/`k` move (updates breadcrumb & right preview live), `Enter` toggle folder or open item (in `SEARCH` mode, `Enter` opens the highlighted item immediately and `Esc` returns to `NORMAL` mode), `l`/`→` expand folder (or descend into first child) / open item, `h`/`←`/`Backspace` collapse expanded folder, jump to parent, or return to Containers, `f`/`/` search bookmarks & history, enter a direct URL, or search with **Firefox's default search engine** (for non-URL queries, web search is always **#1** like the Firefox address bar, with matching bookmarks & history right below via `↓`/`⌃N` or `Esc` + `j`/`k`; `o` opens in current tab)
  - **`H` (`Shift+H`)** or top-right button — toggle browsing history suggestions ON/OFF live (also configurable in Options)
  - Also works inside TabPeek Normal mode (`t`)

### Normal Mode (default on open)

- `j` / `ArrowDown` / `⌃N` (`Ctrl+N`) / `Tab` — move down
- `k` / `ArrowUp` / `⌃P` (`Ctrl+P`) / `Shift+Tab` — move up
- `J` / `K` (`Shift+J` / `Shift+K`) — reorder current or marked tab(s) down/up in the tab bar
- `p` — pin/unpin current or marked tab(s) (pinned tabs stay grouped at the top)
- `l` / `Enter` — switch to selected tab (works across windows)
- `Space` — mark/unmark tab and move down
- `f` / `/` — enter Search mode
- `⌃X` (`Ctrl+X`) — close all marked tabs (or the current tab if none marked)
- `Escape` — clear all marks if any are marked, otherwise dismiss panel

### Search Mode

- Type to filter by title, URL, and page body text
- `ArrowDown` / `⌃N` (`Ctrl+N`) / `Tab` — move down
- `ArrowUp` / `⌃P` (`Ctrl+P`) / `Shift+Tab` — move up
- `Enter` — switch to selected tab immediately
- `Escape` — return to Normal mode to browse with `j`/`k`
- `⌃X` (`Ctrl+X`) — close selected tab

## Temporary Install (Development)

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Click **Load Temporary Add-on...**
3. Select `manifest.json` in this repository.

## Coexisting with Vimium

TabPeek listens in the capture phase at `document_start` and keeps Normal mode focused on a hidden `<input>` key-sink, so Vimium yields single-key shortcuts cleanly. To keep behavior completely predictable, open Vimium Options and add:

```text
unmap T
unmap t
```

If you prefer a different key (or want to disable the single-key trigger on specific sites like GitHub/Gmail/Notion), open TabPeek's **Options** page from `about:addons`.

## Permanent Self-Signed Install (AMO)

Firefox Release requires signed extensions for permanent installation:

1. Run `npm run pack` to generate `dist/tabpeek.zip`.
2. Sign in to [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/).
3. Submit a new add-on and choose **On your own** (self-distributed, not publicly listed).
4. Upload `dist/tabpeek.zip`, download the signed `.xpi`, and open it in Firefox to install permanently.

## Development Checks

```bash
npm test
npm run check
npm run pack
```
