import { esc } from '../../escape.js?v=202612111619';

export { esc };

export const isText = (v) => typeof v === 'string' && v.trim() !== '';
export const isList = (v, min = 1) => Array.isArray(v) && v.length >= min;

export function wrap(type, block, inner) {
  const title = isText(block.title) ? `<h2 class="b-title">${esc(block.title)}</h2>` : '';
  return `<section class="blk b-${type}" data-block="${type}">${title}${inner}</section>`;
}
