import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const matcher = require('../src/shared/matcher.js');

const sampleTabs = [
  {
    id: 1,
    windowId: 10,
    index: 1,
    title: 'MDN Web Docs — tabs.captureTab',
    url: 'https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabs/captureTab',
    favIconUrl: 'https://developer.mozilla.org/favicon.ico',
    active: true,
    pinned: false,
    audible: false,
    discarded: false,
    lastAccessed: 3000,
    contentText: 'Creates a data URL encoding an image of the visible area of a specified tab. Requires all_urls host permission in Firefox.'
  },
  {
    id: 2,
    windowId: 10,
    index: 0,
    title: 'GitHub — Firefox Extension Notes',
    url: 'https://github.com/example/firefox-notes',
    favIconUrl: '',
    active: false,
    pinned: true,
    audible: false,
    discarded: false,
    lastAccessed: 2000,
    contentText: 'We use Shadow DOM to isolate CSS and avoid conflict with Vimium single key bindings like t and f. 中文检索测试：快捷键切换标签页。'
  },
  {
    id: 3,
    windowId: 11,
    index: 0,
    title: 'Daily Standup',
    url: 'https://notes.internal/standup',
    favIconUrl: '',
    active: false,
    pinned: false,
    audible: false,
    discarded: true,
    lastAccessed: 1000,
    contentText: 'Action item: review regex edge cases such as [alpha]+(beta)* and deploy cache fix.'
  }
];

test('normalizeText collapses whitespace and caps length', () => {
  assert.equal(matcher.normalizeText('  hello \n\t  world  '), 'hello world');
  const huge = 'a'.repeat(matcher.MAX_CONTENT_CHARS + 500);
  assert.equal(matcher.normalizeText(huge).length, matcher.MAX_CONTENT_CHARS);
  assert.equal(matcher.normalizeText(null), '');
});

test('tokenizeQuery splits lowercase terms and ignores extra spaces', () => {
  assert.deepEqual(matcher.tokenizeQuery('  Foo   BAR\t标签  '), ['foo', 'bar', '标签']);
  assert.deepEqual(matcher.tokenizeQuery('   '), []);
});

test('empty query returns all tabs in tab bar order (currentWindowId first, then index)', () => {
  const results = matcher.scoreAndFilterTabs(sampleTabs, '', { currentWindowId: 10 });
  assert.deepEqual(results.map((t) => t.id), [2, 1, 3]);
  assert.equal('contentText' in results[0], false);
  assert.ok(results[1].previewExcerpt.startsWith('Creates a data URL'));

  const otherWinFirst = matcher.scoreAndFilterTabs(sampleTabs, '', { currentWindowId: 11 });
  assert.deepEqual(otherWinFirst.map((t) => t.id), [3, 2, 1]);
});

test('title matches rank higher than content-only matches', () => {
  const results = matcher.scoreAndFilterTabs(sampleTabs, 'firefox');
  assert.deepEqual(results.map((t) => t.id), [2, 1]);
  assert.equal(results[0].matchedIn.title, true);
  assert.equal(results[1].matchedIn.title, false);
  assert.equal(results[1].matchedIn.content, true);
});

test('multi-token AND semantics works across title, url, and content', () => {
  const results = matcher.scoreAndFilterTabs(sampleTabs, 'github shadow vimium');
  assert.equal(results.length, 1);
  assert.equal(results[0].id, 2);
  assert.equal(results[0].matchedIn.title, true);
  assert.equal(results[0].matchedIn.content, true);
  assert.ok(results[0].snippets.length >= 1);

  const none = matcher.scoreAndFilterTabs(sampleTabs, 'github captureTab');
  assert.equal(none.length, 0);
});

test('Chinese and English mixed matching works', () => {
  const results = matcher.scoreAndFilterTabs(sampleTabs, 'shadow 切换标签页');
  assert.equal(results.length, 1);
  assert.equal(results[0].id, 2);
  assert.ok(results[0].snippets.some((s) => s.includes('切换标签页')));
});

test('special regex characters match literally', () => {
  const needle = '[alpha]+(beta)*';
  const results = matcher.scoreAndFilterTabs(sampleTabs, needle);
  assert.equal(results.length, 1);
  assert.equal(results[0].id, 3);

  const ranges = matcher.findHighlightRanges(sampleTabs[2].contentText, [needle]);
  assert.equal(ranges.length, 1);
  assert.equal(
    sampleTabs[2].contentText.slice(ranges[0].start, ranges[0].end),
    needle
  );
});

test('findHighlightRanges merges overlapping ranges cleanly', () => {
  const ranges = matcher.findHighlightRanges('TabPeek peeks tabs', ['tabpeek', 'peek']);
  assert.deepEqual(ranges, [
    { start: 0, end: 7 },
    { start: 8, end: 12 }
  ]);
});

test('extractSnippets returns bounded excerpts with ellipses', () => {
  const prefix = 'x'.repeat(120);
  const middle = ' TARGET_TOKEN ';
  const suffix = 'y'.repeat(120);
  const text = `${prefix}${middle}${suffix}`;
  const snippets = matcher.extractSnippets(text, ['target_token'], 2, 20);
  assert.equal(snippets.length, 1);
  assert.ok(snippets[0].startsWith('…'));
  assert.ok(snippets[0].endsWith('…'));
  assert.ok(snippets[0].includes('TARGET_TOKEN'));
});

test('computeMoveOperations handles single tab up/down and clamping', () => {
  const tabs = [
    { id: 1, windowId: 1, index: 0, pinned: false },
    { id: 2, windowId: 1, index: 1, pinned: false },
    { id: 3, windowId: 1, index: 2, pinned: false }
  ];

  assert.deepEqual(matcher.computeMoveOperations(tabs, [1], 'up'), []);
  assert.deepEqual(matcher.computeMoveOperations(tabs, [3], 'down'), []);
  assert.deepEqual(matcher.computeMoveOperations(tabs, [2], 'up'), [
    { windowId: 1, tabIds: [2], index: 0 }
  ]);
  assert.deepEqual(matcher.computeMoveOperations(tabs, [2], 'down'), [
    { windowId: 1, tabIds: [2], index: 2 }
  ]);
});

test('computeMoveOperations moves consecutive and non-consecutive marked tabs', () => {
  const tabs = [
    { id: 10, windowId: 1, index: 0, pinned: false },
    { id: 11, windowId: 1, index: 1, pinned: false },
    { id: 12, windowId: 1, index: 2, pinned: false },
    { id: 13, windowId: 1, index: 3, pinned: false },
    { id: 14, windowId: 1, index: 4, pinned: false }
  ];

  // Consecutive [11, 12] move up/down
  assert.deepEqual(matcher.computeMoveOperations(tabs, [11, 12], 'up'), [
    { windowId: 1, tabIds: [11, 12], index: 0 }
  ]);
  assert.deepEqual(matcher.computeMoveOperations(tabs, [11, 12], 'down'), [
    { windowId: 1, tabIds: [11, 12], index: 2 }
  ]);

  // Non-consecutive [11, 13] gather and shift
  assert.deepEqual(matcher.computeMoveOperations(tabs, [13, 11], 'up'), [
    { windowId: 1, tabIds: [11, 13], index: 0 }
  ]);
  assert.deepEqual(matcher.computeMoveOperations(tabs, [13, 11], 'down'), [
    { windowId: 1, tabIds: [11, 13], index: 3 }
  ]);
});

test('empty query always places pinned tabs at top within each window', () => {
  const mixed = [
    { id: 1, windowId: 10, index: 0, pinned: false, title: 'Unpinned 0', url: 'https://a.test', lastAccessed: 100 },
    { id: 2, windowId: 10, index: 1, pinned: true, title: 'Pinned 1', url: 'https://b.test', lastAccessed: 50 },
    { id: 3, windowId: 10, index: 2, pinned: false, title: 'Unpinned 2', url: 'https://c.test', lastAccessed: 200 },
    { id: 4, windowId: 10, index: 0, pinned: true, title: 'Pinned 0', url: 'https://d.test', lastAccessed: 10 }
  ];
  const results = matcher.scoreAndFilterTabs(mixed, '', { currentWindowId: 10 });
  assert.deepEqual(results.map((t) => t.id), [4, 2, 1, 3]);
});

test('computeMoveOperations isolates pinned/unpinned groups and separate windows', () => {
  const tabs = [
    { id: 1, windowId: 1, index: 0, pinned: true },
    { id: 2, windowId: 1, index: 1, pinned: true },
    { id: 3, windowId: 1, index: 2, pinned: false },
    { id: 4, windowId: 1, index: 3, pinned: false },
    { id: 5, windowId: 2, index: 0, pinned: false },
    { id: 6, windowId: 2, index: 1, pinned: false }
  ];

  // Unpinned tab 3 cannot move up into pinned range
  assert.deepEqual(matcher.computeMoveOperations(tabs, [3], 'up'), []);
  // Pinned tab 2 cannot move down into unpinned range
  assert.deepEqual(matcher.computeMoveOperations(tabs, [2], 'down'), []);
  // Pinned tab 2 can move up within pinned range
  assert.deepEqual(matcher.computeMoveOperations(tabs, [2], 'up'), [
    { windowId: 1, tabIds: [2], index: 0 }
  ]);
  // Multi-window move emits one operation per window
  assert.deepEqual(matcher.computeMoveOperations(tabs, [4, 6], 'up'), [
    { windowId: 1, tabIds: [4], index: 2 },
    { windowId: 2, tabIds: [6], index: 0 }
  ]);
});

test('scoreAndFilterBookmarks sorts by dateAdded on empty query and respects limit', () => {
  const bookmarks = [
    { id: 'b1', title: 'Old Bookmark', url: 'https://old.test', folder: 'Reading', dateAdded: 100 },
    { id: 'b2', title: 'New Bookmark', url: 'https://new.test', folder: 'Work', dateAdded: 300 },
    { id: 'b3', title: 'Mid Bookmark', url: 'https://mid.test', folder: 'Work / Dev', dateAdded: 200 }
  ];

  const all = matcher.scoreAndFilterBookmarks(bookmarks, '', 2);
  assert.equal(all.matchedCount, 3);
  assert.deepEqual(all.results.map((b) => b.id), ['b2', 'b3']);
});

test('scoreAndFilterBookmarks matches title, folder, URL with AND semantics and CJK', () => {
  const bookmarks = [
    { id: 'b1', title: 'AWS Console', url: 'https://console.aws.amazon.com', folder: 'Work / Cloud', dateAdded: 100 },
    { id: 'b2', title: 'Cloudflare Dashboard', url: 'https://dash.cloudflare.com', folder: 'Ops', dateAdded: 200 },
    { id: 'b3', title: '阿里云控制台', url: 'https://home.console.aliyun.com', folder: '生产环境 / Cloud', dateAdded: 300 }
  ];

  const res = matcher.scoreAndFilterBookmarks(bookmarks, 'cloud work', 10);
  assert.equal(res.matchedCount, 1);
  assert.equal(res.results[0].id, 'b1');

  const cjk = matcher.scoreAndFilterBookmarks(bookmarks, '阿里云 生产环境', 10);
  assert.equal(cjk.matchedCount, 1);
  assert.equal(cjk.results[0].id, 'b3');

  const ranked = matcher.scoreAndFilterBookmarks(bookmarks, 'cloud', 10);
  assert.deepEqual(ranked.results.map((b) => b.id), ['b2', 'b3', 'b1']);
});

test('parseDirectUrl recognizes URLs, localhost, IPv4, and domains while rejecting search queries', () => {
  assert.equal(matcher.parseDirectUrl('https://github.com/fingergohappy/tabpeek'), 'https://github.com/fingergohappy/tabpeek');
  assert.equal(matcher.parseDirectUrl('http://example.com/a?b=1'), 'http://example.com/a?b=1');
  assert.equal(matcher.parseDirectUrl('about:debugging'), 'about:debugging');
  assert.equal(matcher.parseDirectUrl('localhost:3000/api'), 'http://localhost:3000/api');
  assert.equal(matcher.parseDirectUrl('192.168.1.10:8080/dashboard'), 'http://192.168.1.10:8080/dashboard');
  assert.equal(matcher.parseDirectUrl('github.com/openai'), 'https://github.com/openai');
  assert.equal(matcher.parseDirectUrl('sit.ibnk.xyz/login'), 'https://sit.ibnk.xyz/login');

  assert.equal(matcher.parseDirectUrl(''), null);
  assert.equal(matcher.parseDirectUrl('   '), null);
  assert.equal(matcher.parseDirectUrl('work cloud'), null);
  assert.equal(matcher.parseDirectUrl('aliyun'), null);
  assert.equal(matcher.parseDirectUrl('阿里云控制台'), null);
});

test('buildBookmarkTree preserves nested hierarchy, counts, and filters invalid schemes', () => {
  const rawTree = [
    {
      id: 'root________',
      title: '',
      children: [
        {
          id: 'toolbar_____',
          title: 'Bookmarks Toolbar',
          children: [
            {
              id: 'f1',
              title: 'Work',
              children: [
                { id: 'b1', title: 'Console', url: 'https://console.example.com', dateAdded: 10 },
                { id: 'b2', title: 'Smart Query', url: 'place:sort=8', dateAdded: 20 },
                { id: 'b3', title: 'Bookmarklet', url: 'javascript:alert(1)', dateAdded: 30 },
                {
                  id: 'f2',
                  title: 'Prod',
                  children: [
                    { id: 'b4', title: 'Admin', url: 'https://admin.example.com', dateAdded: 40 }
                  ]
                }
              ]
            }
          ]
        },
        {
          id: 'mobile______',
          title: 'Mobile Bookmarks',
          children: []
        }
      ]
    }
  ];

  const tree = matcher.buildBookmarkTree(rawTree);
  // Empty top-level Mobile Bookmarks should be omitted
  assert.equal(tree.length, 1);
  assert.equal(tree[0].title, 'Bookmarks Toolbar');
  assert.equal(tree[0].count, 2);
  assert.equal(tree[0].children[0].title, 'Work');
  assert.equal(tree[0].children[0].count, 2);
  assert.equal(tree[0].children[0].children.length, 2); // Console + Prod folder

  const flat = matcher.flattenBookmarkTreeNodes(tree);
  assert.deepEqual(flat.map((b) => b.id), ['b1', 'b4']);
  assert.equal(flat[0].folder, 'Bookmarks Toolbar › Work');
  assert.equal(flat[1].folder, 'Bookmarks Toolbar › Work › Prod');
});

test('scoreAndFilterHistory orders by recency, deduplicates URLs, filters schemes, and ranks matches', () => {
  const historyItems = [
    { id: 'h1', title: 'Old Docs', url: 'https://docs.example.com/old', visitCount: 2, lastVisitTime: 100 },
    { id: 'h2', title: 'GitHub TabPeek', url: 'https://github.com/fingergohappy/tabpeek', visitCount: 15, lastVisitTime: 300 },
    { id: 'h3', title: 'Duplicate Bookmark URL', url: 'https://bookmarked.example.com', visitCount: 99, lastVisitTime: 500 },
    { id: 'h4', title: 'Internal', url: 'about:debugging', visitCount: 10, lastVisitTime: 600 },
    { id: 'h5', title: 'GitHub PR', url: 'https://github.com/org/repo/pulls', visitCount: 5, lastVisitTime: 250 }
  ];

  const recent = matcher.scoreAndFilterHistory(historyItems, '', ['https://bookmarked.example.com'], 5);
  assert.deepEqual(recent.results.map((h) => h.id), ['h2', 'h5', 'h1']);

  const searched = matcher.scoreAndFilterHistory(historyItems, 'github', ['https://bookmarked.example.com'], 5);
  assert.equal(searched.matchedCount, 2);
  assert.deepEqual(searched.results.map((h) => h.id), ['h2', 'h5']);

  const multi = matcher.scoreAndFilterHistory(historyItems, 'github pulls', [], 5);
  assert.equal(multi.matchedCount, 1);
  assert.equal(multi.results[0].id, 'h5');
});

test('flattenVisibleBookmarkTree honors expandedIds, depth, parentId, and pathTitles', () => {
  const rawTree = [
    {
      id: 'root________',
      title: '',
      children: [
        {
          id: 'toolbar_____',
          title: 'Bookmarks Toolbar',
          children: [
            { id: 'b0', title: 'Home', url: 'https://home.example.com', dateAdded: 1 },
            {
              id: 'f1',
              title: 'Work',
              children: [
                { id: 'b1', title: 'Console', url: 'https://console.example.com', dateAdded: 10 },
                {
                  id: 'f2',
                  title: 'Prod',
                  children: [
                    { id: 'b2', title: 'Admin', url: 'https://admin.example.com', dateAdded: 20 }
                  ]
                }
              ]
            }
          ]
        },
        {
          id: 'menu________',
          title: 'Bookmarks Menu',
          children: [
            { id: 'b3', title: 'Docs', url: 'https://docs.example.com', dateAdded: 5 }
          ]
        }
      ]
    }
  ];

  const tree = matcher.buildBookmarkTree(rawTree);

  // All collapsed: only top-level folders appear
  const collapsed = matcher.flattenVisibleBookmarkTree(tree, new Set());
  assert.deepEqual(collapsed.map((n) => n.id), ['toolbar_____', 'menu________']);
  assert.equal(collapsed[0].depth, 0);
  assert.equal(collapsed[0].parentId, null);
  assert.equal(collapsed[0].isExpanded, false);

  // Expanding toolbar reveals immediate children at depth 1; nested f1 stays collapsed
  const toolbarOpen = matcher.flattenVisibleBookmarkTree(tree, new Set(['toolbar_____']));
  assert.deepEqual(toolbarOpen.map((n) => n.id), ['toolbar_____', 'b0', 'f1', 'menu________']);
  assert.equal(toolbarOpen[0].isExpanded, true);
  assert.equal(toolbarOpen[1].depth, 1);
  assert.equal(toolbarOpen[1].parentId, 'toolbar_____');
  assert.deepEqual(toolbarOpen[1].pathTitles, ['Bookmarks Toolbar']);
  assert.equal(toolbarOpen[2].depth, 1);
  assert.equal(toolbarOpen[2].parentId, 'toolbar_____');
  assert.equal(toolbarOpen[2].isExpanded, false);
  assert.deepEqual(toolbarOpen[2].pathTitles, ['Bookmarks Toolbar', 'Work']);

  // Expanding f1 and f2 reveals nested grandchildren with accurate depth, parentId, pathTitles
  const allOpen = matcher.flattenVisibleBookmarkTree(tree, ['toolbar_____', 'f1', 'f2']);
  assert.deepEqual(allOpen.map((n) => n.id), ['toolbar_____', 'b0', 'f1', 'b1', 'f2', 'b2', 'menu________']);
  const admin = allOpen.find((n) => n.id === 'b2');
  assert.equal(admin.depth, 3);
  assert.equal(admin.parentId, 'f2');
  assert.deepEqual(admin.ancestorIds, ['toolbar_____', 'f1', 'f2']);
  assert.deepEqual(admin.pathTitles, ['Bookmarks Toolbar', 'Work', 'Prod']);
});

test('eventToCommandShortcut maps keyboard events for macOS and Windows/Linux', () => {
  // macOS
  assert.equal(matcher.eventToCommandShortcut({ code: 'KeyT', key: 't', ctrlKey: true }, true), 'MacCtrl+T');
  assert.equal(matcher.eventToCommandShortcut({ code: 'KeyT', key: 'T', ctrlKey: true, shiftKey: true }, true), 'MacCtrl+Shift+T');
  assert.equal(matcher.eventToCommandShortcut({ code: 'KeyT', key: '†', altKey: true }, true), 'Alt+T');
  assert.equal(matcher.eventToCommandShortcut({ code: 'KeyK', key: 'K', metaKey: true, shiftKey: true }, true), 'Command+Shift+K');
  assert.equal(matcher.eventToCommandShortcut({ code: 'KeyT', key: 'T', shiftKey: true }, true), null);
  assert.equal(matcher.eventToCommandShortcut({ code: 'KeyT', key: 't', metaKey: true, altKey: true }, true), null);
  assert.equal(matcher.eventToCommandShortcut({ code: 'ControlLeft', key: 'Control', ctrlKey: true }, true), null);

  // Windows / Linux
  assert.equal(matcher.eventToCommandShortcut({ code: 'KeyT', key: 't', altKey: true }, false), 'Alt+T');
  assert.equal(matcher.eventToCommandShortcut({ code: 'KeyT', key: 'T', altKey: true, shiftKey: true }, false), 'Alt+Shift+T');
  assert.equal(matcher.eventToCommandShortcut({ code: 'KeyK', key: 'K', ctrlKey: true, shiftKey: true }, false), 'Ctrl+Shift+K');
  assert.equal(matcher.eventToCommandShortcut({ code: 'F8', key: 'F8' }, false), 'F8');
  assert.equal(matcher.eventToCommandShortcut({ code: 'KeyT', key: 't' }, false), null);
  assert.equal(matcher.eventToCommandShortcut({ code: 'ArrowUp', key: 'ArrowUp', altKey: true }, false), 'Alt+Up');
});
