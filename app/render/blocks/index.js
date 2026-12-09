import { intro, compare, cautions, summary } from './simple.js';
import { steps, flow, decision, dialogue, diagram } from './visual.js';

const RENDERERS = { intro, steps, flow, decision, dialogue, diagram, compare, cautions, summary };

export function renderBlock(block) {
  const fn = block && RENDERERS[block.type];
  const html = fn ? fn(block) : '';
  if (!html) console.warn('[플레이북] 그리지 못한 블록:', block && block.type);
  return html;
}
