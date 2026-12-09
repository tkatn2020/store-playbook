import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc } from '../app/escape.js';

test('esc는 HTML 특수문자를 바꾼다', () => {
  assert.equal(esc(`<b>"A"&'B'</b>`), '&lt;b&gt;&quot;A&quot;&amp;&#39;B&#39;&lt;/b&gt;');
});

test('esc는 빈 값을 빈 문자열로', () => {
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
  assert.equal(esc(3), '3');
});
