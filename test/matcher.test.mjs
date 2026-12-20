import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const matcher = require('../src/shared/matcher.js');

const sampleTabs = [
  {
    id: 1,
    windowId: 10,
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

test('empty query returns all tabs sorted by lastAccessed descending', () => {
  const results = matcher.scoreAndFilterTabs(sampleTabs, '');
  assert.deepEqual(results.map((t) => t.id), [1, 2, 3]);
  assert.equal('contentText' in results[0], false);
  assert.ok(results[0].previewExcerpt.startsWith('Creates a data URL'));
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
  const ranges = matcher.findHighlightRanges('TabScope scopes tabs', ['tabscope', 'scope']);
  assert.deepEqual(ranges, [
    { start: 0, end: 8 },
    { start: 9, end: 14 }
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
