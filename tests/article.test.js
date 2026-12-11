import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHash } from '../app/router.js';
import { renderBlock } from '../app/render/blocks/index.js';
import { renderArticle } from '../app/render/sector.js';
import { SECTORS } from '../app/sectors.js';

test('주소: #/ref/이름 은 글 화면, 이상한 이름은 첫 화면', () => {
  assert.deepEqual(parseHash('#/ref/progressive-basics'), { view: 'ref', slug: 'progressive-basics' });
  assert.deepEqual(parseHash('#/ref/../x'), { view: 'home' });
  assert.deepEqual(parseHash('#/ref/'), { view: 'home' });
  assert.deepEqual(parseHash('#/ref/A_B'), { view: 'home' });
});

test('refs: 사이트 안 글(#/ref/이름)로도 연결하고 새 창을 열지 않는다', () => {
  const html = renderBlock({ type: 'refs', items: [{ title: '내 글', summary: '요약', url: '#/ref/progressive-basics' }] });
  assert.ok(html.includes('href="#/ref/progressive-basics"'));
  assert.ok(html.includes('글 읽기'));
  assert.ok(!html.includes('target="_blank"'));
  assert.equal(renderBlock({ type: 'refs', items: [{ title: 'x', summary: 'y', url: '#/ref/../x' }] }), '');
});

test('para: 문단마다 p, **굵게** 는 strong, 특수문자는 글자 그대로', () => {
  const html = renderBlock({ type: 'para', paragraphs: ['첫 <문단> & **중요**', '둘째'] });
  assert.ok(html.includes('<p>첫 &lt;문단&gt; &amp; <strong>중요</strong></p>'));
  assert.ok(html.includes('<p>둘째</p>'));
  assert.equal(renderBlock({ type: 'para', paragraphs: [] }), '');
  assert.ok(renderBlock({ type: 'para', paragraphs: ['**<b>**'] }).includes('<strong>&lt;b&gt;</strong>'));
});

test('image: images/ 아래 그림만, 설명과 버전이 붙는다', () => {
  const html = renderBlock({ type: 'image', src: 'images/ref-a.png', alt: '수차 분석', caption: '설명 <1>' }, { version: 'v2' });
  assert.ok(html.includes('src="content/images/ref-a.png?v=v2"'));
  assert.ok(html.includes('alt="수차 분석"'));
  assert.ok(html.includes('<figcaption>설명 &lt;1&gt;</figcaption>'));
  for (const src of ['https://x.com/a.png', 'images/../a.png', 'diagrams/a.svg', 'images/a.gif']) {
    assert.equal(renderBlock({ type: 'image', src, alt: 'a' }), '', src);
  }
});

test('글 화면: 참고 자료 탭이 켜지고, 돌아가기는 참고 자료 목록', () => {
  const html = renderArticle({ title: '누진 <기준>', author: '조엘', blocks: [{ type: 'para', paragraphs: ['본문'] }] }, SECTORS, 'v1');
  assert.ok(html.includes('href="#/sector/13" style="--fc:#5C6170" aria-current="page"'));
  assert.ok(html.includes('<h1>누진 &lt;기준&gt;</h1>'));
  assert.ok(html.includes('글쓴이 조엘'));
  assert.ok(html.includes('href="#/sector/13">참고 자료 목록'));
  assert.ok(html.includes('<p>본문</p>'));
});

test('소분류 글은 parent 섹터의 탭과 목록 링크를 쓴다', () => {
  const html = renderArticle({ title: '1. 전화응대 상황', parent: '14', blocks: [] }, SECTORS);
  assert.ok(html.includes('href="#/sector/14">고객응대 멘트 목록'));
  assert.ok(/href="#\/sector\/14"[^>]*aria-current="page"/.test(html));
  assert.ok(html.includes('14 · 고객응대 멘트'));
});
