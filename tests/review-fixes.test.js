import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createManifestStore } from '../app/content-loader.js';
import { renderSector } from '../app/render/sector.js';
import { renderBlock } from '../app/render/blocks/index.js';
import { SECTORS, findSector } from '../app/sectors.js';

// 검토 지적 1: 홈 화면 앱에서도 최신 manifest 를 다시 읽는다
test('manifest 저장소: 유효 시간 안에는 다시 읽지 않고, 지나면 다시 읽는다', async () => {
  let calls = 0; let t = 0;
  const store = createManifestStore(async () => ({ version: String(++calls), ready: [] }), { ttlMs: 60000, now: () => t });
  assert.equal((await store.get()).version, '1');
  t = 30000; assert.equal((await store.get()).version, '1');
  t = 61000; assert.equal((await store.get()).version, '2');
});

test('manifest 저장소: invalidate 뒤에는 바로 다시 읽고, 실패는 기억하지 않는다', async () => {
  let n = 0; let fail = true;
  const store = createManifestStore(async () => { n++; if (fail) throw new Error('x'); return { version: 'ok', ready: [] }; }, { ttlMs: 60000, now: () => 0 });
  await assert.rejects(store.get());
  fail = false;
  assert.equal((await store.get()).version, 'ok');
  store.invalidate();
  await store.get();
  assert.equal(n, 3);
});

// 검토 지적 2: 내용 모양이 틀려도 멈추지 않는다
test('blocks 가 목록이 아니어도 예외 없이 그린다', () => {
  assert.doesNotThrow(() => renderSector(findSector('01'), { blocks: {} }, SECTORS));
});

test('내용이 객체가 아니면 준비 중으로 보인다', () => {
  assert.ok(renderSector(findSector('01'), 5, SECTORS).includes('준비 중'));
});

// 검토 지적 4: 도식 그림에도 버전을 붙인다
test('도식 그림 주소에 버전이 붙는다', () => {
  const b = { type: 'diagram', src: 'diagrams/04-ar.svg', spots: [{ label: '측정기' }] };
  assert.ok(renderBlock(b, { version: '2026-12-10.1' }).includes('src="content/diagrams/04-ar.svg?v=2026-12-10.1"'));
  const html = renderSector(findSector('04'), { blocks: [b] }, SECTORS, 'v7');
  assert.ok(html.includes('04-ar.svg?v=v7'));
});
