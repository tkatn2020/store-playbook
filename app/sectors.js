export const GROUPS = {
  manual: { name: '필수', color: '#8A6A2E' },
  sales: { name: '세일즈', color: '#2B3F80' },
  exam: { name: '검사', color: '#4A6AA8' },
  front: { name: '응대·수령', color: '#B5835A' },
  as: { name: 'AS', color: '#8A4B4B' },
  craft: { name: '제작·피팅', color: '#3F6B5C' },
  ref: { name: '자료', color: '#5C6170' },
  smart: { name: '제품', color: '#2F6F86' },
};

const LIST = [
  ['매장 업무 매뉴얼', 'manual'],
  ['응대 세일즈', 'sales'], ['판매 세일즈', 'sales'],
  ['시력검사', 'exam'], ['AR실', 'exam'],
  ['프레임 응대', 'front'], ['수령', 'front'],
  ['피팅 AS', 'as'], ['검안 AS', 'as'], ['디자인 변경 AS', 'as'], ['파손 AS', 'as'],
  ['조제가공', 'craft'], ['기본 피팅', 'craft'], ['참고 자료', 'ref'],
  ['고객응대 멘트', 'front'], ['스마트 글라스', 'smart'],
];

export const SECTORS = LIST.map(([name, groupKey], i) => ({
  id: String(i + 1).padStart(2, '0'),
  name,
  groupKey,
  group: GROUPS[groupKey].name,
}));

export function findSector(id) {
  return SECTORS.find((s) => s.id === id);
}
