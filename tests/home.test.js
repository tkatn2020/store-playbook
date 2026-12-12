import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SECTORS } from '../app/sectors.js';
import { renderHome } from '../app/render/home.js';

test('첫 화면에 폴더 16개와 링크', () => {
  const html = renderHome(SECTORS, new Set(['01']));
  assert.equal((html.match(/class="fold"/g) || []).length, 16);
  assert.ok(html.includes('href="#/sector/07"'));
  assert.ok(html.includes('대전점'));
});

test('원고 없는 섹터는 준비 중 표시', () => {
  const html = renderHome(SECTORS, new Set(['01']));
  assert.equal((html.match(/data-ready="false"/g) || []).length, 15);
  assert.equal((html.match(/data-ready="true"/g) || []).length, 1);
});

test('폴더에 묶음 색과 순번이 들어간다', () => {
  const html = renderHome(SECTORS, new Set());
  assert.ok(html.includes('--fc:#2B3F80'));
  assert.ok(html.includes('--i:11'));
});
