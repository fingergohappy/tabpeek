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
      title: tab.title || '',
      url: tab.url || '',
      favIconUrl: tab.favIconUrl || '',
      active: Boolean(tab.active),
      pinned: Boolean(tab.pinned),
      audible: Boolean(tab.audible),
      discarded: Boolean(tab.discarded),
      lastAccessed: Number(tab.lastAccessed) || 0,
      hasCachedPreview: Boolean(tab.hasCachedPreview),
      score,
      matchedIn,
      snippets,
      previewExcerpt: contentText.slice(0, PREVIEW_EXCERPT_CHARS)
    };
  }

  function scoreAndFilterTabs(tabs, query) {
    if (!Array.isArray(tabs)) return [];

    const normalizedQuery = typeof query === 'string' ? query.trim().toLowerCase() : '';
    const tokens = tokenizeQuery(normalizedQuery);

    if (tokens.length === 0) {
      return tabs
        .map((tab) =>
          toOutputTab(tab, 0, { title: false, url: false, content: false }, [])
        )
        .sort((a, b) => b.lastAccessed - a.lastAccessed);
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

  const api = {
    MAX_CONTENT_CHARS,
    normalizeText,
    tokenizeQuery,
    findHighlightRanges,
    extractSnippets,
    scoreAndFilterTabs
  };

  root.TabScopeMatcher = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : self);
