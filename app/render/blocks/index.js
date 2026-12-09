import { intro, compare, cautions, summary } from './simple.js';
import { steps, flow, decision, dialogue, diagram } from './visual.js';
import { refs } from './refs.js';
import { para, image } from './article.js';

const RENDERERS = { intro, steps, flow, decision, dialogue, diagram, compare, cautions, summary, refs, para, image };

export function renderBlock(block, ctx = {}) {
  const fn = block && RENDERERS[block.type];
  const html = fn ? fn(block, ctx) : '';
  if (!html) console.warn('[플레이북] 그리지 못한 블록:', block && block.type);
  return html;
}
