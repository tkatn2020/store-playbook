// 서버의 코드 버전(manifest.app)이 지금 화면 코드와 다르면, 새 주소로 한 번만 다시 연다.
// 주소가 바뀌어야 브라우저가 기억해 둔 옛 index.html 대신 새 파일을 받는다.
export function reloadTarget(serverApp, appVersion, triedApp, loc) {
  if (typeof serverApp !== 'string' || serverApp === '' || serverApp === appVersion) return null;
  if (triedApp === serverApp) return null;
  return `${loc.pathname}?v=${encodeURIComponent(serverApp)}${loc.hash}`;
}
