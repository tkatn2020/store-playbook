import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SECTORS, findSector } from '../app/sectors.js';
import { renderSector, renderStatus } from '../app/render/sector.js';
import { loadManifest, loadSector } from '../app/content-loader.js';

test('탭 줄 12개와 현재 섹터 표시', () => {
  const html = renderSector(findSector('03'), null, SECTORS);
  assert.equal((html.match(/class="tb/g) || []).length, 12);
  assert.ok(/aria-current="page"[^>]*>시력검사/.test(html));
  assert.ok(html.includes('href="#/"'));
  assert.ok(html.includes('준비 중'));
});

test('내용이 있으면 준비 중이 아니다', () => {
  const html = renderSector(findSector('01'), { blocks: [] }, SECTORS);
  assert.ok(!html.includes('준비 중'));
  assert.ok(html.includes('응대 세일즈'));
});

test('읽기 실패 시 예외, 안내 문구', async () => {
  const bad = async () => ({ ok: false, status: 404 });
  await assert.rejects(loadSector('01', 'v1', bad));
  const broken = async () => ({ ok: true, json: async () => { throw new SyntaxError('x'); } });
  await assert.rejects(loadSector('01', 'v1', broken));
  assert.ok(renderStatus('error').includes('새로고침'));
  assert.ok(renderStatus('loading').length > 0);
});

test('섹터 파일은 버전을 붙여 읽는다', async () => {
  let seen;
  const f = async (url) => { seen = url; return { ok: true, json: async () => ({ blocks: [] }) }; };
  const c = await loadSector('05', 'v9', f);
  assert.equal(seen, 'content/sectors/05.json?v=v9');
  assert.deepEqual(c, { blocks: [] });
});

test('manifest는 캐시 없이 읽는다', async () => {
  let seen;
  const f = async (url, opt) => { seen = [url, opt]; return { ok: true, json: async () => ({ version: 'v', ready: [] }) }; };
  const m = await loadManifest(f);
  assert.ok(seen[0].startsWith('content/manifest.json?t='));
  assert.equal(seen[1].cache, 'no-store');
  assert.equal(m.version, 'v');
});
