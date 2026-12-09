# 브리즘 매장 플레이북 구현 계획

> **에이전트 작업자용:** 필수 하위 스킬: superpowers:subagent-driven-development(권장) 또는 superpowers:executing-plans 로 작업 단위마다 실행한다. 단계는 체크박스(`- [ ]`)로 추적한다.

**목표:** 대전점 직원이 12개 섹터 업무를 도식·애니메이션과 함께 읽는 정적 홈페이지를 GitHub Pages에 올린다.

**구조:** 빌드 도구 없는 정적 사이트다. 화면 코드(`app/`, `styles/`)와 내용(`content/`)을 나누고, 화면은 내용 JSON을 읽어 HTML 문자열로 그린다. 그리는 함수는 DOM 없이 문자열만 돌려주므로 Node 내장 시험 도구로 검증한다.

**기술:** HTML·CSS·순수 JavaScript(ES 모듈), Node 내장 `node:test`(시험 전용, 배포물에는 Node 불필요), GitHub Pages, `gh` CLI.

**명세:** `docs/PRD-브리즘-매장-플레이북.md` (실행자는 이 계획과 명세를 함께 읽는다)

## 전역 제약

- 로컬 저장소: `C:\dev\store-playbook` · 원격: `tkatn2020/store-playbook`(공개) · 주소: `https://tkatn2020.github.io/store-playbook/`
- 저장소 이름·파일 이름에 「breezm」을 넣지 않는다.
- 검색 차단: `robots.txt` 는 `User-agent: *` / `Disallow: /`, 모든 HTML에 `<meta name="robots" content="noindex, nofollow">`.
- 원고 원문은 `raw/` 에만 두고 `.gitignore` 로 커밋을 막는다. 절대 커밋하지 않는다.
- 색: 남색 `#1D2D63`, 먹색 `#191F28`, 황토 `#D6A679`. 배경(첫 화면) `#141F47`, 종이 `#FAF8F4`.
- 묶음 색: 세일즈 `#2B3F80`, 검사 `#4A6AA8`, 응대·수령 `#B5835A`, AS `#8A4B4B`, 제작·피팅 `#3F6B5C`.
- 글꼴: Pretendard(CDN `https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css`), Plus Jakarta Sans(Google Fonts, 500·700·800).
- 화면 폭 기준: 390px · 768px · 1280px. 누르는 영역은 44px 이상.
- 모든 움직임은 `@media (prefers-reduced-motion: reduce)` 에서 끈다(완성 상태가 기본 스타일, 움직임은 그 상태로 「들어오는」 방식).
- 시험 명령: `npm test` (= `node --test tests/`).
- 커밋: Conventional Commits, 한국어 본문(왜), 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. 파일은 이름으로 스테이징.
- 퀴즈·로그인·편집 화면·검색·매장 선택·사진 업로드는 만들지 않는다(명세 8절).

## 검토 초점

1. 원고에 `<`, `&`, 따옴표가 들어가도 글자 그대로 보여야 한다 → 작업 5의 블록마다 `esc` 시험.
2. 없는 섹터 주소(`#/sector/99`, `#/abc`)로 들어오면 첫 화면이 나와야 한다 → 작업 2 시험.
3. 내용 파일을 못 읽으면(네트워크·JSON 오류) 앱이 멈추지 않고 「내용을 불러오지 못했어요. 새로고침해 주세요.」를 보여야 한다 → 작업 4 시험.
4. 모르는 블록 종류나 필수 칸이 빠진 블록은 그 블록만 건너뛰고 나머지는 그려야 한다 → 작업 5 시험.
5. 긴 섹터 이름·긴 단어·긴 원고가 휴대폰 폭에서 가로로 넘치지 않아야 한다 → 작업 6 실물 확인(390px에서 `document.documentElement.scrollWidth <= 390`).

---

## 파일 구조

```
store-playbook/
  index.html                 껍데기(메타·글꼴·manifest 연결), <main id="app">
  robots.txt                 검색 차단
  manifest.webmanifest       홈 화면 추가(이름 「대전점 플레이북」)
  icons/icon-192.png, icon-512.png, apple-touch-icon.png
  assets/logo.svg            브리즘 로고 사본
  styles/base.css            토큰·첫 화면·탭 줄·문서 틀
  styles/blocks.css          블록 9종 스타일과 움직임
  app/escape.js              esc(text)
  app/sectors.js             SECTORS, GROUPS, findSector(id)
  app/router.js              parseHash(hash), sectorHash(id)
  app/content-loader.js      loadManifest(fetchFn), loadSector(id, version, fetchFn)
  app/render/home.js         renderHome(sectors, readyIds)
  app/render/sector.js       renderSector(sector, content, sectors), renderStatus(kind)
  app/render/blocks/index.js renderBlock(block)  ← 블록 종류별 파일을 모음
  app/render/blocks/*.js     intro, steps, flow, decision, dialogue, diagram, compare, cautions, summary
  app/main.js                연결·주소 변경·단계 카드 넘김·움직임 재생
  content/manifest.json      { "version": "...", "ready": ["01", ...] }
  content/sectors/NN.json    섹터 내용(원고 반영 시 추가)
  content/diagrams/*.svg     장비·공간 도식(원고 반영 시 추가)
  tests/*.test.js            node:test
  docs/PRD-…md, docs/superpowers/plans/…, docs/content-schema.md, docs/운영-절차.md
  raw/                       원고 원문(커밋 금지)
  package.json, .gitignore
```

---

### 작업 1: 저장소 뼈대와 공개 설정

**파일:**
- 만들기: `index.html`, `robots.txt`, `.gitignore`, `package.json`, `app/escape.js`, `tests/escape.test.js`
- 옮기기: 세션 폴더의 `docs/` 전체 → `C:\dev\store-playbook\docs/`

**인터페이스:**
- 만듦: `esc(text: unknown) -> string` (`null`·`undefined` → `""`, 그 밖은 `String()` 후 `& < > " '` 를 엔티티로)

- [ ] **1단계:** `C:\dev\store-playbook` 를 만들고 `git init -b main`, 세션 폴더의 `docs/` 를 복사한다. 세션 작업 폴더를 이곳으로 옮긴다(`change_directory`).
- [ ] **2단계: 실패하는 시험 작성** `tests/escape.test.js`

```js
test('esc는 HTML 특수문자를 바꾼다', () => {
  assert.equal(esc(`<b>"A"&'B'</b>`), '&lt;b&gt;&quot;A&quot;&amp;&#39;B&#39;&lt;/b&gt;');
});
test('esc는 빈 값을 빈 문자열로', () => {
  assert.equal(esc(null), ''); assert.equal(esc(undefined), ''); assert.equal(esc(3), '3');
});
```

- [ ] **3단계:** `npm test` → `esc` 가 없어 실패(FAIL)하는 것을 확인한다.
- [ ] **4단계:** `app/escape.js` 에 `export function esc(text)` 구현. `package.json` 은 `{"type":"module","private":true,"scripts":{"test":"node --test tests/"}}`.
- [ ] **5단계:** `npm test` → 통과(PASS).
- [ ] **6단계:** `robots.txt`(전역 제약 값), `.gitignore`(`raw/`, `node_modules/`), `index.html`(lang="ko", viewport, noindex 메타, 글꼴 2개, `styles/base.css`·`styles/blocks.css`, `<main id="app"></main>`, `<script type="module" src="app/main.js">`). `app/main.js` 는 이 작업에서 빈 파일.
- [ ] **7단계:** 커밋 → `gh repo create tkatn2020/store-playbook --public --source . --push` → `gh api -X POST repos/tkatn2020/store-playbook/pages -f "source[branch]=main" -f "source[path]=/"`.
- [ ] **8단계:** `curl -s https://tkatn2020.github.io/store-playbook/robots.txt` 가 `Disallow: /` 를 돌려줄 때까지 확인(첫 배포는 몇 분 걸릴 수 있음).

### 작업 2: 섹터 목록과 주소

**파일:** 만들기 `app/sectors.js`, `app/router.js`, `tests/sectors.test.js`, `tests/router.test.js`

**인터페이스:**
- 만듦: `SECTORS: Array<{id:'01'..'12', name:string, group:string, groupKey:'sales'|'exam'|'front'|'as'|'craft'}>` (명세 4절의 순서·이름·묶음 그대로)
- 만듦: `GROUPS: Record<groupKey, {name:string, color:string}>` (전역 제약의 묶음 색)
- 만듦: `findSector(id: string) -> sector | undefined`
- 만듦: `parseHash(hash: string) -> {view:'home'} | {view:'sector', id:string}` · `sectorHash(id) -> '#/sector/' + id`

- [ ] **1단계: 실패하는 시험 작성**

```js
test('섹터는 12개이고 순서가 명세와 같다', () => {
  assert.equal(SECTORS.length, 12);
  assert.deepEqual(SECTORS.map(s => s.name), ['응대 세일즈','판매 세일즈','시력검사','AR실','프레임 응대','수령','피팅 AS','검안 AS','디자인 변경 AS','파손 AS','가공 및 검수','기본 피팅']);
  assert.equal(SECTORS[3].id, '04'); assert.equal(SECTORS[3].groupKey, 'exam');
});
test('주소 해석', () => {
  assert.deepEqual(parseHash('#/sector/03'), {view:'sector', id:'03'});
  assert.deepEqual(parseHash(''), {view:'home'});
  assert.deepEqual(parseHash('#/sector/99'), {view:'home'});   // 검토 초점 2
  assert.deepEqual(parseHash('#/abc'), {view:'home'});
  assert.equal(sectorHash('12'), '#/sector/12');
});
```

- [ ] **2단계:** `npm test` → 실패 확인.
- [ ] **3단계:** 두 파일 구현(`parseHash` 는 `findSector` 로 존재 여부 확인).
- [ ] **4단계:** `npm test` → 통과.
- [ ] **5단계:** 커밋.

### 작업 3: 첫 화면(폴더 목록)

**파일:** 만들기 `app/render/home.js`, `styles/base.css`(토큰·첫 화면 부분), `tests/home.test.js`

**인터페이스:**
- 소비: `SECTORS`, `GROUPS`, `sectorHash`, `esc`
- 만듦: `renderHome(sectors, readyIds: Set<string>) -> string`. 폴더는 `<a class="fold" href="#/sector/NN" style="--fc:색;--i:순번">` 이고, 원고가 없으면 `data-ready="false"` 와 작은 「준비 중」 표시.

- [ ] **1단계: 실패하는 시험 작성**

```js
test('첫 화면에 폴더 12개와 링크', () => {
  const html = renderHome(SECTORS, new Set(['01']));
  assert.equal((html.match(/class="fold"/g) || []).length, 12);
  assert.ok(html.includes('href="#/sector/07"'));
  assert.ok(html.includes('대전점'));            // 머리말 「대전점 플레이북」
});
test('원고 없는 섹터는 준비 중 표시', () => {
  const html = renderHome(SECTORS, new Set(['01']));
  assert.equal((html.match(/data-ready="false"/g) || []).length, 11);
});
```

- [ ] **2단계:** 실패 확인 → **3단계:** 구현. 화면 모양은 시안 C(`C 폴더 카드.dc.html`)의 첫 화면을 따른다: 남색 배경, 탭 귀가 달린 폴더, 차례로 떠오르는 움직임(`animation-delay: calc(var(--i) * 40ms)`), 1280px 5열·768px 3열·390px 2열. CSS 그리드에는 `grid-auto-rows: min-content; align-items: start` 를 준다(시안에서 행이 830px로 늘어난 문제 재발 방지).
- [ ] **4단계:** 통과 확인 → **5단계:** 커밋.

### 작업 4: 섹터 화면 틀과 내용 읽기

**파일:** 만들기 `app/render/sector.js`, `app/content-loader.js`, `content/manifest.json`(`{"version":"2026-12-09.1","ready":[]}`), `tests/sector.test.js`, `tests/loader.test.js`; 수정 `styles/base.css`(탭 줄·문서 틀)

**인터페이스:**
- 소비: `SECTORS`, `sectorHash`, `esc`, `renderBlock`(작업 5 — 이 작업에서는 `content.blocks` 가 빈 배열인 경우만 시험)
- 만듦: `loadManifest(fetchFn = fetch) -> Promise<{version:string, ready:string[]}>` — `content/manifest.json?t=<Date.now()>` 를 `{cache:'no-store'}` 로 읽는다.
- 만듦: `loadSector(id, version, fetchFn = fetch) -> Promise<content>` — `content/sectors/${id}.json?v=${version}`. 응답이 실패이거나 JSON이 깨지면 예외.
- 만듦: `renderSector(sector, content | null, sectors) -> string` — 위쪽 탭 줄(현재 섹터 `aria-current="page"`), 「전체 폴더」 링크(`href="#/"`), 제목, 본문. `content` 가 `null` 이면 「준비 중」 안내.
- 만듦: `renderStatus(kind: 'loading'|'error') -> string` — error 문구는 「내용을 불러오지 못했어요. 새로고침해 주세요.」

- [ ] **1단계: 실패하는 시험 작성**

```js
test('탭 줄 12개와 현재 섹터 표시', () => {
  const html = renderSector(findSector('03'), null, SECTORS);
  assert.equal((html.match(/class="tb/g) || []).length, 12);
  assert.ok(/aria-current="page"[^>]*>시력검사/.test(html));
  assert.ok(html.includes('준비 중'));
});
test('읽기 실패 시 예외, 안내 문구', async () => {               // 검토 초점 3
  const bad = async () => ({ ok: false, status: 404 });
  await assert.rejects(loadSector('01', 'v1', bad));
  const broken = async () => ({ ok: true, json: async () => { throw new SyntaxError('x'); } });
  await assert.rejects(loadSector('01', 'v1', broken));
  assert.ok(renderStatus('error').includes('새로고침'));
});
test('manifest는 캐시 없이 읽는다', async () => {
  let seen;
  const f = async (url, opt) => { seen = [url, opt]; return { ok: true, json: async () => ({ version: 'v', ready: [] }) }; };
  await loadManifest(f);
  assert.ok(seen[0].startsWith('content/manifest.json?t=')); assert.equal(seen[1].cache, 'no-store');
});
```

- [ ] **2단계:** 실패 확인 → **3단계:** 구현(탭 줄 모양은 시안 C의 열린 화면: 묶음 색 탭, 현재 탭만 종이색) → **4단계:** 통과 → **5단계:** 커밋.

### 작업 5: 블록 9종

**파일:** 만들기 `app/render/blocks/{index,intro,steps,flow,decision,dialogue,diagram,compare,cautions,summary}.js`, `styles/blocks.css`, `tests/blocks.test.js`, `docs/content-schema.md`

**인터페이스:**
- 만듦: `renderBlock(block) -> string` — `block.type` 으로 고른다. 모르는 종류이거나 필수 칸이 없으면 `''` 를 돌려주고 `console.warn` 한 줄.
- 블록 모양(이 표가 `docs/content-schema.md` 의 원본이다):

| type | 필수 칸 | 그리는 모양과 움직임(명세 6절) |
|---|---|---|
| `intro` | `text` | 섹터 소개 문단, 서서히 나타남 |
| `steps` | `items[{title, body}]` (1개 이상) | 단계 카드 한 장씩 넘김, 진행 점, 이전·다음 버튼(44px) |
| `flow` | `items[{label, note?}]` | 순서도, 연결선이 차례로 채워짐. 390px에서는 세로 |
| `decision` | `question`, `branches[{when, then}]` | 갈림길 도표, 갈래가 차례로 펼쳐짐 |
| `dialogue` | `lines[{who:'staff'|'customer', text}]` | 말풍선, 차례로 등장. 직원은 오른쪽 남색, 고객은 왼쪽 흰색 |
| `diagram` | `src`, `spots[{n, label, body?}]` | `content/diagrams/` 의 SVG 그림 + 번호 설명 목록, 번호가 하나씩 켜짐 |
| `compare` | `do[]`, `dont[]` | 「이렇게 / 이렇게는 안 돼요」 두 칸 |
| `cautions` | `items[]` | 주의 목록 |
| `summary` | `points[]` | 섹터 맨 아래 요약 카드 |

모든 블록은 선택 칸 `title` 을 받는다. 모든 글은 `esc` 를 거친다.

- [ ] **1단계: 실패하는 시험 작성** (블록마다 한 번씩: 정상 입력에서 핵심 문구가 나오는지 + 특수문자)

```js
const samples = {
  intro: { type:'intro', text:'목적 <안내>' },
  steps: { type:'steps', items:[{title:'맞이 & 인사', body:'"어서 오세요"'}] },
  flow: { type:'flow', items:[{label:'A'},{label:'B<'}] },
  decision: { type:'decision', question:'예약?', branches:[{when:'예', then:'이름 확인'}] },
  dialogue: { type:'dialogue', lines:[{who:'staff', text:'안녕하세요'},{who:'customer', text:"네'"}] },
  diagram: { type:'diagram', src:'diagrams/04-ar.svg', spots:[{n:1, label:'측정기'}] },
  compare: { type:'compare', do:['먼저 인사'], dont:['앉아서 묻기'] },
  cautions: { type:'cautions', items:['큰 소리 금지'] },
  summary: { type:'summary', points:['3초 안에 인사'] },
};
for (const [k, b] of Object.entries(samples)) {
  test(`${k} 블록을 그린다`, () => {
    const html = renderBlock(b);
    assert.ok(html.length > 0); assert.ok(!/<안내>|B<|"어서|네'/.test(html));   // 검토 초점 1
  });
}
test('모르는 종류·필수 칸 누락은 건너뛴다', () => {                         // 검토 초점 4
  assert.equal(renderBlock({ type:'quiz' }), '');
  assert.equal(renderBlock({ type:'steps', items:[] }), '');
  assert.equal(renderBlock({ type:'decision', branches:[] }), '');
});
test('섹터 본문은 블록 순서대로, 깨진 블록만 빠진다', () => {
  const html = renderSector(findSector('01'), { blocks:[samples.intro, {type:'x'}, samples.summary] }, SECTORS);
  assert.ok(html.indexOf('목적') < html.indexOf('3초 안에 인사'));
});
```

- [ ] **2단계:** 실패 확인 → **3단계:** 블록 9개 + `index.js` + `blocks.css` 구현, `docs/content-schema.md` 에 위 표와 예시 JSON 1개 → **4단계:** 통과 → **5단계:** 커밋.

### 작업 6: 연결·움직임·홈 화면 추가, 실물 확인

**파일:** 수정 `app/main.js`, `index.html`; 만들기 `manifest.webmanifest`, `icons/*.png`, `assets/logo.svg`, `content/sectors/00-sample.json`(확인용, 확인 후 삭제)

**인터페이스:**
- 소비: 작업 2~5의 모든 함수
- 만듦: `main.js` 동작 — 시작 시 `loadManifest` → 주소에 따라 `renderHome` 또는 `loadSector`+`renderSector` 를 `#app` 에 넣는다. `hashchange` 때 다시 그리고 맨 위로 이동. 읽는 동안 `renderStatus('loading')`, 실패 시 `renderStatus('error')`. 단계 카드 이전·다음은 `#app` 에 이벤트 위임(`data-step-nav="prev|next"`). 페이지를 그릴 때마다 움직임이 다시 재생되도록 문서 요소의 클래스를 새로 붙인다.

- [ ] **1단계:** 로고 사본 저장(출처 `https://resource.breezm.com/website/icons/breezm_logo.svg`, 약 3.7KB — **내려받기 전에 사용자 허락을 받는다**), 첫 화면에서는 흰색으로 반전해 쓴다.
- [ ] **2단계:** 아이콘 3개(남색 바탕 + 황토색 폴더 모양, 192·512·180px)를 스크립트로 만든다. `manifest.webmanifest`: `name` 「대전점 플레이북」, `short_name` 「플레이북」, `start_url` `./`, `display` `standalone`, `background_color` `#141F47`, `theme_color` `#1D2D63`. `index.html` 에 manifest·apple-touch-icon 연결.
- [ ] **3단계:** `main.js` 구현.
- [ ] **4단계:** 확인용 내용 `00-sample.json`(블록 9종 전부, 긴 단어 포함)을 임시로 01번에 연결해 로컬 서버(`npx http-server` 또는 `python -m http.server`)로 띄운다.
- [ ] **5단계: 실물 확인** — 390·768·1280px 각각에서 스크린숏을 찍고 다음을 확인한다.
  - 첫 화면 → 폴더 → 탭 이동 → 「전체 폴더」 → 뒤로 가기가 모두 동작한다.
  - 단계 카드 넘김이 동작하고, 블록 9종이 모두 보인다.
  - 390px에서 `document.documentElement.scrollWidth <= 390` (검토 초점 5).
  - 콘솔 오류 0개, 404 0개.
  - `#/sector/99` 로 들어가면 첫 화면이 나온다.
  - 개발자 도구로 manifest.json 요청을 막으면 오류 안내가 나온다.
  - 동작 줄이기 설정을 흉내 내면 움직임이 멈춘 완성 상태로 보인다.
- [ ] **6단계:** 확인용 내용을 지우고 `npm test` 통과 → 커밋·푸시 → 공개 주소에서 첫 화면이 열리고, 응답 HTML에 `noindex` 가 있는지 `curl` 로 확인.

### 작업 7: 원고 반영 절차 문서

**파일:** 만들기 `docs/운영-절차.md`

- [ ] **1단계:** 명세 7절의 5단계를 실제 명령 수준으로 적는다: 원고를 `raw/NN-YYYYMMDD.md` 로 저장 → 다듬은 글 전문과 바뀐 뜻 후보(수치·순서·단정 표현·가격/할인/내부 정책) 보고 → 로컬 미리보기 스크린숏(390·1280px) → 사용자 「올려」 → `content/sectors/NN.json`·`diagrams/` 추가, `manifest.json` 의 `version` 올리고 `ready` 에 추가 → `npm test` → 커밋·푸시 → 공개 주소에서 확인 → 바뀐 점 한두 줄 보고. 되돌리기는 `git revert`.
- [ ] **2단계:** 커밋·푸시.

---

## 이 계획 밖 (명세 완료 기준 중 남는 것)

- 「첫 원고 1개 섹터가 승인 절차를 거쳐 공개 주소에 반영」은 사용자가 원고를 보내면 `docs/운영-절차.md` 대로 진행한다. 이 계획의 작업이 끝나면 12개 폴더는 모두 「준비 중」 상태로 공개된다.
