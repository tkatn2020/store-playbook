// 움직임이 거의 없는 글 위주 블록: intro, compare, cautions, summary
import { esc, isText, isList, wrap } from './util.js?v=202612111632';

const li = (items) => items.filter(isText).map((t, i) => `<li style="--i:${i}">${esc(t)}</li>`).join('');

export function intro(b) {
  if (!isText(b.text)) return '';
  return wrap('intro', b, `<p class="lead">${esc(b.text)}</p>`);
}

export function compare(b) {
  if (!isList(b.do) || !isList(b.dont)) return '';
  return wrap('compare', b,
    '<div class="cmp">'
    + `<div class="cmp-col do"><h3>이렇게</h3><ul>${li(b.do)}</ul></div>`
    + `<div class="cmp-col dont"><h3>이렇게는 안 돼요</h3><ul>${li(b.dont)}</ul></div>`
    + '</div>');
}

export function cautions(b) {
  if (!isList(b.items)) return '';
  return wrap('cautions', b, `<div class="caution-box"><span class="tag">주의</span><ul>${li(b.items)}</ul></div>`);
}

export function summary(b) {
  if (!isList(b.points)) return '';
  return wrap('summary', b, `<div class="sum-card"><span class="tag">기억할 것</span><ul>${li(b.points)}</ul></div>`);
}
