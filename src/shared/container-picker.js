(function (root) {
  'use strict';

  const matcher = root.TabPeekMatcher;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PICKER_CSS = `
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      color: #e5e7eb;
      font-size: 13px;
      line-height: 1.4;
      box-sizing: border-box;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    .ts-cp-backdrop {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(2, 6, 23, 0.62);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      animation: ts-cp-fade-in 100ms ease-out;
    }

    @keyframes ts-cp-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .ts-cp-modal {
      width: min(1120px, 94vw);
      height: min(680px, 86vh);
      display: flex;
      flex-direction: column;
      background: #0f172a;
      border: 1px solid rgba(148, 163, 184, 0.26);
      border-radius: 14px;
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.64), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
      overflow: hidden;
      color: #e5e7eb;
    }

    .ts-cp-popup-root {
      width: 800px;
      height: 600px;
      display: flex;
      flex-direction: column;
      background: #0f172a;
      color: #e5e7eb;
      overflow: hidden;
    }

    .ts-cp-popup-root .ts-cp-modal {
      width: 100%;
      height: 100%;
      border: none;
      border-radius: 0;
      box-shadow: none;
    }

    .ts-cp-modal:focus,
    .ts-cp-popup-root:focus {
      outline: none;
    }

    .ts-key-sink {
      position: fixed;
      top: 0;
      left: 0;
      width: 1px;
      height: 1px;
      opacity: 0;
      pointer-events: none;
      border: 0;
      padding: 0;
      margin: 0;
      outline: none;
      background: transparent;
      color: transparent;
    }

    /* Top bar */
    .ts-cp-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 16px;
      background: #111827;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      flex-shrink: 0;
    }

    .ts-cp-topbar-left {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }

    .ts-cp-title {
      font-size: 14px;
      font-weight: 600;
      color: #f8fafc;
      white-space: nowrap;
    }

    .ts-cp-mode-badge {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      padding: 2px 6px;
      border-radius: 5px;
      color: #cbd5e1;
      background: rgba(148, 163, 184, 0.16);
      border: 1px solid rgba(148, 163, 184, 0.25);
      user-select: none;
      flex-shrink: 0;
    }

    .ts-cp-mode-badge.is-search {
      color: #dbeafe;
      background: rgba(37, 99, 235, 0.38);
      border-color: rgba(96, 165, 250, 0.65);
    }

    .ts-cp-topbar-right {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .ts-cp-opening-wrap {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      color: #64748b;
      min-width: 0;
    }

    .ts-cp-selected-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 600;
      color: #e2e8f0;
      background: rgba(148, 163, 184, 0.12);
      border: 1px solid rgba(148, 163, 184, 0.24);
      border-radius: 999px;
      padding: 2px 10px;
      max-width: 210px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex-shrink: 0;
    }

    .ts-cp-history-toggle {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 600;
      padding: 3px 9px;
      border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.24);
      background: rgba(148, 163, 184, 0.1);
      color: #94a3b8;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background-color 80ms ease, border-color 80ms ease, color 80ms ease;
    }

    .ts-cp-history-toggle:hover {
      background: rgba(148, 163, 184, 0.2);
      color: #e2e8f0;
    }

    .ts-cp-history-toggle.is-on {
      color: #c4b5fd;
      border-color: rgba(167, 139, 250, 0.42);
      background: rgba(124, 58, 237, 0.18);
    }

    /* 3-Column body */
    .ts-cp-body {
      flex: 1;
      min-height: 0;
      display: flex;
    }

    .ts-cp-pane {
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }

    .ts-cp-pane-containers {
      width: 22%;
      min-width: 200px;
      max-width: 250px;
      flex-shrink: 0;
      border-right: 1px solid rgba(148, 163, 184, 0.16);
      background: #0d1526;
    }

    .ts-cp-pane-targets {
      flex: 1;
      min-width: 0;
      border-right: 1px solid rgba(148, 163, 184, 0.16);
      background: #0f172a;
    }

    .ts-cp-pane-preview {
      width: 31%;
      min-width: 230px;
      max-width: 350px;
      flex-shrink: 0;
      background: #0b1220;
    }

    .ts-cp-popup-root .ts-cp-pane-preview {
      width: 28%;
      min-width: 190px;
    }

    .ts-cp-pane-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 12px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #64748b;
      border-bottom: 1px solid rgba(148, 163, 184, 0.1);
      flex-shrink: 0;
      user-select: none;
    }

    .ts-cp-pane.is-active .ts-cp-pane-header {
      color: #93c5fd;
      background: rgba(59, 130, 246, 0.08);
    }

    .ts-cp-pane-count {
      font-weight: 600;
      letter-spacing: 0.02em;
      text-transform: none;
      color: #64748b;
    }

    /* Search bars */
    .ts-cp-search-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: rgba(15, 23, 42, 0.72);
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      flex-shrink: 0;
      transition: border-color 100ms ease, background-color 100ms ease;
    }

    .ts-cp-search-bar.is-search {
      border-bottom-color: rgba(96, 165, 250, 0.72);
      background: rgba(30, 58, 138, 0.2);
    }

    .ts-cp-search-icon {
      width: 14px;
      height: 14px;
      color: #64748b;
      flex-shrink: 0;
    }

    .ts-cp-pane.is-active .ts-cp-search-icon,
    .ts-cp-search-bar.is-search .ts-cp-search-icon {
      color: #60a5fa;
    }

    .ts-cp-input {
      flex: 1;
      min-width: 0;
      border: none;
      outline: none;
      background: transparent;
      color: #f9fafb;
      font-size: 13px;
      font-family: inherit;
      line-height: 1.4;
      caret-color: #60a5fa;
    }

    .ts-cp-input::placeholder {
      color: #64748b;
    }

    /* Breadcrumb strip */
    .ts-cp-breadcrumb {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 5px 12px;
      background: #0d1526;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      font-size: 11px;
      color: #64748b;
      overflow-x: auto;
      white-space: nowrap;
      flex-shrink: 0;
      scrollbar-width: none;
    }

    .ts-cp-breadcrumb::-webkit-scrollbar {
      display: none;
    }

    .ts-cp-crumb {
      color: #94a3b8;
      cursor: pointer;
      padding: 1px 5px;
      border-radius: 4px;
    }

    .ts-cp-crumb:hover {
      color: #f8fafc;
      background: rgba(148, 163, 184, 0.14);
    }

    .ts-cp-crumb.is-current {
      color: #e2e8f0;
      font-weight: 600;
      cursor: default;
    }

    .ts-cp-crumb-sep {
      color: #475569;
      user-select: none;
    }

    /* Lists */
    .ts-cp-list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 6px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
    }

    .ts-cp-section-divider {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 8px 8px 4px;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #a78bfa;
      user-select: none;
    }

    .ts-cp-section-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: rgba(167, 139, 250, 0.25);
    }

    /* Container rows */
    .ts-cp-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 9px;
      border-radius: 8px;
      cursor: pointer;
      user-select: none;
      border: 1px solid transparent;
      transition: background-color 80ms ease;
    }

    .ts-cp-row:hover {
      background: rgba(148, 163, 184, 0.08);
    }

    .ts-cp-row.is-selected {
      background: rgba(16, 185, 129, 0.14);
      border-color: rgba(52, 211, 153, 0.38);
    }

    .ts-cp-pane.is-active .ts-cp-row.is-selected {
      background: rgba(59, 130, 246, 0.22);
      border-color: rgba(96, 165, 250, 0.52);
    }

    .ts-cp-key {
      width: 18px;
      height: 18px;
      border-radius: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10px;
      font-weight: 600;
      color: #94a3b8;
      background: rgba(148, 163, 184, 0.12);
      border: 1px solid rgba(148, 163, 184, 0.2);
      flex-shrink: 0;
    }

    .ts-cp-key.is-empty {
      visibility: hidden;
    }

    .ts-cp-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
      box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.1);
    }

    .ts-cp-name {
      flex: 1;
      min-width: 0;
      font-size: 12.5px;
      font-weight: 500;
      color: #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-current {
      font-size: 8.5px;
      font-weight: 700;
      color: #6ee7b7;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(52, 211, 153, 0.35);
      border-radius: 999px;
      padding: 1px 5px;
      flex-shrink: 0;
    }

    /* Center target rows */
    .ts-cp-item {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      padding: 7px 9px;
      border-radius: 8px;
      cursor: pointer;
      user-select: none;
      border: 1px solid transparent;
      transition: background-color 80ms ease;
    }

    .ts-cp-item:hover {
      background: rgba(148, 163, 184, 0.08);
    }

    .ts-cp-item.is-selected {
      background: rgba(148, 163, 184, 0.1);
      border-color: rgba(148, 163, 184, 0.24);
    }

    .ts-cp-pane.is-active .ts-cp-item.is-selected {
      background: rgba(59, 130, 246, 0.22);
      border-color: rgba(96, 165, 250, 0.52);
    }

    .ts-cp-icon {
      width: 15px;
      height: 15px;
      margin-top: 2px;
      flex-shrink: 0;
    }

    .ts-cp-icon.is-folder { color: #f59e0b; }
    .ts-cp-icon.is-bookmark { color: #fbbf24; opacity: 0.9; }
    .ts-cp-icon.is-history { color: #a78bfa; opacity: 0.9; }
    .ts-cp-icon.is-url { color: #60a5fa; }
    .ts-cp-icon.is-blank { color: #34d399; }
    .ts-cp-icon.is-web-search { color: #38bdf8; }

    .ts-cp-tree-guides {
      display: inline-flex;
      align-self: stretch;
      flex-shrink: 0;
    }

    .ts-cp-indent {
      width: 16px;
      flex-shrink: 0;
      border-left: 1px solid rgba(148, 163, 184, 0.16);
      margin-left: 6px;
    }

    .ts-cp-twisty {
      width: 14px;
      height: 15px;
      margin-top: 2px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      color: #94a3b8;
      flex-shrink: 0;
      transition: color 80ms ease;
    }

    .ts-cp-item:hover .ts-cp-twisty,
    .ts-cp-item.is-selected .ts-cp-twisty {
      color: #e2e8f0;
    }

    .ts-cp-item-main {
      flex: 1;
      min-width: 0;
    }

    .ts-cp-item-title-row {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }

    .ts-cp-item-title {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 500;
      color: #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-item-url {
      font-size: 11px;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: 1px;
    }

    .ts-cp-item-folder {
      font-size: 10px;
      color: #94a3b8;
      margin-top: 1px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-folder-meta {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      color: #64748b;
      flex-shrink: 0;
      margin-top: 1px;
    }

    .ts-cp-chevron {
      color: #64748b;
      font-size: 14px;
      line-height: 1;
    }

    .ts-cp-pill {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.04em;
      padding: 1px 5px;
      border-radius: 4px;
      flex-shrink: 0;
    }

    .ts-cp-pill.is-url {
      text-transform: uppercase;
      color: #93c5fd;
      background: rgba(59, 130, 246, 0.2);
      border: 1px solid rgba(96, 165, 250, 0.35);
    }

    .ts-cp-pill.is-visits {
      color: #ddd6fe;
      background: rgba(124, 58, 237, 0.2);
      border: 1px solid rgba(167, 139, 250, 0.32);
    }

    .ts-cp-pill.is-search {
      text-transform: uppercase;
      color: #7dd3fc;
      background: rgba(14, 165, 233, 0.18);
      border: 1px solid rgba(56, 189, 248, 0.36);
    }

    /* Right preview column */
    .ts-cp-preview-head {
      padding: 12px 14px 10px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      flex-shrink: 0;
    }

    .ts-cp-preview-title {
      font-size: 13px;
      font-weight: 600;
      color: #f8fafc;
      word-break: break-word;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .ts-cp-preview-sub {
      font-size: 11px;
      color: #94a3b8;
      margin-top: 4px;
      word-break: break-word;
    }

    .ts-cp-preview-url {
      font-size: 11px;
      color: #60a5fa;
      margin-top: 6px;
      word-break: break-all;
      line-height: 1.4;
    }

    .ts-cp-preview-target {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-top: 10px;
      font-size: 11px;
      color: #cbd5e1;
      background: rgba(148, 163, 184, 0.1);
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 999px;
      padding: 2px 9px;
    }

    .ts-cp-preview-list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 6px 8px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.25) transparent;
    }

    .ts-cp-preview-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 6px;
      font-size: 12px;
      color: #cbd5e1;
    }

    .ts-cp-preview-row-text {
      flex: 1;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ts-cp-preview-row-count {
      font-size: 10px;
      color: #64748b;
      flex-shrink: 0;
    }

    .ts-cp-empty {
      padding: 24px 14px;
      text-align: center;
      color: #64748b;
      font-size: 12px;
    }

    mark.ts-cp-hl {
      background: rgba(250, 204, 21, 0.28);
      color: #fef08a;
      border-radius: 3px;
      padding: 0 1px;
    }

    /* Footer */
    .ts-cp-footer {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      padding: 8px 14px;
      background: #111827;
      border-top: 1px solid rgba(148, 163, 184, 0.14);
      font-size: 11px;
      color: #64748b;
      flex-shrink: 0;
    }

    .ts-cp-hint {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    kbd.ts-cp-kbd {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10px;
      padding: 1px 5px;
      border-radius: 4px;
      color: #cbd5e1;
      background: rgba(148, 163, 184, 0.14);
      border: 1px solid rgba(148, 163, 184, 0.2);
    }
  `;

  function createSvgIcon(paths, className) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('class', className);
    for (const spec of paths) {
      const el = document.createElementNS(SVG_NS, spec.tag);
      for (const [k, v] of Object.entries(spec.attrs)) {
        el.setAttribute(k, v);
      }
      svg.appendChild(el);
    }
    return svg;
  }

  function createSearchIcon() {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '11', cy: '11', r: '7' } },
        { tag: 'path', attrs: { d: 'M20 20l-3.5-3.5' } }
      ],
      'ts-cp-search-icon'
    );
  }

  function createFolderIcon(className = 'ts-cp-icon is-folder') {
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

  function createBookmarkIcon(className = 'ts-cp-icon is-bookmark') {
    return createSvgIcon(
      [{ tag: 'path', attrs: { d: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z' } }],
      className
    );
  }

  function createHistoryIcon(className = 'ts-cp-icon is-history') {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '9' } },
        { tag: 'path', attrs: { d: 'M12 7v5l3 2' } }
      ],
      className
    );
  }

  function createLinkIcon() {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '9' } },
        { tag: 'path', attrs: { d: 'M3 12h18' } },
        { tag: 'path', attrs: { d: 'M12 3a14 14 0 0 1 0 18' } },
        { tag: 'path', attrs: { d: 'M12 3a14 14 0 0 0 0 18' } }
      ],
      'ts-cp-icon is-url'
    );
  }

  function createPlusIcon() {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M12 5v14' } },
        { tag: 'path', attrs: { d: 'M5 12h14' } }
      ],
      'ts-cp-icon is-blank'
    );
  }

  function createWebSearchIcon() {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '11', cy: '11', r: '7' } },
        { tag: 'path', attrs: { d: 'M20 20l-3.5-3.5' } }
      ],
      'ts-cp-icon is-web-search'
    );
  }

  function formatDisplayUrl(rawUrl) {
    if (!rawUrl) return '';
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const host = parsed.hostname.replace(/^www\./, '');
        const path = parsed.pathname === '/' ? '' : parsed.pathname;
        return `${host}${path}${parsed.search}`;
      }
      return rawUrl;
    } catch {
      return rawUrl;
    }
  }

  function formatRelativeTime(timestamp) {
    const ts = Number(timestamp);
    if (!ts) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour}h ago`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 30) return `${diffDay}d ago`;
    return new Date(ts).toLocaleDateString();
  }

  function appendHighlightedText(container, text, tokens) {
    const safeText = typeof text === 'string' ? text : '';
    const ranges = matcher ? matcher.findHighlightRanges(safeText, tokens) : [];
    if (ranges.length === 0) {
      container.textContent = safeText;
      return;
    }

    let cursor = 0;
    for (const range of ranges) {
      if (range.start > cursor) {
        container.appendChild(document.createTextNode(safeText.slice(cursor, range.start)));
      }
      const mark = document.createElement('mark');
      mark.className = 'ts-cp-hl';
      mark.textContent = safeText.slice(range.start, range.end);
      container.appendChild(mark);
      cursor = range.end;
    }
    if (cursor < safeText.length) {
      container.appendChild(document.createTextNode(safeText.slice(cursor)));
    }
  }

  function createContainerPickerController({
    container,
    mode = 'overlay',
    onClose,
    onPicked,
    api,
    externalKeyboard = false
  }) {
    const styleEl = document.createElement('style');
    styleEl.textContent = PICKER_CSS;
    container.appendChild(styleEl);

    const rootEl = document.createElement('div');
    rootEl.className = mode === 'popup' ? 'ts-cp-popup-root' : 'ts-cp-backdrop';

    const modalEl = document.createElement('div');
    modalEl.className = 'ts-cp-modal';
    modalEl.tabIndex = -1;
    rootEl.appendChild(modalEl);
    container.appendChild(rootEl);

    // Hidden non-readonly input so Vimium yields single-key shortcuts in Normal mode.
    const keySink = document.createElement('input');
    keySink.type = 'text';
    keySink.className = 'ts-key-sink';
    keySink.setAttribute('aria-hidden', 'true');
    keySink.tabIndex = -1;
    keySink.setAttribute('autocomplete', 'off');
    keySink.setAttribute('spellcheck', 'false');
    keySink.addEventListener('input', () => {
      if (keySink.value) keySink.value = '';
    });
    modalEl.appendChild(keySink);

    // Top bar
    const topBar = document.createElement('div');
    topBar.className = 'ts-cp-topbar';

    const topLeft = document.createElement('div');
    topLeft.className = 'ts-cp-topbar-left';
    const titleEl = document.createElement('span');
    titleEl.className = 'ts-cp-title';
    titleEl.textContent = 'New Tab';
    const modeBadge = document.createElement('span');
    modeBadge.className = 'ts-cp-mode-badge';
    modeBadge.textContent = 'NORMAL';
    topLeft.appendChild(titleEl);
    topLeft.appendChild(modeBadge);

    const topRight = document.createElement('div');
    topRight.className = 'ts-cp-topbar-right';
    const openingWrap = document.createElement('div');
    openingWrap.className = 'ts-cp-opening-wrap';
    const openingLabel = document.createElement('span');
    openingLabel.textContent = 'Opening in';
    const selectedPill = document.createElement('span');
    selectedPill.className = 'ts-cp-selected-pill';
    openingWrap.appendChild(openingLabel);
    openingWrap.appendChild(selectedPill);

    const historyToggleBtn = document.createElement('button');
    historyToggleBtn.type = 'button';
    historyToggleBtn.className = 'ts-cp-history-toggle is-on';
    historyToggleBtn.title = 'Toggle browsing history suggestions (Shift+H)';
    historyToggleBtn.textContent = 'History: ON';

    topRight.appendChild(openingWrap);
    topRight.appendChild(historyToggleBtn);
    topBar.appendChild(topLeft);
    topBar.appendChild(topRight);
    modalEl.appendChild(topBar);

    // 3-Column body
    const bodyEl = document.createElement('div');
    bodyEl.className = 'ts-cp-body';

    // Column 1: Containers
    const containersPane = document.createElement('div');
    containersPane.className = 'ts-cp-pane ts-cp-pane-containers is-active';
    const containersHeader = document.createElement('div');
    containersHeader.className = 'ts-cp-pane-header';
    const containersTitle = document.createElement('span');
    containersTitle.textContent = 'Containers';
    const containersCount = document.createElement('span');
    containersCount.className = 'ts-cp-pane-count';
    containersHeader.appendChild(containersTitle);
    containersHeader.appendChild(containersCount);

    const containerSearchBar = document.createElement('div');
    containerSearchBar.className = 'ts-cp-search-bar';
    containerSearchBar.appendChild(createSearchIcon());
    const containerInputEl = document.createElement('input');
    containerInputEl.type = 'text';
    containerInputEl.className = 'ts-cp-input';
    containerInputEl.placeholder = 'f or / to filter…';
    containerInputEl.setAttribute('autocomplete', 'off');
    containerInputEl.setAttribute('spellcheck', 'false');
    containerSearchBar.appendChild(containerInputEl);

    const containerListEl = document.createElement('div');
    containerListEl.className = 'ts-cp-list';

    containersPane.appendChild(containersHeader);
    containersPane.appendChild(containerSearchBar);
    containersPane.appendChild(containerListEl);

    // Column 2: Bookmarks Tree / History / Direct URL
    const targetsPane = document.createElement('div');
    targetsPane.className = 'ts-cp-pane ts-cp-pane-targets';
    const targetsHeader = document.createElement('div');
    targetsHeader.className = 'ts-cp-pane-header';
    const targetsTitle = document.createElement('span');
    targetsTitle.textContent = 'Bookmarks · History · URL';
    const targetsCount = document.createElement('span');
    targetsCount.className = 'ts-cp-pane-count';
    targetsHeader.appendChild(targetsTitle);
    targetsHeader.appendChild(targetsCount);

    const targetSearchBar = document.createElement('div');
    targetSearchBar.className = 'ts-cp-search-bar';
    targetSearchBar.appendChild(createSearchIcon());
    const targetInputEl = document.createElement('input');
    targetInputEl.type = 'text';
    targetInputEl.className = 'ts-cp-input';
    targetInputEl.placeholder = '/ or f to search bookmarks, history, or enter URL…';
    targetInputEl.setAttribute('autocomplete', 'off');
    targetInputEl.setAttribute('spellcheck', 'false');
    targetSearchBar.appendChild(targetInputEl);

    const breadcrumbEl = document.createElement('div');
    breadcrumbEl.className = 'ts-cp-breadcrumb';
    const targetListEl = document.createElement('div');
    targetListEl.className = 'ts-cp-list';

    targetsPane.appendChild(targetsHeader);
    targetsPane.appendChild(targetSearchBar);
    targetsPane.appendChild(breadcrumbEl);
    targetsPane.appendChild(targetListEl);

    // Column 3: Preview
    const previewPane = document.createElement('div');
    previewPane.className = 'ts-cp-pane ts-cp-pane-preview';
    const previewPaneHeader = document.createElement('div');
    previewPaneHeader.className = 'ts-cp-pane-header';
    const previewPaneTitle = document.createElement('span');
    previewPaneTitle.textContent = 'Preview';
    previewPaneHeader.appendChild(previewPaneTitle);

    const previewHead = document.createElement('div');
    previewHead.className = 'ts-cp-preview-head';
    const previewList = document.createElement('div');
    previewList.className = 'ts-cp-preview-list';

    previewPane.appendChild(previewPaneHeader);
    previewPane.appendChild(previewHead);
    previewPane.appendChild(previewList);

    bodyEl.appendChild(containersPane);
    bodyEl.appendChild(targetsPane);
    bodyEl.appendChild(previewPane);
    modalEl.appendChild(bodyEl);

    const isMac = /mac/i.test(
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      navigator.userAgent ||
      ''
    );

    const footerEl = document.createElement('div');
    footerEl.className = 'ts-cp-footer';
    modalEl.appendChild(footerEl);

    // State
    let destroyed = false;
    let interactionMode = 'normal';
    let activePane = 'containers'; // 'containers' | 'targets'
    let internalFocusChange = false;
    let pointerDownInside = false;
    let pointerResetTimer = null;
    let opening = false;

    let containersSupported = true;
    let allContainers = [];
    let visibleContainers = [];
    let containerQuery = '';
    let containerIndex = 0;
    let selectedContainerId = 'firefox-default';
    let currentCookieStoreId = 'firefox-default';
    const containerRowEls = [];

    let historySuggestionsEnabled = true;
    let bookmarkTree = [];
    let totalBookmarkCount = 0;
    let recentHistory = [];
    const expandedFolderIds = new Set();
    let targetQuery = '';
    let targetItems = [];
    let targetIndex = 0;
    let bookmarkMatchedCount = 0;
    let historyMatchedCount = 0;
    let searchSeq = 0;
    let searchTimer = null;
    let pendingTargetSearchPromise = null;
    const targetRowEls = [];

    let lastPointerX = null;
    let lastPointerY = null;

    function withInternalFocus(fn) {
      internalFocusChange = true;
      try {
        fn();
      } finally {
        internalFocusChange = false;
      }
    }

    function clearPointerFlagSoon() {
      if (pointerResetTimer) {
        clearTimeout(pointerResetTimer);
        pointerResetTimer = null;
      }
      pointerResetTimer = setTimeout(() => {
        pointerDownInside = false;
        pointerResetTimer = null;
      }, 0);
    }

    function getActiveInput() {
      return activePane === 'targets' ? targetInputEl : containerInputEl;
    }

    function getSelectedContainer() {
      return (
        visibleContainers.find((c) => c.cookieStoreId === selectedContainerId) ||
        allContainers.find((c) => c.cookieStoreId === selectedContainerId) ||
        visibleContainers[containerIndex] ||
        allContainers[0] ||
        { cookieStoreId: 'firefox-default', name: 'Default (No Container)', colorCode: '#94a3b8' }
      );
    }

    function updateSelectedPill() {
      selectedPill.textContent = '';
      const chosen = getSelectedContainer();
      const dot = document.createElement('span');
      dot.className = 'ts-cp-dot';
      dot.style.backgroundColor = chosen.colorCode || '#94a3b8';
      const label = document.createElement('span');
      label.textContent = chosen.name || chosen.cookieStoreId;
      label.style.overflow = 'hidden';
      label.style.textOverflow = 'ellipsis';
      selectedPill.appendChild(dot);
      selectedPill.appendChild(label);
    }

    function isToolbarFolder(node) {
      if (!node || node.type !== 'folder') return false;
      if (node.id === 'toolbar_____') return true;
      const title = String(node.title || '').toLowerCase();
      return title.includes('toolbar') || title.includes('工具栏');
    }

    function updateHistoryToggleUI() {
      historyToggleBtn.classList.toggle('is-on', historySuggestionsEnabled);
      historyToggleBtn.textContent = historySuggestionsEnabled ? 'History: ON' : 'History: OFF';
      targetsTitle.textContent = historySuggestionsEnabled
        ? 'Bookmarks · History · URL / Search'
        : 'Bookmarks · URL / Search';
      targetInputEl.placeholder = historySuggestionsEnabled
        ? '/ or f to search bookmarks, history, URL, or web…'
        : '/ or f to search bookmarks, URL, or web…';
    }

    function renderHints() {
      footerEl.textContent = '';
      const histLabel = historySuggestionsEnabled ? 'History: On' : 'History: Off';
      let hintSpecs;
      if (interactionMode === 'search') {
        hintSpecs = activePane === 'containers'
          ? [
              ['Enter', 'Pick & search'],
              ['Esc', 'Normal'],
              [isMac ? '↑↓ ⌃N⌃P' : '↑↓ Ctrl+N/P', 'Move'],
              ['Tab', 'To bookmarks']
            ]
          : [
              ['Enter', 'Open'],
              ['Esc', 'Normal'],
              [isMac ? '↑↓ ⌃N⌃P' : '↑↓ Ctrl+N/P', 'Move'],
              ['Tab', 'To containers']
            ];
      } else if (activePane === 'containers') {
        hintSpecs = [
          ['j/k', 'Move'],
          ['Enter / l / Tab / 1-9', 'Search/URL'],
          ['f / /', 'Filter'],
          ['n', 'Blank tab'],
          ['H', histLabel],
          ['Esc', 'Cancel']
        ];
      } else {
        hintSpecs = [
          ['j/k', 'Move'],
          ['Enter', 'Toggle/Open'],
          ['l / →', 'Expand/Open'],
          ['h / ←', 'Collapse/Back'],
          ['f / /', 'Search/Web'],
          ['o', 'Current tab'],
          ['H', histLabel],
          ['Esc', 'Cancel']
        ];
      }
      for (const [keyText, label] of hintSpecs) {
        const hint = document.createElement('span');
        hint.className = 'ts-cp-hint';
        const kbd = document.createElement('kbd');
        kbd.className = 'ts-cp-kbd';
        kbd.textContent = keyText;
        const text = document.createElement('span');
        text.textContent = label;
        hint.appendChild(kbd);
        hint.appendChild(text);
        footerEl.appendChild(hint);
      }
    }

    function syncVisualState() {
      containersPane.classList.toggle('is-active', activePane === 'containers');
      targetsPane.classList.toggle('is-active', activePane === 'targets');
      const isSearch = interactionMode === 'search';
      modeBadge.classList.toggle('is-search', isSearch);
      modeBadge.textContent = isSearch ? 'SEARCH' : 'NORMAL';
      containerSearchBar.classList.toggle('is-search', isSearch && activePane === 'containers');
      targetSearchBar.classList.toggle('is-search', isSearch && activePane === 'targets');
      updateHistoryToggleUI();
      renderHints();
    }

    function setActivePane(pane) {
      activePane = pane === 'targets' ? 'targets' : 'containers';
      syncVisualState();
    }

    function setMode(nextMode, { pane = activePane, selectAll = false } = {}) {
      if (destroyed) return;
      activePane = pane === 'targets' ? 'targets' : 'containers';
      interactionMode = nextMode === 'search' ? 'search' : 'normal';
      syncVisualState();

      withInternalFocus(() => {
        if (interactionMode === 'search') {
          const input = getActiveInput();
          input.focus();
          if (selectAll && input.value) {
            input.select();
          }
        } else {
          containerInputEl.blur();
          targetInputEl.blur();
          keySink.value = '';
          keySink.focus({ preventScroll: true });
        }
      });
    }

    function onWindowFocus() {
      if (destroyed || interactionMode !== 'normal') return;
      withInternalFocus(() => keySink.focus({ preventScroll: true }));
    }

    function close() {
      if (destroyed) return;
      destroyed = true;
      if (searchTimer) clearTimeout(searchTimer);
      if (pointerResetTimer) {
        clearTimeout(pointerResetTimer);
        pointerResetTimer = null;
      }
      window.removeEventListener('focus', onWindowFocus);
      if (!externalKeyboard) {
        window.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('keyup', stopEvent, true);
        window.removeEventListener('keypress', stopEvent, true);
      }
      if (typeof onClose === 'function') onClose();
    }

    function launch(containerItem, url) {
      if (opening) return;
      opening = true;
      const chosen = containerItem || getSelectedContainer();
      api
        .createTabInContainer(chosen.cookieStoreId, url || '')
        .finally(() => {
          if (typeof onPicked === 'function') {
            onPicked(chosen, url || '');
          } else {
            close();
          }
        });
    }

    function openInCurrentTab(url) {
      if (opening || !url || typeof api.openBookmark !== 'function') return;
      opening = true;
      api.openBookmark(url, 'current').finally(() => close());
    }

    function launchWebSearch(containerItem, query, openMode = 'new_tab') {
      if (opening || !query) return;
      opening = true;
      const chosen = containerItem || getSelectedContainer();
      const done = () => {
        if (typeof onPicked === 'function') {
          onPicked(chosen, query);
        } else {
          close();
        }
      };
      if (typeof api.searchWebInContainer === 'function') {
        api.searchWebInContainer(query, chosen.cookieStoreId, openMode).finally(done);
      } else {
        done();
      }
    }

    function toggleHistorySuggestions() {
      historySuggestionsEnabled = !historySuggestionsEnabled;
      syncVisualState();
      if (typeof api.setHistorySuggestions === 'function') {
        api.setHistorySuggestions(historySuggestionsEnabled).catch(() => {});
      }
      if (targetQuery.trim()) {
        applyTargetSearch(targetQuery);
      } else if (historySuggestionsEnabled && recentHistory.length === 0 && typeof api.getBookmarkTree === 'function') {
        api
          .getBookmarkTree()
          .then((res) => {
            if (destroyed) return;
            recentHistory = Array.isArray(res && res.recentHistory) ? res.recentHistory : [];
            if (!targetQuery.trim()) renderTreeView({ focusIndex: targetIndex });
          })
          .catch(() => {});
      } else {
        renderTreeView({ focusIndex: targetIndex });
      }
    }

    // ---- Left Column: Containers ----
    function updateContainerSelection(newIndex, scrollIntoView = true) {
      if (visibleContainers.length === 0) return;
      const clamped = ((newIndex % visibleContainers.length) + visibleContainers.length) % visibleContainers.length;
      const prevEl = containerRowEls[containerIndex];
      if (prevEl) prevEl.classList.remove('is-selected');
      containerIndex = clamped;
      selectedContainerId = visibleContainers[containerIndex].cookieStoreId;
      const nextEl = containerRowEls[containerIndex];
      if (nextEl) {
        nextEl.classList.add('is-selected');
        if (scrollIntoView) nextEl.scrollIntoView({ block: 'nearest' });
      }
      updateSelectedPill();
      renderTargetPreview(targetItems[targetIndex]);
    }

    function applyContainerFilter(query) {
      containerQuery = query;
      const tokens = matcher
        ? matcher.tokenizeQuery(query)
        : query.trim().toLowerCase().split(/\s+/).filter(Boolean);

      if (tokens.length === 0) {
        visibleContainers = allContainers.slice();
      } else {
        visibleContainers = allContainers.filter((item) => {
          const nameLower = String(item.name || item.cookieStoreId || '').toLowerCase();
          return tokens.every((token) => nameLower.includes(token));
        });
      }

      const existingIdx = visibleContainers.findIndex((c) => c.cookieStoreId === selectedContainerId);
      if (existingIdx !== -1) {
        containerIndex = existingIdx;
      } else if (visibleContainers.length > 0) {
        containerIndex = 0;
        selectedContainerId = visibleContainers[0].cookieStoreId;
      } else {
        containerIndex = 0;
      }

      if (!containersSupported) {
        containersCount.textContent = 'Disabled';
      } else if (containerQuery.trim()) {
        containersCount.textContent = `${visibleContainers.length}/${allContainers.length}`;
      } else {
        containersCount.textContent = String(allContainers.length);
      }

      containerListEl.textContent = '';
      containerRowEls.length = 0;

      if (visibleContainers.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ts-cp-empty';
        empty.textContent = `No match for "${containerQuery.trim()}"`;
        containerListEl.appendChild(empty);
        updateSelectedPill();
        return;
      }

      visibleContainers.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'ts-cp-row';
        if (index === containerIndex) row.classList.add('is-selected');

        const keyBadge = document.createElement('span');
        keyBadge.className = index < 9 ? 'ts-cp-key' : 'ts-cp-key is-empty';
        keyBadge.textContent = index < 9 ? String(index + 1) : '';
        row.appendChild(keyBadge);

        const dot = document.createElement('span');
        dot.className = 'ts-cp-dot';
        dot.style.backgroundColor = item.colorCode || '#94a3b8';
        row.appendChild(dot);

        const nameEl = document.createElement('span');
        nameEl.className = 'ts-cp-name';
        appendHighlightedText(nameEl, item.name || item.cookieStoreId, tokens);
        row.appendChild(nameEl);

        if (item.cookieStoreId === currentCookieStoreId) {
          const cur = document.createElement('span');
          cur.className = 'ts-cp-current';
          cur.textContent = 'Now';
          row.appendChild(cur);
        }

        row.addEventListener('mousemove', (e) => {
          if (lastPointerX === null || lastPointerY === null) {
            lastPointerX = e.clientX;
            lastPointerY = e.clientY;
            return;
          }
          if (e.clientX === lastPointerX && e.clientY === lastPointerY) return;
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
          if (activePane === 'containers' && containerIndex !== index) {
            updateContainerSelection(index, false);
          }
        });

        row.addEventListener('click', () => {
          updateContainerSelection(index, false);
          setMode('search', { pane: 'targets', selectAll: true });
        });

        containerListEl.appendChild(row);
        containerRowEls.push(row);
      });

      updateSelectedPill();
      renderTargetPreview(targetItems[targetIndex]);
    }

    // ---- Center Column: Bookmarks Tree / History / URL / Web Search ----
    function renderBreadcrumb() {
      breadcrumbEl.textContent = '';

      if (targetQuery.trim()) {
        const label = document.createElement('span');
        label.className = 'ts-cp-crumb is-current';
        const base = historySuggestionsEnabled
          ? `Matches: ${bookmarkMatchedCount} bookmarks · ${historyMatchedCount} history`
          : `Matches: ${bookmarkMatchedCount} bookmarks`;
        label.textContent = bookmarkMatchedCount + historyMatchedCount === 0
          ? `${base} · Enter to web search`
          : base;
        breadcrumbEl.appendChild(label);
        return;
      }

      const cur = targetItems[targetIndex];
      const hasPath = cur && (cur.type === 'history' || (Array.isArray(cur.pathTitles) && cur.pathTitles.length > 0));

      const rootCrumb = document.createElement('span');
      rootCrumb.className = !hasPath ? 'ts-cp-crumb is-current' : 'ts-cp-crumb';
      rootCrumb.textContent = 'Bookmarks';
      if (hasPath) {
        rootCrumb.addEventListener('click', () => {
          updateTargetSelection(0, true);
        });
      }
      breadcrumbEl.appendChild(rootCrumb);

      if (cur && cur.type === 'history') {
        const sep = document.createElement('span');
        sep.className = 'ts-cp-crumb-sep';
        sep.textContent = '›';
        breadcrumbEl.appendChild(sep);

        const histCrumb = document.createElement('span');
        histCrumb.className = 'ts-cp-crumb is-current';
        histCrumb.textContent = 'Recent History';
        breadcrumbEl.appendChild(histCrumb);
        return;
      }

      if (cur && Array.isArray(cur.pathTitles) && cur.pathTitles.length > 0) {
        const ancestorIds = Array.isArray(cur.ancestorIds) ? cur.ancestorIds : [];
        cur.pathTitles.forEach((folderTitle, i) => {
          const sep = document.createElement('span');
          sep.className = 'ts-cp-crumb-sep';
          sep.textContent = '›';
          breadcrumbEl.appendChild(sep);

          const isLast = i === cur.pathTitles.length - 1;
          const crumb = document.createElement('span');
          crumb.className = isLast ? 'ts-cp-crumb is-current' : 'ts-cp-crumb';
          crumb.textContent = folderTitle || 'Folder';
          const targetId = i < ancestorIds.length ? ancestorIds[i] : cur.id;
          if (!isLast && targetId) {
            crumb.addEventListener('click', () => {
              const idx = targetItems.findIndex((it) => it.id === targetId);
              if (idx !== -1) updateTargetSelection(idx, true);
            });
          }
          breadcrumbEl.appendChild(crumb);
        });
      }
    }

    function renderTargetPreview(item) {
      previewHead.textContent = '';
      previewList.textContent = '';

      const chosenContainer = getSelectedContainer();
      const addContainerPill = () => {
        const targetBadge = document.createElement('div');
        targetBadge.className = 'ts-cp-preview-target';
        const dot = document.createElement('span');
        dot.className = 'ts-cp-dot';
        dot.style.backgroundColor = chosenContainer.colorCode || '#94a3b8';
        const label = document.createElement('span');
        label.textContent = `Open in ${chosenContainer.name || chosenContainer.cookieStoreId}`;
        targetBadge.appendChild(dot);
        targetBadge.appendChild(label);
        previewHead.appendChild(targetBadge);
      };

      if (!item) {
        const title = document.createElement('div');
        title.className = 'ts-cp-preview-title';
        title.textContent = 'Nothing selected';
        previewHead.appendChild(title);
        addContainerPill();
        return;
      }

      if (item.type === 'folder') {
        const title = document.createElement('div');
        title.className = 'ts-cp-preview-title';
        title.textContent = item.title || 'Folder';
        const sub = document.createElement('div');
        sub.className = 'ts-cp-preview-sub';
        const children = Array.isArray(item.children) ? item.children : [];
        sub.textContent = `${children.length} items · ${item.count || 0} bookmarks total`;
        previewHead.appendChild(title);
        previewHead.appendChild(sub);

        if (children.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'ts-cp-empty';
          empty.textContent = 'Empty folder';
          previewList.appendChild(empty);
          return;
        }

        for (const child of children.slice(0, 60)) {
          const row = document.createElement('div');
          row.className = 'ts-cp-preview-row';
          row.appendChild(
            child.type === 'folder'
              ? createFolderIcon('ts-cp-icon is-folder')
              : createBookmarkIcon('ts-cp-icon is-bookmark')
          );
          const text = document.createElement('span');
          text.className = 'ts-cp-preview-row-text';
          text.textContent = child.title || child.url || 'Untitled';
          row.appendChild(text);
          if (child.type === 'folder') {
            const cnt = document.createElement('span');
            cnt.className = 'ts-cp-preview-row-count';
            cnt.textContent = `${child.count || 0} ›`;
            row.appendChild(cnt);
          }
          previewList.appendChild(row);
        }
        return;
      }

      if (item.type === 'web_search') {
        const title = document.createElement('div');
        title.className = 'ts-cp-preview-title';
        title.textContent = `Search "${item.query}"`;
        const sub = document.createElement('div');
        sub.className = 'ts-cp-preview-sub';
        sub.textContent = "Search with Firefox's default search engine.";
        previewHead.appendChild(title);
        previewHead.appendChild(sub);
        addContainerPill();
        return;
      }

      const title = document.createElement('div');
      title.className = 'ts-cp-preview-title';
      title.textContent = item.title || item.url || 'Untitled';
      previewHead.appendChild(title);

      if (item.type === 'history') {
        const sub = document.createElement('div');
        sub.className = 'ts-cp-preview-sub';
        const rel = formatRelativeTime(item.lastVisitTime);
        const visits = item.visitCount > 0 ? `Visited ${item.visitCount}×` : 'History';
        sub.textContent = rel ? `${visits} · ${rel}` : visits;
        previewHead.appendChild(sub);
      } else if (item.folder) {
        const sub = document.createElement('div');
        sub.className = 'ts-cp-preview-sub';
        sub.textContent = item.folder;
        previewHead.appendChild(sub);
      }

      if (item.url) {
        const urlEl = document.createElement('div');
        urlEl.className = 'ts-cp-preview-url';
        urlEl.textContent = item.url;
        previewHead.appendChild(urlEl);
      } else {
        const sub = document.createElement('div');
        sub.className = 'ts-cp-preview-sub';
        sub.textContent = 'Opens a blank new tab in the selected container.';
        previewHead.appendChild(sub);
      }

      addContainerPill();
    }

    function updateTargetSelection(newIndex, scrollIntoView = true) {
      if (targetItems.length === 0) {
        renderTargetPreview(null);
        return;
      }
      const clamped = ((newIndex % targetItems.length) + targetItems.length) % targetItems.length;
      const prevEl = targetRowEls[targetIndex];
      if (prevEl) prevEl.classList.remove('is-selected');
      targetIndex = clamped;
      const nextEl = targetRowEls[targetIndex];
      if (nextEl) {
        nextEl.classList.add('is-selected');
        if (scrollIntoView) nextEl.scrollIntoView({ block: 'nearest' });
      }
      if (!targetQuery.trim()) {
        renderBreadcrumb();
      }
      renderTargetPreview(targetItems[targetIndex]);
    }

    function renderTargetList(tokens = [], showFolderPath = false) {
      targetListEl.textContent = '';
      targetRowEls.length = 0;

      if (targetItems.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ts-cp-empty';
        empty.textContent = targetQuery.trim()
          ? `No matches for "${targetQuery.trim()}"`
          : 'This folder is empty';
        targetListEl.appendChild(empty);
        renderTargetPreview(null);
        return;
      }

      const isTreeMode = !targetQuery.trim();
      let renderedHistoryDivider = false;
      let renderedWebSearchDivider = false;

      targetItems.forEach((item, index) => {
        if (item.type === 'history' && !renderedHistoryDivider) {
          renderedHistoryDivider = true;
          const divider = document.createElement('div');
          divider.className = 'ts-cp-section-divider';
          divider.textContent = targetQuery.trim() ? 'History' : 'Recent History';
          targetListEl.appendChild(divider);
        }

        if (item.type === 'web_search' && !renderedWebSearchDivider && index > 0) {
          renderedWebSearchDivider = true;
          const divider = document.createElement('div');
          divider.className = 'ts-cp-section-divider';
          divider.textContent = 'Web Search';
          targetListEl.appendChild(divider);
        }

        const row = document.createElement('div');
        row.className = 'ts-cp-item';
        if (index === targetIndex) row.classList.add('is-selected');

        if (isTreeMode && item.depth > 0) {
          const guides = document.createElement('div');
          guides.className = 'ts-cp-tree-guides';
          for (let g = 0; g < item.depth; g += 1) {
            const indent = document.createElement('span');
            indent.className = 'ts-cp-indent';
            guides.appendChild(indent);
          }
          row.appendChild(guides);
        }

        if (isTreeMode && item.type === 'folder') {
          const twisty = document.createElement('span');
          twisty.className = 'ts-cp-twisty';
          twisty.textContent = item.isExpanded ? '▾' : '▸';
          row.appendChild(twisty);
        }

        if (item.type === 'folder') {
          row.appendChild(createFolderIcon());
        } else if (item.type === 'history') {
          row.appendChild(createHistoryIcon());
        } else if (item.type === 'url') {
          row.appendChild(createLinkIcon());
        } else if (item.type === 'web_search') {
          row.appendChild(createWebSearchIcon());
        } else if (item.type === 'blank') {
          row.appendChild(createPlusIcon());
        } else {
          row.appendChild(createBookmarkIcon());
        }

        const main = document.createElement('div');
        main.className = 'ts-cp-item-main';

        const titleRow = document.createElement('div');
        titleRow.className = 'ts-cp-item-title-row';

        const title = document.createElement('div');
        title.className = 'ts-cp-item-title';
        if ((item.type === 'bookmark' || item.type === 'history') && tokens.length > 0) {
          appendHighlightedText(title, item.title || item.url || 'Untitled', tokens);
        } else {
          title.textContent = item.title || item.url || 'Untitled';
        }
        titleRow.appendChild(title);

        if (item.type === 'url') {
          const pill = document.createElement('span');
          pill.className = 'ts-cp-pill is-url';
          pill.textContent = 'URL';
          titleRow.appendChild(pill);
        } else if (item.type === 'web_search') {
          const pill = document.createElement('span');
          pill.className = 'ts-cp-pill is-search';
          pill.textContent = 'Search';
          titleRow.appendChild(pill);
        } else if (item.type === 'history' && item.visitCount > 1) {
          const pill = document.createElement('span');
          pill.className = 'ts-cp-pill is-visits';
          pill.textContent = `${item.visitCount}×`;
          titleRow.appendChild(pill);
        }

        main.appendChild(titleRow);

        if ((item.type === 'bookmark' || item.type === 'history') && item.url) {
          const urlEl = document.createElement('div');
          urlEl.className = 'ts-cp-item-url';
          if (tokens.length > 0) {
            appendHighlightedText(urlEl, formatDisplayUrl(item.url), tokens);
          } else {
            urlEl.textContent = formatDisplayUrl(item.url);
          }
          main.appendChild(urlEl);

          if (item.type === 'bookmark' && showFolderPath && item.folder) {
            const folderEl = document.createElement('div');
            folderEl.className = 'ts-cp-item-folder';
            appendHighlightedText(folderEl, item.folder, tokens);
            main.appendChild(folderEl);
          }
        } else if (item.type === 'url' && item.url) {
          const urlEl = document.createElement('div');
          urlEl.className = 'ts-cp-item-url';
          urlEl.textContent = item.url;
          main.appendChild(urlEl);
        } else if (item.type === 'web_search') {
          const subEl = document.createElement('div');
          subEl.className = 'ts-cp-item-url';
          subEl.textContent = 'Default search engine';
          main.appendChild(subEl);
        }

        row.appendChild(main);

        if (item.type === 'folder') {
          const meta = document.createElement('span');
          meta.className = 'ts-cp-folder-meta';
          const cnt = document.createElement('span');
          cnt.textContent = String(item.count || 0);
          meta.appendChild(cnt);
          row.appendChild(meta);
        }

        row.addEventListener('mousemove', (e) => {
          if (lastPointerX === null || lastPointerY === null) {
            lastPointerX = e.clientX;
            lastPointerY = e.clientY;
            return;
          }
          if (e.clientX === lastPointerX && e.clientY === lastPointerY) return;
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
          if (activePane === 'targets' && targetIndex !== index) {
            updateTargetSelection(index, false);
          }
        });

        row.addEventListener('click', () => {
          setActivePane('targets');
          updateTargetSelection(index, false);
          activateTargetItem(item);
        });

        targetListEl.appendChild(row);
        targetRowEls.push(row);
      });

      const activeRow = targetRowEls[targetIndex];
      if (activeRow) activeRow.scrollIntoView({ block: 'nearest' });
      renderTargetPreview(targetItems[targetIndex]);
    }

    function renderTreeView({ focusIndex = 0, focusId = null } = {}) {
      const nextItems = [
        {
          id: '__blank__',
          type: 'blank',
          title: 'New Blank Tab',
          url: '',
          depth: 0,
          parentId: null,
          pathTitles: []
        }
      ];

      const visibleTree = matcher && typeof matcher.flattenVisibleBookmarkTree === 'function'
        ? matcher.flattenVisibleBookmarkTree(bookmarkTree, expandedFolderIds)
        : [];
      for (const node of visibleTree) {
        nextItems.push(node);
      }

      if (historySuggestionsEnabled && recentHistory.length > 0) {
        for (const h of recentHistory) {
          nextItems.push({ ...h, depth: 0, parentId: null });
        }
      }

      targetItems = nextItems;
      if (focusId !== null) {
        const foundIdx = targetItems.findIndex((it) => it.id === focusId);
        targetIndex = foundIdx !== -1
          ? foundIdx
          : Math.max(0, Math.min(focusIndex, Math.max(0, targetItems.length - 1)));
      } else {
        targetIndex = Math.max(0, Math.min(focusIndex, Math.max(0, targetItems.length - 1)));
      }
      targetsCount.textContent = `${totalBookmarkCount}`;
      renderBreadcrumb();
      renderTargetList([], false);
      renderHints();
    }

    function applyTargetSearch(query) {
      targetQuery = query;
      const trimmed = query.trim();
      if (!trimmed) {
        pendingTargetSearchPromise = null;
        renderTreeView({ focusIndex: 0 });
        return Promise.resolve();
      }

      const tokens = matcher
        ? matcher.tokenizeQuery(query)
        : trimmed.toLowerCase().split(/\s+/).filter(Boolean);
      const directUrl = matcher && typeof matcher.parseDirectUrl === 'function'
        ? matcher.parseDirectUrl(trimmed)
        : null;

      const seq = ++searchSeq;
      const promise = typeof api.searchBookmarks === 'function'
        ? api
            .searchBookmarks(query, historySuggestionsEnabled)
            .catch(() => ({ totalCount: totalBookmarkCount, matchedCount: 0, results: [], historyResults: [], historyMatchedCount: 0 }))
        : Promise.resolve({ totalCount: totalBookmarkCount, matchedCount: 0, results: [], historyResults: [], historyMatchedCount: 0 });

      const runPromise = promise
        .then((res) => {
          if (destroyed || seq !== searchSeq) return;
          const bmList = Array.isArray(res && res.results) ? res.results : [];
          const hList = historySuggestionsEnabled && Array.isArray(res && res.historyResults)
            ? res.historyResults
            : [];
          totalBookmarkCount = typeof (res && res.totalCount) === 'number' ? res.totalCount : totalBookmarkCount;
          bookmarkMatchedCount = typeof (res && res.matchedCount) === 'number' ? res.matchedCount : bmList.length;
          historyMatchedCount = typeof (res && res.historyMatchedCount) === 'number' ? res.historyMatchedCount : hList.length;

          const nextItems = [];
          if (directUrl) {
            nextItems.push({ type: 'url', title: `Open ${directUrl}`, url: directUrl });
          }
          for (const bm of bmList) {
            nextItems.push({
              type: 'bookmark',
              title: bm.title || bm.url || 'Untitled',
              url: bm.url,
              folder: bm.folder || ''
            });
          }
          for (const h of hList) {
            nextItems.push(h);
          }
          if (!directUrl) {
            nextItems.push({
              type: 'web_search',
              title: `Search "${trimmed}"`,
              query: trimmed,
              url: ''
            });
          }

          targetItems = nextItems;
          targetIndex = 0;
          targetsCount.textContent = `${bookmarkMatchedCount + historyMatchedCount}`;
          renderBreadcrumb();
          renderTargetList(tokens, true);
          renderHints();
        })
        .finally(() => {
          if (pendingTargetSearchPromise === runPromise) {
            pendingTargetSearchPromise = null;
          }
        });
      pendingTargetSearchPromise = runPromise;
      return runPromise;
    }

    function toggleFolder(folderItem) {
      if (!folderItem || folderItem.type !== 'folder') return;
      if (expandedFolderIds.has(folderItem.id)) {
        expandedFolderIds.delete(folderItem.id);
      } else {
        expandedFolderIds.add(folderItem.id);
      }
      renderTreeView({ focusId: folderItem.id });
    }

    function expandOrDescendFolder(folderItem) {
      if (!folderItem || folderItem.type !== 'folder') return;
      if (!expandedFolderIds.has(folderItem.id)) {
        expandedFolderIds.add(folderItem.id);
        renderTreeView({ focusId: folderItem.id });
        return;
      }
      const next = targetItems[targetIndex + 1];
      if (next && next.parentId === folderItem.id) {
        updateTargetSelection(targetIndex + 1, true);
      }
    }

    function activateTargetItem(item, { viaRightKey = false } = {}) {
      if (!item) return;
      if (item.type === 'folder') {
        if (viaRightKey) {
          expandOrDescendFolder(item);
        } else {
          toggleFolder(item);
        }
        return;
      }
      if (item.type === 'web_search') {
        launchWebSearch(getSelectedContainer(), item.query, 'new_tab');
        return;
      }
      launch(getSelectedContainer(), item.url || '');
    }

    function stepBackInTargets() {
      if (targetQuery.trim()) {
        targetQuery = '';
        targetInputEl.value = '';
        renderTreeView({ focusIndex: 0 });
        return;
      }
      const cur = targetItems[targetIndex];
      if (cur && cur.type === 'folder' && cur.isExpanded) {
        expandedFolderIds.delete(cur.id);
        renderTreeView({ focusId: cur.id });
        return;
      }
      if (cur && cur.parentId) {
        const parentIdx = targetItems.findIndex((it) => it.id === cur.parentId);
        if (parentIdx !== -1) {
          updateTargetSelection(parentIdx, true);
          return;
        }
      }
      setActivePane('containers');
    }

    function moveInActivePane(delta) {
      if (activePane === 'targets') {
        updateTargetSelection(targetIndex + delta, true);
      } else {
        updateContainerSelection(containerIndex + delta, true);
      }
    }

    // ---- Keyboard ----
    function onKeyDown(e) {
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (e.isComposing || e.keyCode === 229) return;

      const isDown =
        e.key === 'ArrowDown' ||
        (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyN' || e.key.toLowerCase() === 'n'));

      const isUp =
        e.key === 'ArrowUp' ||
        (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.key.toLowerCase() === 'p'));

      const isEnter = e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey;
      const isShiftEnter = e.key === 'Enter' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey;

      if (interactionMode === 'search') {
        if (isEnter && activePane === 'targets') {
          e.preventDefault();
          const openSelected = () => {
            if (!destroyed && targetItems[targetIndex]) {
              activateTargetItem(targetItems[targetIndex], { viaRightKey: false });
            }
          };
          if (searchTimer || targetInputEl.value !== targetQuery) {
            if (searchTimer) {
              clearTimeout(searchTimer);
              searchTimer = null;
            }
            applyTargetSearch(targetInputEl.value).then(openSelected);
          } else if (pendingTargetSearchPromise) {
            pendingTargetSearchPromise.then(openSelected);
          } else {
            openSelected();
          }
          return;
        }
        if (isEnter && activePane === 'containers') {
          e.preventDefault();
          setMode('search', { pane: 'targets', selectAll: true });
          return;
        }
        if (isEnter || e.key === 'Escape') {
          e.preventDefault();
          setMode('normal', { pane: activePane });
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          if (activePane === 'containers') {
            setMode('search', { pane: 'targets', selectAll: true });
          } else {
            setMode('normal', { pane: 'containers' });
          }
          return;
        }
        if (isDown) {
          e.preventDefault();
          moveInActivePane(1);
          return;
        }
        if (isUp) {
          e.preventDefault();
          moveInActivePane(-1);
          return;
        }
        return;
      }

      // Normal mode
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.shiftKey && (e.code === 'KeyH' || e.key === 'H')) {
        e.preventDefault();
        toggleHistorySuggestions();
        return;
      }

      if (isDown || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyJ' || e.key === 'j'))) {
        e.preventDefault();
        moveInActivePane(1);
        return;
      }

      if (isUp || (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || e.key === 'k'))) {
        e.preventDefault();
        moveInActivePane(-1);
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        if (activePane === 'containers') {
          setMode('search', { pane: 'targets', selectAll: true });
        } else {
          setActivePane('containers');
        }
        return;
      }

      if (
        !e.ctrlKey && !e.metaKey && !e.altKey &&
        (e.key === '/' || (!e.shiftKey && (e.code === 'KeyF' || e.key === 'f')))
      ) {
        e.preventDefault();
        setMode('search', { pane: activePane, selectAll: true });
        return;
      }

      if (activePane === 'containers') {
        if (
          isEnter ||
          (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyL' || e.key === 'l')) ||
          (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === 'ArrowRight')
        ) {
          e.preventDefault();
          setMode('search', { pane: 'targets', selectAll: true });
          return;
        }
        if (
          isShiftEnter ||
          (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyN' || e.key === 'n'))
        ) {
          e.preventDefault();
          launch(getSelectedContainer(), '');
          return;
        }
        if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && e.key >= '1' && e.key <= '9') {
          e.preventDefault();
          const idx = Number(e.key) - 1;
          if (visibleContainers[idx]) {
            updateContainerSelection(idx, false);
            setMode('search', { pane: 'targets', selectAll: true });
          }
          return;
        }
      } else {
        if (isEnter) {
          e.preventDefault();
          if (targetItems[targetIndex]) activateTargetItem(targetItems[targetIndex], { viaRightKey: false });
          return;
        }
        if (
          (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyL' || e.key === 'l')) ||
          (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === 'ArrowRight')
        ) {
          e.preventDefault();
          if (targetItems[targetIndex]) activateTargetItem(targetItems[targetIndex], { viaRightKey: true });
          return;
        }
        if (
          (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyH' || e.key === 'h')) ||
          (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'ArrowLeft' || e.key === 'Backspace'))
        ) {
          e.preventDefault();
          stepBackInTargets();
          return;
        }
        if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.code === 'KeyO' || e.key === 'o')) {
          e.preventDefault();
          const cur = targetItems[targetIndex];
          if (cur && cur.type === 'web_search') {
            launchWebSearch(getSelectedContainer(), cur.query, 'current');
          } else if (cur && cur.url) {
            openInCurrentTab(cur.url);
          }
          return;
        }
        if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && e.key >= '1' && e.key <= '9') {
          e.preventDefault();
          const idx = Number(e.key) - 1;
          const chosen = visibleContainers[idx];
          if (chosen) {
            updateContainerSelection(idx, false);
            const cur = targetItems[targetIndex];
            if (cur && cur.type === 'web_search') {
              launchWebSearch(chosen, cur.query, 'new_tab');
            } else if (cur && cur.type !== 'folder') {
              launch(chosen, cur.url || '');
            }
          }
          return;
        }
      }

      if (!e.metaKey && !e.ctrlKey) {
        e.preventDefault();
      }
    }

    function stopEvent(e) {
      e.stopPropagation();
      e.stopImmediatePropagation();
    }

    window.addEventListener('focus', onWindowFocus);
    if (!externalKeyboard) {
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('keyup', stopEvent, true);
      window.addEventListener('keypress', stopEvent, true);
    }

    historyToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleHistorySuggestions();
      if (interactionMode === 'normal') {
        withInternalFocus(() => keySink.focus({ preventScroll: true }));
      }
    });

    rootEl.addEventListener('mousedown', () => {
      pointerDownInside = true;
      if (pointerResetTimer) clearTimeout(pointerResetTimer);
      pointerResetTimer = setTimeout(() => {
        pointerDownInside = false;
        pointerResetTimer = null;
      }, 300);
    }, true);

    rootEl.addEventListener('mouseup', clearPointerFlagSoon, true);

    function handleSearchInputBlur(e, pane) {
      if (destroyed || interactionMode !== 'search' || activePane !== pane || internalFocusChange || pointerDownInside) {
        return;
      }
      if (e.relatedTarget !== null || !document.hasFocus()) return;
      setMode('normal', { pane });
      setTimeout(() => {
        if (!destroyed && interactionMode === 'normal') {
          withInternalFocus(() => keySink.focus({ preventScroll: true }));
        }
      }, 0);
    }

    // Vimium's InsertMode intercepts Escape before our keydown runs and calls blur().
    keySink.addEventListener('blur', (e) => {
      if (destroyed || interactionMode !== 'normal' || internalFocusChange || pointerDownInside) return;
      if (e.relatedTarget !== null || !document.hasFocus()) return;
      close();
    });

    containerInputEl.addEventListener('blur', (e) => handleSearchInputBlur(e, 'containers'));
    targetInputEl.addEventListener('blur', (e) => handleSearchInputBlur(e, 'targets'));

    containerInputEl.addEventListener('focus', () => {
      if (!destroyed && (interactionMode !== 'search' || activePane !== 'containers')) {
        setMode('search', { pane: 'containers', selectAll: false });
      }
    });

    targetInputEl.addEventListener('focus', () => {
      if (!destroyed && (interactionMode !== 'search' || activePane !== 'targets')) {
        setMode('search', { pane: 'targets', selectAll: false });
      }
    });

    containerInputEl.addEventListener('input', () => {
      applyContainerFilter(containerInputEl.value);
    });

    targetInputEl.addEventListener('input', () => {
      if (searchTimer) clearTimeout(searchTimer);
      const val = targetInputEl.value;
      searchTimer = setTimeout(() => {
        searchTimer = null;
        applyTargetSearch(val);
      }, 30);
    });

    modalEl.addEventListener('mouseup', (e) => {
      if (destroyed || interactionMode !== 'normal') return;
      const path = e.composedPath();
      if (path.includes(containerInputEl) || path.includes(targetInputEl) || path.includes(historyToggleBtn)) {
        return;
      }
      setTimeout(() => {
        if (!destroyed && interactionMode === 'normal') {
          withInternalFocus(() => keySink.focus({ preventScroll: true }));
        }
      }, 0);
    });

    if (mode === 'overlay') {
      rootEl.addEventListener('mousedown', (e) => {
        if (e.target === rootEl) {
          e.preventDefault();
          close();
        }
      });
    }

    syncVisualState();

    api
      .getContainers()
      .then((res) => {
        if (destroyed) return;
        allContainers = Array.isArray(res && res.items) ? res.items : [];
        currentCookieStoreId = (res && res.currentCookieStoreId) || 'firefox-default';
        selectedContainerId = allContainers[0] ? allContainers[0].cookieStoreId : 'firefox-default';
        containersSupported = Boolean(!res || res.supported !== false);
        applyContainerFilter(containerQuery);
      })
      .catch(() => {
        if (destroyed) return;
        containersCount.textContent = 'Error';
        applyContainerFilter(containerQuery);
      });

    if (typeof api.getBookmarkTree === 'function') {
      api
        .getBookmarkTree()
        .then((res) => {
          if (destroyed) return;
          bookmarkTree = Array.isArray(res && res.tree) ? res.tree : [];
          totalBookmarkCount = typeof (res && res.totalCount) === 'number' ? res.totalCount : 0;
          if (typeof (res && res.historySuggestionsEnabled) === 'boolean') {
            historySuggestionsEnabled = res.historySuggestionsEnabled;
          }
          recentHistory = Array.isArray(res && res.recentHistory) ? res.recentHistory : [];
          expandedFolderIds.clear();
          for (const node of bookmarkTree) {
            if (isToolbarFolder(node)) {
              expandedFolderIds.add(node.id);
            }
          }
          syncVisualState();
          renderTreeView({ focusIndex: 0 });
        })
        .catch(() => {
          renderTreeView({ focusIndex: 0 });
        });
    } else {
      renderTreeView({ focusIndex: 0 });
    }

    withInternalFocus(() => keySink.focus({ preventScroll: true }));
    setTimeout(() => {
      if (!destroyed && interactionMode === 'normal') {
        withInternalFocus(() => keySink.focus({ preventScroll: true }));
      }
    }, 0);

    return {
      focus: () =>
        withInternalFocus(() =>
          interactionMode === 'search' ? getActiveInput().focus() : keySink.focus({ preventScroll: true })
        ),
      handleKeyDown: onKeyDown,
      handleKeyPass: stopEvent,
      destroy: close
    };
  }

  root.TabPeekContainerPicker = { createContainerPickerController };
})(typeof globalThis !== 'undefined' ? globalThis : self);
