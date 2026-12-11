import { findSector } from './sectors.js?v=202612111640';

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseHash(hash) {
  const h = hash || '';
  const m = /^#\/sector\/(\d{2})$/.exec(h);
  if (m && findSector(m[1])) return { view: 'sector', id: m[1] };
  const r = /^#\/ref\/(.+)$/.exec(h);
  if (r && SLUG.test(r[1])) return { view: 'ref', slug: r[1] };
  return { view: 'home' };
}

export function sectorHash(id) {
  return '#/sector/' + id;
}
