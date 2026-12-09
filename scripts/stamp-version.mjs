// 화면 코드를 고친 뒤 실행한다: node scripts/stamp-version.mjs
// 모든 import·index.html·app/version.js·manifest.app 에 같은 코드 버전을 찍어,
// 직원 브라우저가 옛 코드와 새 코드를 섞어 쓰지 않게 한다.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function stampJs(src, v) {
  return src.replace(/from '(\.{1,2}\/[^'?]+\.js)(\?v=[^']*)?'/g, `from '$1?v=${v}'`);
}

export function stampHtml(html, v) {
  return html.replace(/(href|src)="((?:styles|app)\/[^"?]+\.(?:css|js))(\?v=[^"]*)?"/g, `$1="$2?v=${v}"`);
}

function walk(dir) {
  return readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const v = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}`;
  for (const f of walk('app').filter((x) => x.endsWith('.js'))) writeFileSync(f, stampJs(readFileSync(f, 'utf8'), v));
  writeFileSync('app/version.js', `export const APP_VERSION = '${v}';\n`);
  writeFileSync('index.html', stampHtml(readFileSync('index.html', 'utf8'), v));
  const m = JSON.parse(readFileSync('content/manifest.json', 'utf8'));
  m.app = v;
  writeFileSync('content/manifest.json', JSON.stringify(m, null, 2) + '\n');
  console.log('코드 버전', v);
}
