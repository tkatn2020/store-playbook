// 움직임이 있는 도식 블록: steps, flow, decision, dialogue, diagram
import { esc, isText, isList, wrap } from './util.js?v=202612122107';

export function steps(b) {
  if (!isList(b.items) || !b.items.every((s) => s && isText(s.title))) return '';
  const n = b.items.length;
  const cards = b.items.map((s, i) =>
    `<div class="step-card${i === 0 ? ' on' : ''}" data-step="${i}"${i === 0 ? '' : ' hidden'}>`
    + `<span class="step-no">STEP ${i + 1} / ${n}</span><h3>${esc(s.title)}</h3>`
    + (isText(s.body) ? `<p>${esc(s.body)}</p>` : '')
    + `<span class="step-big" aria-hidden="true">${i + 1}</span></div>`).join('');
  const dots = b.items.map((_, i) => `<span class="dot${i === 0 ? ' on' : ''}"></span>`).join('');
  return wrap('steps', b,
    `<div class="step-deck" data-steps="${n}" data-at="0">${cards}`
    + `<div class="step-nav"><div class="dots" aria-hidden="true">${dots}</div>`
    + '<div class="step-btns"><button type="button" class="arr ghost" data-step-nav="prev" aria-label="이전 단계">←</button>'
    + '<button type="button" class="arr" data-step-nav="next" aria-label="다음 단계">→</button></div></div></div>');
}

export function flow(b) {
  if (!isList(b.items) || !b.items.every((s) => s && isText(s.label))) return '';
  const items = b.items.map((s, i) =>
    `<li class="fl-item" style="--i:${i}"><span class="fl-dot">${i + 1}</span><div class="fl-txt"><b>${esc(s.label)}</b>`
    + (isText(s.note) ? `<span>${esc(s.note)}</span>` : '') + '</div></li>').join('');
  return wrap('flow', b, `<ol class="fl" style="--n:${b.items.length}">${items}</ol>`);
}

export function decision(b) {
  if (!isText(b.question) || !isList(b.branches) || !b.branches.every((x) => x && isText(x.when) && isText(x.then))) return '';
  const br = b.branches.map((x, i) =>
    `<li class="br" style="--i:${i}"><span class="br-when">${esc(x.when)}</span><span class="br-arrow" aria-hidden="true">→</span><span class="br-then">${esc(x.then)}</span></li>`).join('');
  return wrap('decision', b, `<div class="dec"><p class="dec-q">${esc(b.question)}</p><ul class="dec-br">${br}</ul></div>`);
}

export function dialogue(b) {
  if (!isList(b.lines) || !b.lines.every((l) => l && isText(l.text))) return '';
  const lines = b.lines.map((l, i) => {
    const who = l.who === 'customer' ? 'customer' : 'staff';
    const label = who === 'customer' ? '고객' : '직원';
    return `<li class="bub ${who}" style="--i:${i}"><span class="who">${label}</span><p>${esc(l.text)}</p></li>`;
  }).join('');
  return wrap('dialogue', b, `<ol class="talk">${lines}</ol>`);
}

export function diagram(b, ctx = {}) {
  if (!isText(b.src) || !/^diagrams\/[\w.-]+\.svg$/.test(b.src) || !isList(b.spots)) return '';
  const spots = b.spots.filter((s) => s && isText(s.label)).map((s, i) =>
    `<li style="--i:${i}"><span class="spot-n">${esc(s.n ?? i + 1)}</span><div><b>${esc(s.label)}</b>`
    + (isText(s.body) ? `<span>${esc(s.body)}</span>` : '') + '</div></li>').join('');
  return wrap('diagram', b,
    `<div class="dia"><figure class="dia-fig"><img src="content/${esc(b.src)}${ctx.version ? `?v=${esc(encodeURIComponent(ctx.version))}` : ''}" alt="${esc(b.title || '도식')}" loading="lazy" /></figure>`
    + `<ol class="dia-spots">${spots}</ol></div>`);
}
