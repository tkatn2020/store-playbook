async function readJson(res, what) {
  if (!res || !res.ok) throw new Error(`${what} 읽기 실패 (${res ? res.status : '응답 없음'})`);
  return res.json();
}

export async function loadManifest(fetchFn = fetch) {
  const res = await fetchFn(`content/manifest.json?t=${Date.now()}`, { cache: 'no-store' });
  return readJson(res, 'manifest');
}

export async function loadSector(id, version, fetchFn = fetch) {
  const res = await fetchFn(`content/sectors/${id}.json?v=${encodeURIComponent(version)}`);
  return readJson(res, `섹터 ${id}`);
}
