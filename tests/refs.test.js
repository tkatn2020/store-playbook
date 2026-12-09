import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderBlock } from '../app/render/blocks/index.js';

const ok = { title: '근시 억제 렌즈 2년 추적 <연구>', url: 'https://example.org/paper?a=1&b=2', summary: '요약 & 정리', kind: '논문', source: '대한안경사협회지, 2025', points: ['핵심 1'] };

test('refs: 자료 카드에 제목·종류·출처·요약·핵심·원문 링크가 나온다', () => {
  const html = renderBlock({ type: 'refs', title: '자료 목록', items: [ok] });
  assert.ok(html.includes('data-block="refs"'));
  assert.ok(html.includes('근시 억제 렌즈 2년 추적 &lt;연구&gt;'));
  assert.ok(html.includes('class="ref-kind">논문<'));
  assert.ok(html.includes('대한안경사협회지, 2025'));
  assert.ok(html.includes('요약 &amp; 정리'));
  assert.ok(html.includes('<li style="--i:0">핵심 1</li>'));
  assert.ok(html.includes('href="https://example.org/paper?a=1&amp;b=2"'));
  assert.ok(html.includes('target="_blank" rel="noopener noreferrer"'));
  assert.ok(html.includes('원문 보기'));
});

test('refs: https 가 아닌 주소나 필수 칸이 빠진 자료는 건너뛴다', () => {
  const bad = [
    { ...ok, url: 'javascript:alert(1)' },
    { ...ok, url: 'http://example.org' },
    { ...ok, url: ' https://example.org' },
    { ...ok, title: '' },
    { ...ok, summary: undefined },
    null,
  ];
  const html = renderBlock({ type: 'refs', items: [...bad, { ...ok, title: '남는 자료' }] });
  assert.equal((html.match(/class="ref-card"/g) || []).length, 1);
  assert.ok(html.includes('남는 자료'));
  assert.ok(!html.includes('javascript:'));
});

test('refs: 쓸 수 있는 자료가 하나도 없으면 블록을 건너뛴다', () => {
  assert.equal(renderBlock({ type: 'refs', items: [{ ...ok, url: 'ftp://x' }] }), '');
  assert.equal(renderBlock({ type: 'refs', items: [] }), '');
});

test('refs: 종류·출처·핵심이 없어도 그린다', () => {
  const html = renderBlock({ type: 'refs', items: [{ title: 'A', url: 'https://a.kr', summary: 'B' }] });
  assert.ok(html.includes('class="ref-card"'));
  assert.ok(!html.includes('ref-kind'));
  assert.ok(!html.includes('ref-pts'));
});
