async function readJson(res, what) {
  if (!res || !res.ok) throw new Error(`${what} 읽기 실패 (${res ? res.status : '응답 없음'})`);
  return res.json();
}

export async function loadManifest(fetchFn = fetch) {
  const res = await fetchFn(`content/manifest.json?t=${Date.now()}`, { cache: 'no-store' });
  return readJson(res, 'manifest');
}

// 홈 화면 앱(새로고침 버튼 없음)에서도 최신 내용을 보도록, manifest 를 유효 시간 동안만 기억한다.
export function createManifestStore(loadFn = loadManifest, { ttlMs = 60000, now = Date.now } = {}) {
  let value = null;
  let loadedAt = 0;
  let pending = null;
  return {
    async get() {
      if (value && now() - loadedAt < ttlMs) return value;
      if (!pending) {
        pending = loadFn()
          .then((v) => { value = v; loadedAt = now(); return v; })
          .finally(() => { pending = null; });
      }
      return pending;
    },
    invalidate() { value = null; },
  };
}

export async function loadSector(id, version, fetchFn = fetch) {
  const res = await fetchFn(`content/sectors/${id}.json?v=${encodeURIComponent(version)}`);
  return readJson(res, `섹터 ${id}`);
}

export async function loadArticle(slug, version, fetchFn = fetch) {
  const res = await fetchFn(`content/refs/${slug}.json?v=${encodeURIComponent(version)}`);
  return readJson(res, `글 ${slug}`);
}
