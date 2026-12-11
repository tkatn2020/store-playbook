// 한 편짜리 글에 쓰는 블록: para(문단), image(사진·캡처)
import { esc, isText, isList, wrap } from './util.js?v=202612111632';

// 글자를 먼저 바꾼 뒤 **굵게** 만 strong 으로 되살린다.
const rich = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

export function para(b) {
  if (!isList(b.paragraphs)) return '';
  const ps = b.paragraphs.filter(isText).map((t) => `<p>${rich(t)}</p>`).join('');
  return ps ? wrap('para', b, `<div class="prose">${ps}</div>`) : '';
}

const IMG = /^images\/[\w-]+(\.[\w-]+)*\.(png|jpe?g|webp)$/;

export function image(b, ctx = {}) {
  if (typeof b.src !== 'string' || !IMG.test(b.src) || b.src.includes('..')) return '';
  const v = ctx.version ? `?v=${esc(encodeURIComponent(ctx.version))}` : '';
  const cap = isText(b.caption) ? `<figcaption>${esc(b.caption)}</figcaption>` : '';
  return wrap('image', b, `<figure class="pic"><img src="content/${esc(b.src)}${v}" alt="${esc(b.alt || b.caption || '')}" loading="lazy" />${cap}</figure>`);
}
