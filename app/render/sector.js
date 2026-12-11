import { GROUPS } from '../sectors.js?v=202612111704';
import { sectorHash } from '../router.js?v=202612111704';
import { esc } from '../escape.js?v=202612111704';
import { renderBlock } from './blocks/index.js?v=202612111704';
import { LOGO_SRC } from './home.js?v=202612111704';

function tab(s, current) {
  const on = s.id === current.id;
  return `<a class="tb${on ? ' on' : ''}" href="${sectorHash(s.id)}" style="--fc:${GROUPS[s.groupKey].color}"`
    + (on ? ' aria-current="page"' : '') + `>${esc(s.name)}</a>`;
}

export function renderSector(sector, content, sectors, version = '') {
  const valid = content !== null && typeof content === 'object';
  const blocks = valid && Array.isArray(content.blocks) ? content.blocks : [];
  const body = valid
    ? blocks.map((b) => renderBlock(b, { version })).join('')
    : '<div class="empty"><p>이 섹터는 내용을 <strong>준비 중</strong>입니다.</p><p>원고가 반영되면 이 자리에 채워집니다.</p></div>';
  return '<div class="sector">'
    + `<header class="top"><img class="logo logo-inv" src="${LOGO_SRC}" alt="브리즘" /><a class="back" href="#/">전체 폴더</a></header>`
    + `<nav class="strip" aria-label="섹터 이동">${sectors.map((s) => tab(s, sector)).join('')}</nav>`
    + '<article class="doc">'
    + `<header class="dh"><span>${esc(sector.id)} · ${esc(sector.group)}</span><h1>${esc(sector.name)}</h1></header>`
    + body
    + '</article></div>';
}

const REF_ID = '13';

// 섹터 안의 한 편짜리 글(참고 자료 글, 고객응대 멘트 소분류 등). parent 가 없으면 참고 자료에 속한다.
export function renderArticle(article, sectors, version = '') {
  const sector = sectors.find((s) => s.id === article.parent) || sectors.find((s) => s.id === REF_ID);
  const blocks = Array.isArray(article.blocks) ? article.blocks : [];
  const meta = [article.author ? `글쓴이 ${esc(article.author)}` : '', article.updated ? esc(article.updated) : ''].filter(Boolean).join(' · ');
  return '<div class="sector">'
    + `<header class="top"><img class="logo logo-inv" src="${LOGO_SRC}" alt="브리즘" /><a class="back" href="${sectorHash(sector.id)}">${esc(sector.name)} 목록</a></header>`
    + `<nav class="strip" aria-label="섹터 이동">${sectors.map((s) => tab(s, sector)).join('')}</nav>`
    + '<article class="doc">'
    + `<header class="dh"><span>${esc(sector.id)} · ${esc(sector.name)}</span><h1>${esc(article.title || '')}</h1>${meta ? `<p class="dh-meta">${meta}</p>` : ''}</header>`
    + blocks.map((b) => renderBlock(b, { version })).join('')
    + '</article></div>';
}

export function renderStatus(kind) {
  if (kind === 'error') {
    return '<div class="status"><p>내용을 불러오지 못했어요. 새로고침해 주세요.</p><a class="back" href="#/">전체 폴더</a></div>';
  }
  return '<div class="status"><p>불러오는 중…</p></div>';
}
