import { findSector } from './sectors.js';

export function parseHash(hash) {
  const m = /^#\/sector\/(\d{2})$/.exec(hash || '');
  if (m && findSector(m[1])) return { view: 'sector', id: m[1] };
  return { view: 'home' };
}

export function sectorHash(id) {
  return '#/sector/' + id;
}
