// 글 JSON 에서 사이트 안에서 고칠 수 있는 글자 칸만 뽑고, 고친 값을 넣은 사본을 만든다.
// 구조 칸(블록 종류·그림 주소·링크·카드 종류·번호·말하는 사람·날짜)은 건드리지 않는다.

const SKIP = new Set(['type', 'src', 'url', 'kind', 'n', 'who', 'id', 'updated', 'ready', 'version', 'app', 'parent']);
const LONG = new Set(['paragraphs', 'body', 'summary', 'text', 'then', 'points', 'items', 'do', 'dont', 'caption']);

const TYPE_NAME = {
  intro: '소개', steps: '단계 카드', flow: '순서도', decision: '갈림길', dialogue: '대화', diagram: '도식',
  compare: '비교', cautions: '주의', summary: '요약', refs: '참고 자료 카드', para: '문단', image: '사진',
};
const KEY_NAME = {
  title: '제목', author: '글쓴이', text: '글', body: '내용', label: '이름', note: '보충', question: '질문',
  when: '조건', then: '결과', paragraphs: '문단', points: '요점', items: '항목', do: '이렇게', dont: '이렇게는 안 돼요',
  summary: '요약', source: '출처', alt: '대체 글', caption: '사진 설명', lines: '대사', spots: '설명', branches: '갈래',
};

const keyName = (k) => KEY_NAME[k] || k;

function walk(value, path, labels, longKey, out) {
  if (typeof value === 'string') {
    out.push({ path, label: labels.join(' › '), value, long: LONG.has(longKey) || value.length > 40 });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => walk(v, [...path, i], [...labels, `${i + 1}번`], longKey, out));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (SKIP.has(k)) continue;
      walk(v, [...path, k], [...labels, keyName(k)], k, out);
    }
  }
}

export function listFields(doc) {
  const out = [];
  if (!doc || typeof doc !== 'object') return out;
  for (const [k, v] of Object.entries(doc)) {
    if (SKIP.has(k)) continue;
    if (k === 'blocks' && Array.isArray(v)) {
      v.forEach((b, i) => {
        const head = `${i + 1}. ${TYPE_NAME[b && b.type] || '블록'}`;
        walk(b, ['blocks', i], [head], '', out);
      });
    } else {
      walk(v, [k], ['글 정보', keyName(k)], k, out);
    }
  }
  return out;
}

export function setAt(doc, path, value) {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  const copy = Array.isArray(doc) ? doc.slice() : { ...doc };
  copy[head] = setAt(doc[head], rest, value);
  return copy;
}

export function applyEdits(doc, edits) {
  return edits.reduce((d, e) => setAt(d, e.path, e.value), doc);
}
