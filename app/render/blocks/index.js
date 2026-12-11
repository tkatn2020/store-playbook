import { intro, compare, cautions, summary } from './simple.js?v=202612111632';
import { steps, flow, decision, dialogue, diagram } from './visual.js?v=202612111632';
import { refs } from './refs.js?v=202612111632';
import { para, image } from './article.js?v=202612111632';

const RENDERERS = { intro, steps, flow, decision, dialogue, diagram, compare, cautions, summary, refs, para, image };

export function renderBlock(block, ctx = {}) {
  const fn = block && RENDERERS[block.type];
  const html = fn ? fn(block, ctx) : '';
  if (!html) console.warn('[플레이북] 그리지 못한 블록:', block && block.type);
  return html;
}
