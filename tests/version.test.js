import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { reloadTarget } from '../app/update-check.js';
import { stampJs, stampHtml } from '../scripts/stamp-version.mjs';

const loc = { pathname: '/store-playbook/', hash: '#/sector/13' };

test('reloadTarget: 서버 코드 버전이 다르면 새 주소로 한 번 다시 연다', () => {
  assert.equal(reloadTarget('B', 'A', null, loc), '/store-playbook/?v=B#/sector/13');
});

test('reloadTarget: 같거나, 버전 표시가 없거나, 이미 한 번 시도했으면 그대로 둔다', () => {
  assert.equal(reloadTarget('A', 'A', null, loc), null);
  assert.equal(reloadTarget(undefined, 'A', null, loc), null);
  assert.equal(reloadTarget(5, 'A', null, loc), null);
  assert.equal(reloadTarget('B', 'A', 'B', loc), null);
});

test('stampJs: 상대 경로 import 에 버전을 붙이고, 있던 버전은 바꾼다', () => {
  const src = "import { a } from './a.js';\nimport { b } from '../b.js?v=old';\nimport x from 'node:fs';";
  assert.equal(stampJs(src, '7'), "import { a } from './a.js?v=7';\nimport { b } from '../b.js?v=7';\nimport x from 'node:fs';");
});

test('stampHtml: 화면 코드와 스타일 주소에 버전을 붙인다', () => {
  const html = '<link rel="stylesheet" href="styles/base.css" /><script type="module" src="app/main.js?v=1"></script>';
  assert.equal(stampHtml(html, '9'), '<link rel="stylesheet" href="styles/base.css?v=9" /><script type="module" src="app/main.js?v=9"></script>');
});

// 코드를 고치고 버전 찍기를 잊으면 직원 화면에 옛 코드와 새 코드가 섞인다. 그래서 저장소 상태를 직접 검사한다.
test('저장소: 모든 화면 코드 import·index.html·version.js·manifest 의 버전이 하나로 맞는다', () => {
  const v = /APP_VERSION = '([^']+)'/.exec(readFileSync('app/version.js', 'utf8'))[1];
  assert.equal(JSON.parse(readFileSync('content/manifest.json', 'utf8')).app, v);
  const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
  for (const f of walk('app').filter((p) => p.endsWith('.js'))) {
    for (const m of readFileSync(f, 'utf8').matchAll(/from '(\.{1,2}\/[^']+)'/g)) {
      assert.ok(m[1].endsWith(`?v=${v}`), `${f}: ${m[1]}`);
    }
  }
  const html = readFileSync('index.html', 'utf8');
  assert.ok(html.includes(`app/main.js?v=${v}`));
  assert.ok(html.includes(`styles/blocks.css?v=${v}`));
});
