import { GROUPS } from '../sectors.js?v=202612092038';
import { sectorHash } from '../router.js?v=202612092038';
import { esc } from '../escape.js?v=202612092038';

// 로고: 사용자 허락 전에는 공식 주소를 그대로 쓴다(작업 6에서 사본으로 바꿀 수 있음).
export const LOGO_SRC = 'assets/logo.svg';

function fold(s, i, ready) {
  const color = GROUPS[s.groupKey].color;
  return `<a class="fold" href="${sectorHash(s.id)}" data-ready="${ready}" style="--fc:${color};--i:${i}">`
    + `<span class="no">${esc(s.id)}</span>`
    + `<span class="fold-txt"><small>${esc(s.group)}</small><b>${esc(s.name)}</b>`
    + (ready ? '' : '<em class="soon">준비 중</em>')
    + '</span></a>';
}

export function renderHome(sectors, readyIds) {
  return '<div class="home">'
    + `<header class="top"><img class="logo logo-inv" src="${LOGO_SRC}" alt="브리즘" /></header>`
    + '<section class="hero"><span class="eyebrow">STORE PLAYBOOK</span>'
    + '<h1>대전점 플레이북</h1><p>폴더를 누르면 그 업무의 차트가 열립니다.</p></section>'
    + '<nav class="folds" aria-label="업무 섹터">'
    + sectors.map((s, i) => fold(s, i, readyIds.has(s.id))).join('')
    + '</nav></div>';
}
