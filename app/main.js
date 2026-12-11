import { SECTORS, findSector } from './sectors.js?v=202612111704';
import { parseHash } from './router.js?v=202612111704';
import { createManifestStore, loadSector, loadArticle } from './content-loader.js?v=202612111704';
import { renderHome } from './render/home.js?v=202612111704';
import { APP_VERSION } from './version.js?v=202612111704';
import { reloadTarget } from './update-check.js?v=202612111704';
import { renderSector, renderArticle, renderStatus } from './render/sector.js?v=202612111704';
import { mountEditor } from './editor/panel.js?v=202612111704';

const app = document.getElementById('app');
const TITLE = '대전점 플레이북';
const manifests = createManifestStore();
let renderToken = 0;
let shownVersion = null;
// 관리자 수정 창에 넘길 지금 화면의 글: { path, doc, label, paint(doc) }
let current = null;

function show(html) {
  app.innerHTML = html;
  window.scrollTo(0, 0);
}

function revealCurrentTab() {
  const strip = app.querySelector('.strip');
  const on = strip && strip.querySelector('.tb.on');
  if (on) strip.scrollLeft = on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
}

function setStep(deck, at) {
  const n = Number(deck.dataset.steps);
  const i = Math.max(0, Math.min(n - 1, at));
  deck.dataset.at = String(i);
  deck.querySelectorAll('.step-card').forEach((card, k) => {
    card.hidden = k !== i;
    card.classList.toggle('on', k === i);
  });
  deck.querySelectorAll('.dot').forEach((dot, k) => dot.classList.toggle('on', k === i));
  deck.querySelector('[data-step-nav="prev"]').disabled = i === 0;
  deck.querySelector('[data-step-nav="next"]').disabled = i === n - 1;
}

async function draw() {
  const token = ++renderToken;
  const route = parseHash(location.hash);
  current = null;
  let manifest;
  try {
    manifest = await manifests.get();
  } catch (err) {
    console.error(err);
    if (token === renderToken) show(renderStatus('error'));
    return;
  }
  if (token !== renderToken) return;
  // 서버에 새 화면 코드가 올라왔으면 새 주소로 다시 열어 옛 코드가 남지 않게 한다(한 번만 시도).
  let tried = null;
  try { tried = sessionStorage.getItem('pb-reload'); } catch { /* 저장소를 못 쓰면 시도하지 않음 */ }
  const target = reloadTarget(manifest.app, APP_VERSION, tried, location);
  if (target) {
    let saved = false;
    try { sessionStorage.setItem('pb-reload', manifest.app); saved = true; } catch { /* 반복 방지 표시를 못 남기면 다시 열지 않는다 */ }
    if (saved) { location.replace(target); return; }
  }
  shownVersion = manifest.version;
  const ready = new Set(Array.isArray(manifest.ready) ? manifest.ready : []);

  if (route.view === 'home') {
    document.title = TITLE;
    show(renderHome(SECTORS, ready));
    return;
  }

  if (route.view === 'ref') {
    show(renderStatus('loading'));
    let article;
    try {
      article = await loadArticle(route.slug, manifest.version);
    } catch (err) {
      console.error(err);
      if (token === renderToken) show(renderStatus('error'));
      return;
    }
    if (token !== renderToken) return;
    document.title = `${article.title || '참고 자료'} · ${TITLE}`;
    const paintArticle = (doc) => {
      show(renderArticle(doc, SECTORS, manifest.version));
      app.querySelectorAll('.step-deck').forEach((deck) => setStep(deck, 0));
      revealCurrentTab();
    };
    paintArticle(article);
    app.querySelector('.doc').classList.add('enter');
    current = { path: `content/refs/${route.slug}.json`, doc: article, label: article.title || '글', paint: paintArticle };
    return;
  }

  const sector = findSector(route.id);
  let content = null;
  if (ready.has(sector.id)) {
    show(renderStatus('loading'));
    try {
      content = await loadSector(sector.id, manifest.version);
    } catch (err) {
      console.error(err);
      if (token === renderToken) show(renderStatus('error'));
      return;
    }
    if (token !== renderToken) return;
  }
  document.title = `${sector.name} · ${TITLE}`;
  const paintSector = (doc) => {
    show(renderSector(sector, doc, SECTORS, manifest.version));
    app.querySelectorAll('.step-deck').forEach((deck) => setStep(deck, 0));
    revealCurrentTab();
  };
  paintSector(content);
  app.querySelector('.doc').classList.add('enter');
  if (content) current = { path: `content/sectors/${sector.id}.json`, doc: content, label: sector.name, paint: paintSector };
}

app.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-step-nav]');
  if (!btn) return;
  const deck = btn.closest('.step-deck');
  setStep(deck, Number(deck.dataset.at) + (btn.dataset.stepNav === 'next' ? 1 : -1));
});

// 그리는 도중 예외가 나도 「불러오는 중」에 멈추지 않고 안내를 보여 준다.
async function render() {
  const token = renderToken + 1;
  try {
    await draw();
  } catch (err) {
    console.error(err);
    if (token === renderToken) show(renderStatus('error'));
  }
}

// 홈 화면 앱은 새로고침 버튼이 없으므로, 다시 열 때 내용이 바뀌었으면 새로 그린다.
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible') return;
  try {
    const m = await manifests.get();
    if (m.version !== shownVersion) render();
  } catch (err) {
    console.error(err);
  }
});

mountEditor({
  getCurrent: () => current,
  preview: (doc) => { if (current) current.paint(doc); },
  restore: () => { manifests.invalidate(); render(); },
  onSaved: (path, doc) => { if (current && current.path === path) current.doc = doc; },
});

window.addEventListener('hashchange', render);
render();
