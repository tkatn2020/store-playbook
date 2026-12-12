// 관리자 수정 창: 「✎ 수정」 단추 → 비밀번호 → (처음 한 번) GitHub 열쇠 등록 → 글자 칸 수정·미리보기·저장.
import { esc } from '../escape.js?v=202612122107';
import { listFields, applyEdits } from './fields.js?v=202612122107';
import { verifyPassword, encryptToken, decryptToken } from './crypto.js?v=202612122107';
import { readFile, putFile, nextVersion } from './github.js?v=202612122107';
import { PASSWORD_CHECK } from './config.js?v=202612122107';

const KEY_PATH = 'content/admin-key.json';
const PW_SLOT = 'pb-admin-pw';

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function errText(err) {
  const m = err && err.message;
  if (m === 'AUTH') return 'GitHub 열쇠가 맞지 않거나 권한이 없습니다. 열쇠를 다시 등록해 주세요.';
  if (m === 'CONFLICT') return '그사이 다른 곳에서 먼저 저장했습니다. 창을 닫고 다시 연 뒤 고쳐 주세요.';
  return '저장하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.';
}

// getCurrent(): { path, doc, label } 또는 null(고칠 글이 없는 화면)
// preview(doc): 그 내용으로 화면만 다시 그린다. restore(): 저장된 내용으로 다시 그린다.
// onSaved(path, doc): 저장한 내용을 지금 화면의 글로 기억시킨다.
export function mountEditor({ getCurrent, preview, restore, onSaved }) {
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'ed-fab';
  fab.textContent = '✎ 수정';
  fab.setAttribute('aria-label', '관리자 수정');
  document.body.appendChild(fab);

  const layer = document.createElement('div');
  layer.className = 'ed-layer';
  layer.hidden = true;
  document.body.appendChild(layer);

  let password = null;
  try { password = sessionStorage.getItem(PW_SLOT); } catch { /* 저장소를 못 쓰면 매번 묻는다 */ }
  let token = null;
  let working = null; // { path, original, fields, saved, manifestPending }

  const close = () => { layer.classList.remove('ed-peek'); layer.hidden = true; layer.innerHTML = ''; document.body.classList.remove('ed-open'); };
  const open = (html) => { layer.innerHTML = `<div class="ed-box" role="dialog" aria-modal="true">${html}</div>`; layer.hidden = false; document.body.classList.add('ed-open'); };
  const msg = (text, bad) => { const el = layer.querySelector('.ed-msg'); if (el) { el.textContent = text; el.classList.toggle('bad', !!bad); } };

  function showLogin() {
    open('<h2>관리자 확인</h2><p class="ed-help">비밀번호를 넣어야 글을 고칠 수 있습니다.</p>'
      + '<input class="ed-in" type="password" inputmode="numeric" autocomplete="off" data-ed="pw" aria-label="비밀번호" />'
      + '<p class="ed-msg" role="status"></p>'
      + '<div class="ed-btns"><button type="button" class="ed-ghost" data-ed-act="close">닫기</button><button type="button" data-ed-act="login">확인</button></div>');
    layer.querySelector('[data-ed="pw"]').focus();
  }

  function showSetup() {
    open('<h2>GitHub 열쇠 등록 (처음 한 번)</h2>'
      + '<p class="ed-help">저장하려면 이 저장소만 고칠 수 있는 GitHub 열쇠가 필요합니다. 붙여 넣으면 비밀번호로 잠근 상태로만 저장됩니다.</p>'
      + '<input class="ed-in" type="password" autocomplete="off" data-ed="token" aria-label="GitHub 열쇠" placeholder="github_pat_…" />'
      + '<p class="ed-msg" role="status"></p>'
      + '<div class="ed-btns"><button type="button" class="ed-ghost" data-ed-act="close">닫기</button><button type="button" data-ed-act="setup">열쇠 등록</button></div>');
  }

  function showEditor() {
    const cur = getCurrent();
    if (!cur) {
      open('<h2>고칠 글이 없습니다</h2><p class="ed-help">섹터나 참고 자료 글을 연 뒤 다시 눌러 주세요.</p><div class="ed-btns"><button type="button" data-ed-act="close">닫기</button></div>');
      return;
    }
    const fields = listFields(cur.doc);
    working = { path: cur.path, original: cur.doc, fields, saved: false, manifestPending: false };
    let group = '';
    const rows = fields.map((f, i) => {
      const [head, ...rest] = f.label.split(' › ');
      const g = head !== group ? `<h3 class="ed-group">${esc(head)}</h3>` : '';
      group = head;
      const input = f.long
        ? `<textarea class="ed-in" rows="${Math.min(8, Math.max(2, Math.ceil(f.value.length / 28)))}" data-ed-field="${i}">${esc(f.value)}</textarea>`
        : `<input class="ed-in" type="text" data-ed-field="${i}" value="${esc(f.value)}" />`;
      return `${g}<label class="ed-row"><span>${esc(rest.join(' › ') || head)}</span>${input}</label>`;
    }).join('');
    open(`<h2>${esc(cur.label)} 고치기</h2>`
      + '<p class="ed-help">글자만 고칠 수 있습니다. <b>**굵게**</b> 표시는 문단에서만 굵은 글씨가 됩니다.</p>'
      + `<div class="ed-fields">${rows}</div>`
      + '<div class="ed-sticky"><p class="ed-msg" role="status"></p>'
      + '<div class="ed-btns"><button type="button" class="ed-ghost" data-ed-act="cancel">닫기</button>'
      + '<button type="button" class="ed-ghost ed-peek-only" data-ed-act="unpeek">계속 고치기</button>'
      + '<button type="button" class="ed-ghost" data-ed-act="preview">미리보기</button><button type="button" data-ed-act="save">저장</button></div></div>');
  }

  function edited() {
    const edits = [];
    layer.querySelectorAll('[data-ed-field]').forEach((el) => {
      const f = working.fields[Number(el.dataset.edField)];
      if (el.value !== f.value) edits.push({ path: f.path, value: el.value });
    });
    return { edits, doc: applyEdits(working.original, edits) };
  }

  async function getToken() {
    if (token) return token;
    const res = await fetch(`${KEY_PATH}?t=${Date.now()}`, { cache: 'no-store' });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('KEY_READ');
    token = await decryptToken(await res.json(), password);
    return token;
  }

  async function afterLogin() {
    try {
      const t = await getToken();
      if (t) showEditor(); else showSetup();
    } catch (err) {
      console.error(err);
      open('<h2>열쇠를 열지 못했습니다</h2><p class="ed-help">열쇠 파일이 손상되었을 수 있습니다. 다시 등록해 주세요.</p><div class="ed-btns"><button type="button" class="ed-ghost" data-ed-act="close">닫기</button><button type="button" data-ed-act="to-setup">다시 등록</button></div>');
    }
  }

  // 지금 화면이 수정 중인 글과 같을 때만 미리 그린다(다른 화면으로 옮겨 갔으면 그리지 않는다).
  function paintIfSame(doc) {
    const cur = getCurrent();
    if (cur && working && cur.path === working.path) preview(doc);
  }

  async function bumpManifest(t) {
    const man = await readFile(t, 'content/manifest.json');
    const m = JSON.parse(man.text);
    m.version = nextVersion(m.version, today());
    await putFile(t, 'content/manifest.json', `${JSON.stringify(m, null, 2)}\n`, `content: 버전 ${m.version}`, man.sha);
  }

  async function save(btn) {
    const { edits, doc } = edited();
    if (edits.length === 0 && !working.manifestPending) { msg('바뀐 글자가 없습니다.'); return; }
    btn.disabled = true;
    msg('저장하는 중…');
    let t;
    try {
      t = await getToken();
      if (edits.length > 0) {
        const remote = await readFile(t, working.path);
        if (!remote || JSON.stringify(JSON.parse(remote.text)) !== JSON.stringify(working.original)) throw new Error('CONFLICT');
        const next = { ...doc, updated: today() };
        await putFile(t, working.path, `${JSON.stringify(next, null, 2)}\n`, `content: 사이트에서 글 수정 (${working.path})`, remote.sha);
        // 글이 커밋된 순간부터 이 내용이 기준이다(뒤 단계가 실패해도 다시 저장할 때 충돌로 막히지 않게).
        working.original = next;
        working.saved = true;
        working.manifestPending = true;
        onSaved(working.path, next);
        reloadFields();
        paintIfSame(next);
      }
    } catch (err) {
      console.error(err);
      msg(errText(err), true);
      btn.disabled = false;
      return;
    }
    try {
      await bumpManifest(t);
      working.manifestPending = false;
      msg('저장했습니다. 1~2분 뒤 모든 직원 화면에 반영됩니다.');
    } catch (err) {
      console.error(err);
      msg('글은 저장했지만 직원 화면에 알리는 단계가 실패했습니다. 「저장」을 한 번 더 눌러 주세요.', true);
    } finally {
      btn.disabled = false;
    }
  }

  // 저장 뒤에는 입력란의 기준값을 새 내용으로 맞춘다(같은 칸 순서이므로 값만 바꾼다).
  function reloadFields() {
    working.fields = listFields(working.original);
    layer.querySelectorAll('[data-ed-field]').forEach((el) => {
      const f = working.fields[Number(el.dataset.edField)];
      if (f) el.value = f.value;
    });
  }

  // 저장한 뒤 닫으면 배포를 기다리지 않고 방금 저장한 내용으로 그린다.
  function paintIfSameOrSkip() {
    const cur = getCurrent();
    if (cur && cur.path === working.path) preview(working.original);
  }

  // 다른 화면으로 옮겨 가면 수정 창을 닫아, 고치던 글이 다른 화면 틀에 그려지지 않게 한다.
  window.addEventListener('hashchange', () => { if (!layer.hidden) close(); });

  fab.addEventListener('click', () => { if (password) afterLogin(); else showLogin(); });

  layer.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-ed="pw"]')) layer.querySelector('[data-ed-act="login"]').click();
  });

  layer.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-ed-act]');
    if (!btn) return;
    const act = btn.dataset.edAct;
    if (act === 'close') { close(); return; }
    if (act === 'cancel') { const saved = working && working.saved; close(); if (saved) paintIfSameOrSkip(); else restore(); return; }
    if (act === 'to-setup') { token = null; showSetup(); return; }
    if (act === 'login') {
      const pw = layer.querySelector('[data-ed="pw"]').value;
      btn.disabled = true;
      msg('확인하는 중…');
      const ok = await verifyPassword(pw, PASSWORD_CHECK);
      btn.disabled = false;
      if (!ok) { msg('비밀번호가 맞지 않습니다.', true); return; }
      password = pw;
      try { sessionStorage.setItem(PW_SLOT, pw); } catch { /* 이 탭에서만 기억하지 못해도 계속 쓴다 */ }
      afterLogin();
      return;
    }
    if (act === 'setup') {
      const t = layer.querySelector('[data-ed="token"]').value.trim();
      if (!t) { msg('열쇠를 붙여 넣어 주세요.', true); return; }
      btn.disabled = true;
      msg('등록하는 중…');
      try {
        const blob = await encryptToken(t, password);
        const old = await readFile(t, KEY_PATH);
        await putFile(t, KEY_PATH, `${JSON.stringify(blob, null, 2)}\n`, 'chore: 관리자 열쇠 등록(비밀번호로 암호화)', old && old.sha);
        token = t;
        showEditor();
      } catch (err) {
        console.error(err);
        btn.disabled = false;
        msg(errText(err), true);
      }
      return;
    }
    if (act === 'preview') { paintIfSame(edited().doc); layer.classList.add('ed-peek'); msg('미리보기 중입니다. 아직 저장하지 않았습니다.'); return; }
    if (act === 'unpeek') { layer.classList.remove('ed-peek'); msg(''); return; }
    if (act === 'save') save(btn);
  });
}
