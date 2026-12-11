import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listFields, setAt, applyEdits } from '../app/editor/fields.js';
import { verifyPassword, encryptToken, decryptToken, passwordHash } from '../app/editor/crypto.js';
import { PASSWORD_CHECK } from '../app/editor/config.js';

// 실제 관리자 비밀번호는 공개 저장소에 올라가므로 시험에 쓰지 않는다. 시험용 값으로 같은 방식을 확인한다.
const TEST_PW = '24680';
import { readFile, putFile, nextVersion, toBase64Utf8 } from '../app/editor/github.js';

const doc = {
  title: '글 제목',
  author: '조엘',
  updated: '2026-12-09',
  blocks: [
    { type: 'para', title: '첫 문단', paragraphs: ['하나', '**둘**'] },
    { type: 'diagram', src: 'diagrams/x.svg', spots: [{ n: 1, label: '라벨', body: '설명' }] },
    { type: 'refs', items: [{ kind: '칼럼', title: '카드', summary: '요약', url: '#/ref/a', points: ['점'] }] },
    { type: 'decision', question: '질문?', branches: [{ when: '예', then: '하드' }] },
    { type: 'dialogue', lines: [{ who: 'staff', text: '안녕하세요' }] },
  ],
};

test('listFields: 글자 칸은 모두 나오고 구조 칸은 나오지 않는다', () => {
  const f = listFields(doc);
  const values = f.map((x) => x.value);
  for (const v of ['글 제목', '조엘', '첫 문단', '하나', '**둘**', '라벨', '설명', '카드', '요약', '점', '질문?', '예', '하드', '안녕하세요']) {
    assert.ok(values.includes(v), v);
  }
  for (const v of ['para', 'diagrams/x.svg', '칼럼', '#/ref/a', 'staff', '2026-12-09']) {
    assert.ok(!values.includes(v), v);
  }
  assert.ok(f.every((x) => Array.isArray(x.path) && typeof x.label === 'string' && x.label.length > 0));
  assert.ok(f.find((x) => x.value === '하나').long, '문단은 여러 줄 칸');
});

test('setAt·applyEdits: 원본은 그대로 두고 바뀐 사본을 돌려준다', () => {
  const p = listFields(doc).find((x) => x.value === '설명').path;
  const next = setAt(doc, p, '새 설명');
  assert.equal(next.blocks[1].spots[0].body, '새 설명');
  assert.equal(doc.blocks[1].spots[0].body, '설명');
  const all = applyEdits(doc, [{ path: ['blocks', 0, 'paragraphs', 1], value: '셋' }, { path: ['title'], value: '새 제목' }]);
  assert.deepEqual(all.blocks[0].paragraphs, ['하나', '셋']);
  assert.equal(all.title, '새 제목');
  assert.equal(doc.title, '글 제목');
});

test('verifyPassword: 확인값을 만든 비밀번호만 통과한다', async () => {
  const salt = 'c2FsdC1mb3ItdGVzdA==';
  const check = { salt, iterations: 1000, hash: await passwordHash(TEST_PW, salt, 1000) };
  assert.equal(await verifyPassword(TEST_PW, check), true);
  assert.equal(await verifyPassword('24681', check), false);
  assert.equal(await verifyPassword('', check), false);
});

test('실제 확인값은 원문 없이 salt·반복 횟수·해시만 담는다', () => {
  assert.deepEqual(Object.keys(PASSWORD_CHECK).sort(), ['hash', 'iterations', 'salt']);
  assert.ok(PASSWORD_CHECK.iterations >= 600000);
});

test('encryptToken·decryptToken: 맞는 비밀번호로만 열쇠가 풀린다', async () => {
  const blob = await encryptToken('github_pat_테스트', TEST_PW, 1000);
  assert.ok(!JSON.stringify(blob).includes('github_pat'));
  assert.equal(await decryptToken(blob, TEST_PW), 'github_pat_테스트');
  await assert.rejects(() => decryptToken(blob, '000000'));
});

test('nextVersion: 같은 날이면 끝 번호를 올리고, 다른 날이면 1부터', () => {
  assert.equal(nextVersion('2026-12-11.3', '2026-12-11'), '2026-12-11.4');
  assert.equal(nextVersion('2026-12-09.6', '2026-12-11'), '2026-12-11.1');
  assert.equal(nextVersion(undefined, '2026-12-11'), '2026-12-11.1');
});

test('readFile·putFile: GitHub 에 한글을 깨지지 않게 보내고, 충돌·권한 오류를 알려 준다', async () => {
  const calls = [];
  const text = '{"title":"한글"}\n';
  const fakeOk = async (url, opt = {}) => {
    calls.push({ url, opt });
    if (!opt.method || opt.method === 'GET') {
      return { ok: true, status: 200, json: async () => ({ sha: 'abc', content: toBase64Utf8(text).replace(/(.{20})/g, '$1\n') }) };
    }
    return { ok: true, status: 200, json: async () => ({ content: { sha: 'def' } }) };
  };
  const got = await readFile('tok', 'content/refs/a.json', fakeOk);
  assert.deepEqual(got, { sha: 'abc', text });
  assert.match(calls[0].url, /^https:\/\/api\.github\.com\/repos\/tkatn2020\/store-playbook\/contents\/content\/refs\/a\.json/);
  assert.equal(calls[0].opt.headers.Authorization, 'Bearer tok');

  await putFile('tok', 'content/refs/a.json', text, '내용 수정', 'abc', fakeOk);
  const put = calls[1];
  assert.equal(put.opt.method, 'PUT');
  const body = JSON.parse(put.opt.body);
  assert.equal(body.sha, 'abc');
  assert.equal(body.branch, 'main');
  assert.equal(body.content, toBase64Utf8(text));
  assert.equal(new TextDecoder().decode(Uint8Array.from(atob(body.content), (c) => c.charCodeAt(0))), text);

  const fake = (status) => async () => ({ ok: false, status, json: async () => ({}) });
  await assert.rejects(() => putFile('tok', 'a.json', text, 'm', 'abc', fake(409)), /CONFLICT/);
  await assert.rejects(() => putFile('tok', 'a.json', text, 'm', 'abc', fake(401)), /AUTH/);
  assert.equal(await readFile('tok', 'content/admin-key.json', fake(404)), null);
});
