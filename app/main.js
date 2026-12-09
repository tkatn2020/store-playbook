import { SECTORS, findSector } from './sectors.js';
import { parseHash } from './router.js';
import { loadManifest, loadSector } from './content-loader.js';
import { renderHome } from './render/home.js';
import { renderSector, renderStatus } from './render/sector.js';

const app = document.getElementById('app');
const TITLE = '대전점 플레이북';
let manifestPromise = null;
let renderToken = 0;

function getManifest() {
  if (!manifestPromise) {
    manifestPromise = loadManifest().catch((err) => { manifestPromise = null; throw err; });
  }
  return manifestPromise;
}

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

async function render() {
  const token = ++renderToken;
  const route = parseHash(location.hash);
  let manifest;
  try {
    manifest = await getManifest();
  } catch (err) {
    console.error(err);
    if (token === renderToken) show(renderStatus('error'));
    return;
  }
  if (token !== renderToken) return;
  const ready = new Set(manifest.ready || []);

  if (route.view === 'home') {
    document.title = TITLE;
    show(renderHome(SECTORS, ready));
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
  show(renderSector(sector, content, SECTORS));
  app.querySelector('.doc').classList.add('enter');
  app.querySelectorAll('.step-deck').forEach((deck) => setStep(deck, 0));
  revealCurrentTab();
}

app.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-step-nav]');
  if (!btn) return;
  const deck = btn.closest('.step-deck');
  setStep(deck, Number(deck.dataset.at) + (btn.dataset.stepNav === 'next' ? 1 : -1));
});

window.addEventListener('hashchange', render);
render();
