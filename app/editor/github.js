// 사이트 안에서 고친 글을 GitHub 저장소에 바로 커밋한다.
const REPO = 'tkatn2020/store-playbook';
const BRANCH = 'main';
const API = `https://api.github.com/repos/${REPO}/contents/`;

export function toBase64Utf8(text) {
  let s = '';
  for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b);
  return btoa(s);
}

function fromBase64Utf8(b64) {
  const bytes = Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

const headers = (token) => ({
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
});

function fail(status) {
  if (status === 401 || status === 403) return new Error('AUTH');
  if (status === 409 || status === 422) return new Error('CONFLICT');
  return new Error(`GITHUB_${status}`);
}

// 파일이 없으면 null.
export async function readFile(token, path, fetchFn = fetch) {
  const res = await fetchFn(`${API}${path}?ref=${BRANCH}&t=${Date.now()}`, { headers: headers(token), cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw fail(res.status);
  const j = await res.json();
  return { sha: j.sha, text: fromBase64Utf8(j.content) };
}

export async function putFile(token, path, text, message, sha, fetchFn = fetch) {
  const body = { message, content: toBase64Utf8(text), branch: BRANCH };
  if (sha) body.sha = sha;
  const res = await fetchFn(`${API}${path}`, {
    method: 'PUT',
    headers: { ...headers(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw fail(res.status);
  return res.json();
}

export function nextVersion(version, today) {
  const m = typeof version === 'string' && version.startsWith(`${today}.`) ? Number(version.slice(today.length + 1)) : 0;
  return `${today}.${Number.isFinite(m) ? m + 1 : 1}`;
}
