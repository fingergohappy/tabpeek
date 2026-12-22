(function (root) {
  'use strict';

  const MAX_CONTENT_CHARS = 40000;
  const PREVIEW_EXCERPT_CHARS = 320;

  function normalizeText(raw) {
    if (typeof raw !== 'string') return '';
    return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_CONTENT_CHARS);
  }

  function tokenizeQuery(query) {
    if (typeof query !== 'string') return [];
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    return trimmed.split(/\s+/).filter(Boolean);
  }

  function findHighlightRanges(text, tokens) {
    if (typeof text !== 'string' || !text || !Array.isArray(tokens) || tokens.length === 0) {
      return [];
    }

    const lower = text.toLowerCase();
    const rawRanges = [];
    const uniqueTokens = Array.from(new Set(tokens.filter((t) => typeof t === 'string' && t.length > 0)));

    for (const token of uniqueTokens) {
      const needle = token.toLowerCase();
      let fromIndex = 0;
      while (fromIndex < lower.length) {
        const idx = lower.indexOf(needle, fromIndex);
        if (idx === -1) break;
        rawRanges.push({ start: idx, end: idx + needle.length });
        fromIndex = idx + needle.length;
      }
    }

    if (rawRanges.length === 0) return [];

    rawRanges.sort((a, b) => a.start - b.start || b.end - a.end);

    const merged = [rawRanges[0]];
    for (let i = 1; i < rawRanges.length; i += 1) {
      const prev = merged[merged.length - 1];
      const curr = rawRanges[i];
      if (curr.start <= prev.end) {
        if (curr.end > prev.end) prev.end = curr.end;
      } else {
        merged.push(curr);
      }
    }
    return merged;
  }

  function extractSnippets(text, tokens, maxSnippets = 2, radius = 65) {
    if (typeof text !== 'string' || !text || !Array.isArray(tokens) || tokens.length === 0) {
      return [];
    }

    const lower = text.toLowerCase();
    const uniqueTokens = Array.from(new Set(tokens.filter((t) => typeof t === 'string' && t.length > 0)));
    const firstHits = [];
    const extraHits = [];

    for (const token of uniqueTokens) {
      const needle = token.toLowerCase();
      let pos = lower.indexOf(needle);
      let count = 0;
      while (pos !== -1 && count < 4) {
        const hit = { start: pos, end: pos + needle.length };
        if (count === 0) {
          firstHits.push(hit);
        } else {
          extraHits.push(hit);
        }
        pos = lower.indexOf(needle, pos + needle.length);
        count += 1;
      }
    }

    const hits = [
      ...firstHits.sort((a, b) => a.start - b.start),
      ...extraHits.sort((a, b) => a.start - b.start)
    ];

    if (hits.length === 0) return [];

    const windows = [];
    for (const hit of hits) {
      // Skip if the matched keyword itself is already visible in an existing snippet window.
      const covered = windows.some((w) => hit.start >= w.start && hit.end <= w.end);
      if (covered) continue;

      let start = Math.max(0, hit.start - radius);
      let end = Math.min(text.length, hit.end + radius);

      // Avoid duplicating surrounding text from an already selected window.
      const overlapping = windows.find((w) => start < w.end && end > w.start);
      if (overlapping) {
        if (hit.start >= overlapping.end) {
          start = Math.max(overlapping.end, hit.start - 16);
        } else if (hit.end <= overlapping.start) {
          end = Math.min(overlapping.start, hit.end + 16);
        }
      }

      if (end <= start) continue;
      windows.push({ start, end });
      if (windows.length >= maxSnippets) break;
    }

    windows.sort((a, b) => a.start - b.start);

    return windows.map(({ start, end }) => {
      const prefix = start > 0 ? '…' : '';
      const suffix = end < text.length ? '…' : '';
      return `${prefix}${text.slice(start, end).trim()}${suffix}`;
    });
  }

  function toOutputTab(tab, score, matchedIn, snippets) {
    const contentText = typeof tab.contentText === 'string' ? tab.contentText : '';
    return {
      id: tab.id,
      windowId: tab.windowId,
      index: Number.isInteger(tab.index) ? tab.index : 0,
      title: tab.title || '',
      url: tab.url || '',
      favIconUrl: tab.favIconUrl || '',
      active: Boolean(tab.active),
      pinned: Boolean(tab.pinned),
      audible: Boolean(tab.audible),
      discarded: Boolean(tab.discarded),
      lastAccessed: Number(tab.lastAccessed) || 0,
      hasCachedPreview: Boolean(tab.hasCachedPreview),
      container: tab.container || null,
      score,
      matchedIn,
      snippets,
      previewExcerpt: contentText.slice(0, PREVIEW_EXCERPT_CHARS)
    };
  }

  function scoreAndFilterTabs(tabs, query, options = {}) {
    if (!Array.isArray(tabs)) return [];

    const currentWindowId = options && Number.isInteger(options.currentWindowId)
      ? options.currentWindowId
      : null;
    const normalizedQuery = typeof query === 'string' ? query.trim().toLowerCase() : '';
    const tokens = tokenizeQuery(normalizedQuery);

    if (tokens.length === 0) {
      return tabs
        .map((tab) =>
          toOutputTab(tab, 0, { title: false, url: false, content: false }, [])
        )
        .sort((a, b) => {
          if (currentWindowId !== null) {
            const aCurrent = a.windowId === currentWindowId ? 0 : 1;
            const bCurrent = b.windowId === currentWindowId ? 0 : 1;
            if (aCurrent !== bCurrent) return aCurrent - bCurrent;
          }
          if (a.windowId !== b.windowId) {
            return (Number(a.windowId) || 0) - (Number(b.windowId) || 0);
          }
          if (a.pinned !== b.pinned) {
            return a.pinned ? -1 : 1;
          }
          if (a.index !== b.index) {
            return a.index - b.index;
          }
          return b.lastAccessed - a.lastAccessed;
        });
    }

    const matched = [];
    for (const tab of tabs) {
      const title = tab.title || '';
      const url = tab.url || '';
      const contentText = typeof tab.contentText === 'string' ? tab.contentText : '';

      const titleLower = title.toLowerCase();
      const urlLower = url.toLowerCase();
      const contentLower = contentText.toLowerCase();

      let allMatched = true;
      let score = 0;
      const matchedIn = { title: false, url: false, content: false };

      for (const token of tokens) {
        const inTitle = titleLower.includes(token);
        const inUrl = urlLower.includes(token);
        const inContent = contentLower.includes(token);

        if (!inTitle && !inUrl && !inContent) {
          allMatched = false;
          break;
        }

        if (inTitle) {
          matchedIn.title = true;
          score += titleLower.startsWith(token) ? 120 : 80;
        }
        if (inUrl) {
          matchedIn.url = true;
          score += 45;
        }
        if (inContent) {
          matchedIn.content = true;
          score += 20;
        }
      }

      if (!allMatched) continue;

      if (titleLower.includes(normalizedQuery)) {
        score += 100;
      }
      if (contentLower.includes(normalizedQuery)) {
        score += 30;
      }

      const snippets = matchedIn.content
        ? extractSnippets(contentText, tokens, 2, 65)
        : [];

      matched.push(toOutputTab(tab, score, matchedIn, snippets));
    }

    matched.sort((a, b) => b.score - a.score || b.lastAccessed - a.lastAccessed);
    return matched;
  }

  function computeMoveOperations(allTabs, targetTabIds, direction) {
    if (!Array.isArray(allTabs) || !Array.isArray(targetTabIds) || targetTabIds.length === 0) {
      return [];
    }
    if (direction !== 'up' && direction !== 'down') {
      return [];
    }

    const targetSet = new Set(targetTabIds.filter((id) => Number.isInteger(id)));
    if (targetSet.size === 0) return [];

    // Group by (windowId, pinned) so tabs never cross window or pinned boundaries.
    const groups = new Map();
    for (const tab of allTabs) {
      if (!tab || !Number.isInteger(tab.id)) continue;
      const winId = tab.windowId;
      const pinnedKey = tab.pinned ? 1 : 0;
      const key = `${winId}:${pinnedKey}`;
      if (!groups.has(key)) {
        groups.set(key, { windowId: winId, tabs: [] });
      }
      groups.get(key).tabs.push(tab);
    }

    const operations = [];
    for (const groupInfo of groups.values()) {
      const group = groupInfo.tabs.slice().sort((a, b) => {
        const ai = Number.isInteger(a.index) ? a.index : 0;
        const bi = Number.isInteger(b.index) ? b.index : 0;
        return ai - bi;
      });

      const positions = [];
      const orderedIds = [];
      for (let i = 0; i < group.length; i += 1) {
        if (targetSet.has(group[i].id)) {
          positions.push(i);
          orderedIds.push(group[i].id);
        }
      }

      if (orderedIds.length === 0) continue;

      const groupStart = Number.isInteger(group[0].index) ? group[0].index : 0;
      const len = group.length;
      const count = orderedIds.length;

      let newStartPos;
      if (direction === 'up') {
        newStartPos = Math.max(0, positions[0] - 1);
      } else {
        const endPos = Math.min(len - 1, positions[count - 1] + 1);
        newStartPos = endPos - count + 1;
      }

      let alreadyPlaced = true;
      for (let i = 0; i < count; i += 1) {
        if (positions[i] !== newStartPos + i) {
          alreadyPlaced = false;
          break;
        }
      }
      if (alreadyPlaced) continue;

      operations.push({
        windowId: groupInfo.windowId,
        tabIds: orderedIds,
        index: groupStart + newStartPos
      });
    }

    return operations;
  }

  function scoreAndFilterBookmarks(bookmarks, query, limit = 200) {
    if (!Array.isArray(bookmarks)) {
      return { matchedCount: 0, results: [] };
    }

    const normalizedQuery = typeof query === 'string' ? query.trim().toLowerCase() : '';
    const tokens = tokenizeQuery(normalizedQuery);
    const maxItems = Number.isInteger(limit) && limit > 0 ? limit : 200;

    if (tokens.length === 0) {
      const sorted = bookmarks
        .slice()
        .sort((a, b) => (Number(b.dateAdded) || 0) - (Number(a.dateAdded) || 0));
      return {
        matchedCount: sorted.length,
        results: sorted.slice(0, maxItems)
      };
    }

    const scored = [];
    for (const bm of bookmarks) {
      const title = bm.title || '';
      const url = bm.url || '';
      const folder = bm.folder || '';

      const titleLower = title.toLowerCase();
      const urlLower = url.toLowerCase();
      const folderLower = folder.toLowerCase();

      let allMatched = true;
      let score = 0;

      for (const token of tokens) {
        const inTitle = titleLower.includes(token);
        const inFolder = folderLower.includes(token);
        const inUrl = urlLower.includes(token);

        if (!inTitle && !inFolder && !inUrl) {
          allMatched = false;
          break;
        }

        if (inTitle) {
          score += titleLower.startsWith(token) ? 120 : 80;
        }
        if (inFolder) {
          score += 50;
        }
        if (inUrl) {
          score += 40;
        }
      }

      if (!allMatched) continue;

      if (titleLower.includes(normalizedQuery)) {
        score += 100;
      }

      scored.push({
        bm,
        score,
        dateAdded: Number(bm.dateAdded) || 0
      });
    }

    scored.sort((a, b) => b.score - a.score || b.dateAdded - a.dateAdded);
    return {
      matchedCount: scored.length,
      results: scored.slice(0, maxItems).map((entry) => entry.bm)
    };
  }

  function parseDirectUrl(rawInput) {
    if (typeof rawInput !== 'string') return null;
    const trimmed = rawInput.trim();
    if (!trimmed || /\s/.test(trimmed)) return null;

    if (/^(https?|file):\/\//i.test(trimmed) || /^about:[a-z0-9:_-]+/i.test(trimmed)) {
      if (/^about:/i.test(trimmed)) return trimmed;
      try {
        return new URL(trimmed).href;
      } catch {
        return null;
      }
    }

    if (/^localhost(:\d{1,5})?(\/.*)?$/i.test(trimmed)) {
      try {
        return new URL(`http://${trimmed}`).href;
      } catch {
        return null;
      }
    }

    if (/^\d{1,3}(\.\d{1,3}){3}(:\d{1,5})?(\/.*)?$/.test(trimmed)) {
      try {
        return new URL(`http://${trimmed}`).href;
      } catch {
        return null;
      }
    }

    if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(:\d{1,5})?(\/.*)?$/i.test(trimmed)) {
      try {
        return new URL(`https://${trimmed}`).href;
      } catch {
        return null;
      }
    }

    return null;
  }

  function buildBookmarkTree(rawNodes) {
    if (!Array.isArray(rawNodes)) return [];

    function walk(nodes, folderParts, isTopLevel) {
      const result = [];
      for (const node of nodes) {
        if (!node) continue;
        if (node.url) {
          const lowerUrl = String(node.url).toLowerCase();
          if (lowerUrl.startsWith('place:') || lowerUrl.startsWith('javascript:')) {
            continue;
          }
          result.push({
            id: node.id,
            type: 'bookmark',
            title: node.title || node.url,
            url: node.url,
            folder: folderParts.join(' › '),
            dateAdded: Number(node.dateAdded) || 0
          });
        } else if (Array.isArray(node.children)) {
          const isInvisibleRoot = node.id === 'root________' || (!node.title && isTopLevel);
          if (isInvisibleRoot) {
            result.push(...walk(node.children, folderParts, true));
            continue;
          }
          const title = node.title || 'Folder';
          const nextParts = [...folderParts, title];
          const children = walk(node.children, nextParts, false);
          let count = 0;
          for (const child of children) {
            count += child.type === 'folder' ? child.count : 1;
          }
          // Skip empty Firefox top-level system folders (e.g. unused Mobile Bookmarks)
          if (isTopLevel && children.length === 0) {
            continue;
          }
          result.push({
            id: node.id,
            type: 'folder',
            title,
            folder: folderParts.join(' › '),
            children,
            count
          });
        }
      }
      return result;
    }

    return walk(rawNodes, [], true);
  }

  function flattenBookmarkTreeNodes(treeNodes, out = []) {
    if (!Array.isArray(treeNodes)) return out;
    for (const node of treeNodes) {
      if (!node) continue;
      if (node.type === 'bookmark' && node.url) {
        out.push({
          id: node.id,
          title: node.title,
          url: node.url,
          folder: node.folder || '',
          dateAdded: Number(node.dateAdded) || 0
        });
      } else if (node.type === 'folder' && Array.isArray(node.children)) {
        flattenBookmarkTreeNodes(node.children, out);
      }
    }
    return out;
  }

  function flattenVisibleBookmarkTree(treeNodes, expandedIds) {
    if (!Array.isArray(treeNodes)) return [];
    const expandedSet = expandedIds instanceof Set
      ? expandedIds
      : new Set(Array.isArray(expandedIds) ? expandedIds : []);
    const out = [];

    function walk(nodes, depth, parentId, ancestorIds, ancestorTitles) {
      if (!Array.isArray(nodes)) return;
      for (const node of nodes) {
        if (!node) continue;
        if (node.type === 'folder') {
          const isExpanded = expandedSet.has(node.id);
          const nextAncestorIds = [...ancestorIds, node.id];
          const nextAncestorTitles = [...ancestorTitles, node.title || 'Folder'];
          out.push({
            ...node,
            depth,
            parentId,
            isExpanded,
            ancestorIds,
            ancestorTitles,
            pathTitles: nextAncestorTitles
          });
          if (isExpanded && Array.isArray(node.children)) {
            walk(node.children, depth + 1, node.id, nextAncestorIds, nextAncestorTitles);
          }
        } else if (node.type === 'bookmark') {
          out.push({
            ...node,
            depth,
            parentId,
            isExpanded: false,
            ancestorIds,
            ancestorTitles,
            pathTitles: ancestorTitles
          });
        }
      }
    }

    walk(treeNodes, 0, null, [], []);
    return out;
  }

  function scoreAndFilterHistory(historyItems, query, excludeUrls = [], limit = 30) {
    if (!Array.isArray(historyItems)) {
      return { matchedCount: 0, results: [] };
    }

    const excludeSet = new Set(Array.isArray(excludeUrls) ? excludeUrls : []);
    const blockedPrefixes = ['about:', 'moz-extension:', 'javascript:', 'data:', 'place:'];
    const normalizedQuery = typeof query === 'string' ? query.trim().toLowerCase() : '';
    const tokens = tokenizeQuery(normalizedQuery);
    const maxItems = Number.isInteger(limit) && limit > 0 ? limit : 30;

    const seenUrls = new Set();
    const candidates = [];
    for (const item of historyItems) {
      if (!item || typeof item.url !== 'string' || !item.url) continue;
      const lowerUrl = item.url.toLowerCase();
      if (blockedPrefixes.some((p) => lowerUrl.startsWith(p))) continue;
      if (excludeSet.has(item.url) || seenUrls.has(item.url)) continue;
      seenUrls.add(item.url);
      candidates.push({
        id: item.id || item.url,
        type: 'history',
        title: item.title || item.url,
        url: item.url,
        visitCount: Number(item.visitCount) || 0,
        lastVisitTime: Number(item.lastVisitTime) || 0
      });
    }

    if (tokens.length === 0) {
      candidates.sort((a, b) => b.lastVisitTime - a.lastVisitTime);
      return {
        matchedCount: candidates.length,
        results: candidates.slice(0, maxItems)
      };
    }

    const scored = [];
    for (const entry of candidates) {
      const titleLower = entry.title.toLowerCase();
      const urlLower = entry.url.toLowerCase();

      let allMatched = true;
      let score = 0;

      for (const token of tokens) {
        const inTitle = titleLower.includes(token);
        const inUrl = urlLower.includes(token);
        if (!inTitle && !inUrl) {
          allMatched = false;
          break;
        }
        if (inTitle) {
          score += titleLower.startsWith(token) ? 120 : 80;
        }
        if (inUrl) {
          score += 45;
        }
      }

      if (!allMatched) continue;

      if (titleLower.includes(normalizedQuery)) {
        score += 100;
      }
      score += Math.min(entry.visitCount, 50);

      scored.push({ entry, score });
    }

    scored.sort((a, b) => b.score - a.score || b.entry.lastVisitTime - a.entry.lastVisitTime);
    return {
      matchedCount: scored.length,
      results: scored.slice(0, maxItems).map((s) => s.entry)
    };
  }

  function eventToCommandShortcut(e, isMac = false) {
    if (!e || typeof e !== 'object') return null;

    const code = typeof e.code === 'string' ? e.code : '';
    const modifierCodes = new Set([
      'ControlLeft', 'ControlRight',
      'MetaLeft', 'MetaRight',
      'AltLeft', 'AltRight',
      'ShiftLeft', 'ShiftRight',
      'CapsLock', 'OSLeft', 'OSRight'
    ]);
    if (!code || modifierCodes.has(code)) return null;

    const specialMap = {
      Comma: 'Comma',
      Period: 'Period',
      Space: 'Space',
      Home: 'Home',
      End: 'End',
      PageUp: 'PageUp',
      PageDown: 'PageDown',
      Insert: 'Insert',
      Delete: 'Delete',
      ArrowUp: 'Up',
      ArrowDown: 'Down',
      ArrowLeft: 'Left',
      ArrowRight: 'Right'
    };

    let keyToken = null;
    let isFunctionKey = false;
    const keyMatch = code.match(/^Key([A-Z])$/);
    const digitMatch = code.match(/^Digit([0-9])$/);
    const fnMatch = code.match(/^F([1-9]|1[0-9])$/);

    if (keyMatch) {
      keyToken = keyMatch[1];
    } else if (digitMatch) {
      keyToken = digitMatch[1];
    } else if (fnMatch) {
      keyToken = `F${fnMatch[1]}`;
      isFunctionKey = true;
    } else if (Object.prototype.hasOwnProperty.call(specialMap, code)) {
      keyToken = specialMap[code];
    } else {
      return null;
    }

    const primaryMods = [];
    if (isMac) {
      if (e.metaKey) primaryMods.push('Command');
      if (e.ctrlKey) primaryMods.push('MacCtrl');
      if (e.altKey) primaryMods.push('Alt');
    } else {
      if (e.ctrlKey) primaryMods.push('Ctrl');
      if (e.altKey) primaryMods.push('Alt');
      if (e.metaKey) return null;
    }

    if (primaryMods.length > 1) return null;
    if (!isFunctionKey && primaryMods.length === 0) return null;

    const parts = [...primaryMods];
    if (e.shiftKey) parts.push('Shift');
    parts.push(keyToken);
    return parts.join('+');
  }

  const api = {
    MAX_CONTENT_CHARS,
    normalizeText,
    tokenizeQuery,
    findHighlightRanges,
    extractSnippets,
    scoreAndFilterTabs,
    scoreAndFilterBookmarks,
    scoreAndFilterHistory,
    buildBookmarkTree,
    flattenBookmarkTreeNodes,
    flattenVisibleBookmarkTree,
    parseDirectUrl,
    computeMoveOperations,
    eventToCommandShortcut
  };

  root.TabPeekMatcher = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : self);
