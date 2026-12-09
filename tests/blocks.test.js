import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderBlock } from '../app/render/blocks/index.js';
import { renderSector } from '../app/render/sector.js';
import { SECTORS, findSector } from '../app/sectors.js';

const samples = {
  intro: { type: 'intro', text: '목적 <안내>' },
  steps: { type: 'steps', items: [{ title: '맞이 & 인사', body: '"어서 오세요"' }, { title: '확인', body: '예약 확인' }] },
  flow: { type: 'flow', items: [{ label: 'A' }, { label: 'B<', note: '비고' }] },
  decision: { type: 'decision', question: '예약?', branches: [{ when: '예', then: '이름 확인' }, { when: '아니오', then: '대기 안내' }] },
  dialogue: { type: 'dialogue', lines: [{ who: 'staff', text: '안녕하세요' }, { who: 'customer', text: "네'" }] },
  diagram: { type: 'diagram', src: 'diagrams/04-ar.svg', spots: [{ n: 1, label: '측정기', body: '설명' }] },
  compare: { type: 'compare', do: ['먼저 인사'], dont: ['앉아서 묻기'] },
  cautions: { type: 'cautions', items: ['큰 소리 금지'] },
  summary: { type: 'summary', points: ['3초 안에 인사'] },
};

const keyText = { intro: '목적', steps: '맞이', flow: '비고', decision: '이름 확인', dialogue: '안녕하세요', diagram: '측정기', compare: '앉아서 묻기', cautions: '큰 소리 금지', summary: '3초 안에 인사' };

for (const [k, b] of Object.entries(samples)) {
  test(`${k} 블록을 그리고 특수문자를 막는다`, () => {
    const html = renderBlock(b);
    assert.ok(html.includes(keyText[k]), k);
    assert.ok(html.includes(`data-block="${k}"`), k);
    assert.ok(!/<안내>|B<|"어서|네'/.test(html), k);
  });
}

test('title 은 선택 칸이며 그려진다', () => {
  assert.ok(renderBlock({ ...samples.cautions, title: '주의 <할> 점' }).includes('주의 &lt;할&gt; 점'));
});

test('단계 카드에 이전·다음 버튼과 진행 점', () => {
  const html = renderBlock(samples.steps);
  assert.ok(html.includes('data-step-nav="prev"') && html.includes('data-step-nav="next"'));
  assert.equal((html.match(/class="dot( on)?"/g) || []).length, 2);
});

test('도식 그림 주소는 content/ 아래로', () => {
  assert.ok(renderBlock(samples.diagram).includes('src="content/diagrams/04-ar.svg"'));
});

test('모르는 종류·필수 칸 누락은 건너뛴다', () => {
  assert.equal(renderBlock({ type: 'quiz' }), '');
  assert.equal(renderBlock({ type: 'steps', items: [] }), '');
  assert.equal(renderBlock({ type: 'decision', branches: [] }), '');
  assert.equal(renderBlock({ type: 'diagram', spots: [] }), '');
  assert.equal(renderBlock(null), '');
});

test('섹터 본문은 블록 순서대로, 깨진 블록만 빠진다', () => {
  const html = renderSector(findSector('01'), { blocks: [samples.intro, { type: 'x' }, samples.summary] }, SECTORS);
  assert.ok(html.includes('목적'));
  assert.ok(html.indexOf('목적') < html.indexOf('3초 안에 인사'));
});
