import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SECTORS, GROUPS, findSector } from '../app/sectors.js';
import { parseHash, sectorHash } from '../app/router.js';

test('섹터는 16개이고 순서가 명세와 같다', () => {
  assert.equal(SECTORS.length, 16);
  assert.deepEqual(SECTORS.map((s) => s.name), ['매장 업무 매뉴얼', '응대 세일즈', '판매 세일즈', '시력검사', 'AR실', '프레임 응대', '수령', '피팅 AS', '검안 AS', '디자인 변경 AS', '파손 AS', '조제가공', '기본 피팅', '참고 자료', '고객응대 멘트', '스마트 글라스']);
  assert.equal(SECTORS[3].id, '04');
  assert.equal(SECTORS[3].groupKey, 'exam');
});

test('묶음 색은 전역 제약 값', () => {
  assert.equal(GROUPS.sales.color, '#2B3F80');
  assert.equal(GROUPS.craft.name, '제작·피팅');
  for (const s of SECTORS) assert.ok(GROUPS[s.groupKey], s.name);
});

test('findSector', () => {
  assert.equal(findSector('14').name, '참고 자료');
  assert.equal(findSector('14').group, '자료');
  assert.equal(GROUPS.ref.color, '#5C6170');
  assert.equal(findSector('17'), undefined);
});

test('주소 해석', () => {
  assert.deepEqual(parseHash('#/sector/03'), { view: 'sector', id: '03' });
  assert.deepEqual(parseHash(''), { view: 'home' });
  assert.deepEqual(parseHash('#/'), { view: 'home' });
  assert.deepEqual(parseHash('#/sector/99'), { view: 'home' });
  assert.deepEqual(parseHash('#/abc'), { view: 'home' });
  assert.equal(sectorHash('14'), '#/sector/14');
});
