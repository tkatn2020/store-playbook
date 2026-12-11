// 참고 자료 카드: 자료마다 요약과 원문 링크. 남의 원문 파일은 올리지 않는다(공개 사이트 저작권).
import { esc, isText, isList, wrap } from './util.js?v=202612111704';
import { SLUG } from '../../router.js?v=202612111704';

const SAFE_URL = /^https:\/\/[^\s"'<>]+$/;
const isInner = (u) => u.startsWith('#/ref/') && SLUG.test(u.slice(6));

function card(item, i) {
  if (!item || !isText(item.title) || !isText(item.summary) || typeof item.url !== 'string' || !(SAFE_URL.test(item.url) || isInner(item.url))) return '';
  const kind = isText(item.kind) ? `<span class="ref-kind">${esc(item.kind)}</span>` : '';
  const source = isText(item.source) ? `<p class="ref-src">${esc(item.source)}</p>` : '';
  const points = isList(item.points)
    ? `<ul class="ref-pts">${item.points.filter(isText).map((t, k) => `<li style="--i:${k}">${esc(t)}</li>`).join('')}</ul>`
    : '';
  return `<li class="ref-card" style="--i:${i}">${kind}<h3>${esc(item.title)}</h3>${source}`
    + `<p class="ref-sum">${esc(item.summary)}</p>${points}`
    + (isInner(item.url)
      ? `<a class="ref-link" href="${esc(item.url)}">글 읽기 →</a></li>`
      : `<a class="ref-link" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">원문 보기 ↗</a></li>`);
}

export function refs(b) {
  if (!isList(b.items)) return '';
  const cards = b.items.map(card).filter(Boolean);
  if (!cards.length) return '';
  return wrap('refs', b, `<ul class="ref-list">${cards.join('')}</ul>`);
}
