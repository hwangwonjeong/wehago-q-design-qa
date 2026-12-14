/* Q 디자인 검수 · 저장 연결 (GitHub Pages 버전)
   클로드 링크에서 쓰던 저장 기능(window.claude 'db'·'user')을 Supabase로 대신해요.
   SUPA_URL·SUPA_KEY가 비어 있으면 보기 전용으로 열려요. */
(function(){
  const SUPA_URL = 'https://dablbcamiyouyjoiokbs.supabase.co';   // 예: https://abcd1234.supabase.co
  const SUPA_KEY = 'sb_publishable_FsWa5IqmR4Civz6WxcUdzQ_CK8nMTwp';   // Project API keys › anon public
  const TABLE = 'qa_docs';

  const LS = {
    get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },
    set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  };
  if(/[?&]editor=1\b/.test(location.search)) LS.set('qa-editor','1');
  if(!SUPA_URL || !SUPA_KEY || !window.supabase || !supabase.createClient) return;

  const sb = supabase.createClient(SUPA_URL, SUPA_KEY);
  let uid = LS.get('qa-uid');
  if(!uid){ uid = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2,8); LS.set('qa-uid', uid); }
  let myName = LS.get('qa-name') || '';

  const cache = {}, subs = {}, loading = {};
  const mapOf = col => cache[col] || (cache[col] = new Map());

  /* 사람 명단: people[uid] = {name, team, at} 또는 {same: 다른uid}(같은 사람으로 묶기) */
  const norm = v => String(v || '').replace(/\s+/g, '').toLowerCase();
  const parse = p => {
    if(!p || !p.name) return null;
    let name = String(p.name).trim(), team = String(p.team || '').trim();
    if(!team){ const m = name.match(/^(.+?)\s*[\(（]\s*(.+?)\s*[\)）]\s*$/); if(m){ name = m[1].trim(); team = m[2]; } }
    return { name, team, key: norm(name) + '|' + norm(team) };
  };
  const rootOf = id => {
    const m = mapOf('people'); let cur = id;
    for(let i = 0; i < 8; i++){ const p = m.get(cur); if(p && p.same && p.same !== cur) cur = p.same; else break; }
    const me = parse(m.get(cur)); if(!me) return cur;
    let best = cur, bestAt = (m.get(cur) || {}).at || 0;
    m.forEach((p, k) => { if(p && !p.same){ const q = parse(p); if(q && q.key === me.key && (p.at || 0) < bestAt){ best = k; bestAt = p.at || 0; } } });
    return best;
  };
  const personOf = id => parse(mapOf('people').get(rootOf(id)));
  const roster = () => {
    const seen = new Map();
    mapOf('people').forEach((p, k) => { if(p && !p.same){ const q = parse(p); if(q && !seen.has(q.key)) seen.set(q.key, Object.assign({ id: rootOf(k) }, q)); } });
    return [...seen.values()];
  };
  window.qaMe = (by, m) => !!by && (by === m || rootOf(by) === rootOf(uid));
  const emit = col => {
    const m = mapOf(col);
    const sn = { docs: [...m].map(([id,d]) => ({ id, data: () => d })) };
    (subs[col] || []).forEach(s => { try{ s.cb(sn); }catch(e){ console.error(e); } });
  };
  const load = col => loading[col] || (loading[col] = (async () => {
    const { data, error } = await sb.from(TABLE).select('id,data').eq('col', col).range(0, 9999);
    if(error) throw error;
    const m = mapOf(col); m.clear();
    (data || []).forEach(r => m.set(r.id, r.data));
  })());
  sb.channel('qa-docs').on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, p => {
    const r = p.eventType === 'DELETE' ? p.old : p.new;
    if(!r || !r.col) return;
    const m = mapOf(r.col);
    if(p.eventType === 'DELETE') m.delete(r.id); else m.set(r.id, r.data);
    emit(r.col);
  }).subscribe();

  /* 이름 입력 */
  const css = document.createElement('style');
  css.textContent = `.qn-chip{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;align-items:center;gap:6px;padding:7px 12px;border:1px solid var(--line,#dfe2e7);border-radius:999px;background:var(--card,#fff);color:var(--sub,#565c69);font:inherit;font-size:13px;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.08)}
.qn-chip b{color:var(--fg,#333);font-weight:600}
.qn-chip.in-dock{position:static;box-shadow:none;right:auto;bottom:auto;z-index:auto}
.qn-me{flex:none;display:inline-flex;align-items:center;gap:4px;height:32px;margin-left:-8px;padding:0 12px 0 10px;border:1px solid var(--line2,#d9dce2);border-radius:8px;background:var(--card,#fff);box-sizing:border-box;font:inherit;font-size:14px;font-weight:400;line-height:1;color:#333;cursor:pointer;white-space:nowrap}
.qn-me svg{width:14px;height:14px;color:var(--mute,#868c99)}
.qn-me:hover{color:var(--fg,#333);border-color:var(--mute,#868c99)}
.qn-chip.in-dock .lb{max-width:6em;overflow:hidden;text-overflow:ellipsis}
.qn-chip svg{width:16px;height:16px;flex:none}
.qn-bg{position:fixed;inset:0;z-index:70;background:rgba(20,22,28,.35);display:flex;align-items:center;justify-content:center;padding:16px}
.qn-box{position:relative;width:min(400px,100%);box-sizing:border-box;background:#fff;border-radius:20px;padding:24px 0 0;box-shadow:4px 8px 20px rgba(0,0,0,.1);font-family:Pretendard,-apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:-.25px}
.qn-x{position:absolute;top:24px;right:24px;width:18px;height:18px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}
.qn-x img{width:11.6px;height:11.6px;display:block}
.qn-body{padding:12px 24px}
.qn-box h4{margin:0;padding:0 48px;text-align:center;font-size:20px;font-weight:700;line-height:1.5;color:#333}
.qn-box p{margin:0;padding:0 24px;text-align:center;font-size:14px;font-weight:400;line-height:1.5;color:#777}
.qn-in{display:flex;align-items:center;gap:4px;height:44px;box-sizing:border-box;padding:0 12px;background:#fff;border:1px solid #d3d3d3;border-radius:8px;overflow:hidden}
.qn-in:focus-within{border-color:#4a4a4a}
.qn-in input{flex:1 1 0;min-width:0;height:100%;padding:0;border:0;outline:0;background:none;font-family:Pretendard,-apple-system,BlinkMacSystemFont,sans-serif;font-size:15px;font-weight:400;line-height:1.5;letter-spacing:-.25px;color:#333}
.qn-in input::placeholder{color:#b4b4b4;opacity:1}
.qn-clr{display:none;flex:none;width:18px;height:18px;padding:0;border:0;background:none;cursor:pointer;place-items:center}
.qn-in:focus-within .qn-clr{display:grid}
.qn-clr img{width:15px;height:15px;display:block}
.qn-row{display:flex;justify-content:center;gap:4px;padding:12px 24px 24px}
.qn-row button{height:36px;box-sizing:border-box;padding:0 16px;border-radius:6px;border:1px solid #b4b4b4;background:#fff;font-family:inherit;font-size:14px;font-weight:400;line-height:1.5;letter-spacing:-.25px;color:#333;cursor:pointer}
.qn-row button.ok{background:#105aff;border-color:#105aff;color:#fff;font-weight:700}
.qn-row button:hover{border-color:#4a4a4a}
.qn-row button.ok:hover{background:#0943c6;border-color:#0943c6}
.qn-in input[type=search]::-webkit-search-cancel-button{display:none}
.qn-list{margin-top:8px;height:min(240px,40vh);overflow-y:auto;padding:2px 0}
.qn-g{padding:10px 8px 4px;font-size:12px;font-weight:400;line-height:1.5;color:#777}
.qn-o{display:flex;align-items:center;width:100%;height:36px;padding:0 8px;border:0;border-radius:6px;background:none;font-family:inherit;font-size:14px;font-weight:400;line-height:1.5;letter-spacing:-.25px;color:#333;text-align:left;cursor:pointer}
.qn-o:hover{background:rgba(0,0,0,.05)}
.qn-o.on{background:rgba(16,90,255,.08);color:#105aff;font-weight:500}
.qn-empty{padding:16px 0!important;color:#777!important}
.qn-foot{padding:4px 24px 24px;text-align:center}
.qn-self{padding:4px 6px;border:0;background:none;font-family:inherit;font-size:14px;line-height:1.5;letter-spacing:-.25px;color:#777;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.qn-self:hover{color:#333}
.qn-lb{display:block;margin:12px 0 6px;font-size:13px;font-weight:500;line-height:1.5;color:#333}
.qn-lb:first-child{margin-top:0}
.qn-lb span{font-weight:400;color:#777}
.qn-form .qn-in{height:36px;padding:0 10px}
.qn-tin{margin-top:8px}
.qn-form .qn-in input{font-size:14px}
.qn-dd{position:relative}
.qn-ddb{width:100%;height:36px!important;padding:0 10px!important;border-radius:8px!important;font-family:inherit;font-size:14px;line-height:1.5;letter-spacing:-.25px;color:#333;text-align:left;cursor:pointer}
.qn-ddb .v{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.qn-ddb .v.ph{color:#b4b4b4}
.qn-ddb svg{flex:none;width:12px;height:12px;color:#777;transform:rotate(180deg)}
.qn-ddb[aria-expanded="true"]{border-color:#4a4a4a}
.qn-ddb[aria-expanded="true"] svg{transform:none}
.qn-ddm{position:absolute;top:calc(100% + 4px);left:0;right:0;z-index:2;max-height:168px;overflow-y:auto;padding:4px;border:1px solid #4a4a4a;border-radius:6px;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.1)}
.qn-ddm button{display:flex;align-items:center;gap:6px;width:100%;height:32px;padding:0 6px;border:0;border-radius:4px;background:none;font-family:inherit;font-size:14px;font-weight:400;line-height:1.5;letter-spacing:-.25px;color:#333;text-align:left;cursor:pointer}
.qn-ddm button span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.qn-ddm button:hover{background:rgba(0,0,0,.05)}
.qn-ddm button.on{color:#105aff}
.qn-ddm .ck{flex:none;width:18px;height:18px;color:#105aff}
.qn-ddm hr{margin:4px 0;border:0;border-top:1px solid #ededed}
.qn-sb{height:36px;gap:4px;padding:0 10px;border-radius:8px}
.qn-sb input{font-size:14px}
.qn-list{box-sizing:border-box;border:1px solid #d3d3d3;border-radius:8px;padding:4px}
.qn-list::-webkit-scrollbar{width:12px}
.qn-list::-webkit-scrollbar-thumb{background:rgba(0,0,0,.16);border:4px solid transparent;border-radius:999px;background-clip:padding-box}
.qn-list::-webkit-scrollbar-track{background:none}
.qn-es{flex-direction:column}
.qn-es img{display:block;width:72px;height:72px}
.qn-es p{margin:0;padding:0!important;font-size:14px;line-height:1.5;color:#777;text-align:center}
.qn-empty{display:flex;align-items:center;justify-content:center;height:100%;box-sizing:border-box;padding:0 12px!important;font-size:14px!important}
.qn-sb .qn-clr,.qn-sb:not(.has) .qn-clr{display:none}
.qn-sb.has:focus-within .qn-clr{display:grid}
.qn-sic{flex:none;width:18px;height:18px;color:#777}
.qn-sb:focus-within .qn-sic{color:#4a4a4a}`;
  document.head.appendChild(css);

  const chip = document.createElement('button');
  chip.type = 'button'; chip.className = 'qn-chip';
  const PERSON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14.876 12.8906C18.4718 13.0939 21.25 16.2418 21.25 20C21.2499 20.4142 20.9142 20.75 20.5 20.75C20.0858 20.75 19.7501 20.4142 19.75 20C19.75 16.9575 17.5195 14.5434 14.7871 14.3877L14.5215 14.3799H9.48145L9.21582 14.3887C6.49066 14.5524 4.2587 16.9678 4.25 20.002C4.24882 20.4161 3.91217 20.7511 3.49805 20.75C3.08394 20.7488 2.74899 20.4121 2.75 19.998C2.76105 16.1302 5.71977 12.9028 9.47168 12.8799H14.5254L14.876 12.8906Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C14.6234 2 16.75 4.12665 16.75 6.75C16.75 9.37335 14.6234 11.5 12 11.5C9.37665 11.5 7.25 9.37335 7.25 6.75C7.25 4.12665 9.37665 2 12 2ZM12 3.5C10.2051 3.5 8.75 4.95508 8.75 6.75C8.75 8.54492 10.2051 10 12 10C13.7949 10 15.25 8.54493 15.25 6.75C15.25 4.95507 13.7949 3.5 12 3.5Z"/></svg>';
  const paintChip = () => {
    chip.innerHTML = PERSON + '<span class="lb"></span>';
    chip.querySelector('.lb').textContent = myName || '이름 설정';
    chip.classList.toggle('unset', !myName);
    chip.title = myName ? '작성자 이름 바꾸기' : '작성자 이름 설정';
    chip.setAttribute('aria-label', myName ? '작성자 ' + myName + ', 이름 바꾸기' : '작성자 이름 설정');
  };
  paintChip();
  /* 넓은 화면: 위쪽 '최근 검수 · 히스토리' 줄의 히스토리 옆. 좁은 화면(폰): 위 줄이 꽉 차서 아래 코멘트 막대 안 */
  const narrow = window.matchMedia('(max-width: 640px)');
  let sep = null;
  const dockIn = () => {
    const meta = document.querySelector('.tl-meta');
    const d = narrow.matches ? document.querySelector('.cm-dock') : (meta && meta.parentNode);
    if(!d) return false;
    if(chip.parentNode === d) return true;
    if(sep) sep.remove(); sep = null;
    if(narrow.matches){
      sep = document.createElement('span'); sep.className = 'sep'; sep.setAttribute('aria-hidden','true');
      chip.className = 'qn-chip in-dock' + (myName ? '' : ' unset'); d.append(sep, chip);
    } else { chip.className = 'qn-me' + (myName ? '' : ' unset'); meta.after(chip); }
    return true;
  };
  narrow.addEventListener('change', () => dockIn());
  const place = () => {
    if(dockIn()) return;
    if(document.body && !chip.parentNode) document.body.appendChild(chip);
    const mo = new MutationObserver(() => { if(dockIn()) mo.disconnect(); });
    mo.observe(document.body || document.documentElement, { childList: true, subtree: true });
  };
  if(document.body) place(); else document.addEventListener('DOMContentLoaded', place);

  let asking = null;
  const syncName = () => { const p = personOf(uid); const n = p ? p.name : ''; if(n !== myName){ myName = n; LS.set('qa-name', n); paintChip(); } };
  const savePerson = async data => {
    data.at = Date.now();
    mapOf('people').set(uid, data); emit('people');
    try{ await sb.from(TABLE).upsert({ col: 'people', id: uid, data, updated_at: new Date().toISOString() }); }catch(err){}
    syncName();
  };
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
  const askName = () => asking || (asking = new Promise(async res => {
    try{ await load('people'); }catch(e){}
    const bg = document.createElement('div'); bg.className = 'qn-bg';
    bg.innerHTML = '<div class="qn-box" role="dialog" aria-modal="true" aria-labelledby="qn-h"><button type="button" class="qn-x" aria-label="닫기"><img src="img/ic_close.svg" alt=""></button>'
      + '<section class="qn-pick"><h4 id="qn-h">이름 설정</h4><p>목록에서 내 이름을 선택합니다.<br>코멘트와 상태 변경 내역에 이 이름이 표시됩니다.</p>'
      + '<div class="qn-body"><div class="qn-in qn-sb"><input type="search" placeholder="이름을 검색해주세요." aria-label="이름 검색"><button type="button" class="qn-clr" aria-label="지우기"><img src="img/ic_del_fill.svg" alt=""></button><svg class="qn-sic" viewBox="0 0 18 18" aria-hidden="true"><path transform="translate(1.8 1.8)" d="M6.03735 0C9.37169 0 12.0747 2.70302 12.0747 6.03735C12.0747 7.50198 11.5528 8.84447 10.6853 9.88989L13.5974 12.802C13.817 13.0217 13.8171 13.3778 13.5974 13.5974C13.3778 13.8171 13.0217 13.817 12.802 13.5974L9.88989 10.6853C8.84447 11.5528 7.50198 12.0747 6.03735 12.0747C2.70302 12.0747 0 9.37169 0 6.03735C9.66416e-08 2.70302 2.70302 9.66384e-08 6.03735 0ZM6.03735 1.125C3.32434 1.125 1.125 3.32434 1.125 6.03735C1.125 8.75037 3.32434 10.9497 6.03735 10.9497C8.75037 10.9497 10.9497 8.75037 10.9497 6.03735C10.9497 3.32434 8.75037 1.125 6.03735 1.125Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg></div><div class="qn-list" role="listbox" aria-label="이름 목록"></div></div>'
      + '<div class="qn-foot"><button type="button" class="qn-self">목록에 없음 · 직접 입력</button></div></section>'
      + '<form class="qn-form" hidden><h4>이름을 입력해주세요</h4><p>등록하면 목록에 추가되고, 화면에는 이름만 표시됩니다.</p>'
      + '<div class="qn-body"><label class="qn-lb">이름</label><div class="qn-in"><input name="n" maxlength="20" placeholder="예: 홍길동" required></div>'
      + '<label class="qn-lb">팀 <span>(선택)</span></label><div class="qn-dd"><button type="button" class="qn-in qn-ddb" aria-haspopup="listbox" aria-expanded="false"><span class="v ph">팀을 선택해주세요.</span><svg viewBox="0 0 12 12" aria-hidden="true"><path transform="translate(1.5 3.5)" d="M0.146468 4.14635C-0.0487942 4.34161 -0.0487942 4.65812 0.146468 4.85338C0.34173 5.04864 0.658237 5.04864 0.853499 4.85338L4.49998 1.2069L8.14647 4.85338C8.34173 5.04864 8.65824 5.04864 8.8535 4.85338C9.04872 4.65812 9.04875 4.3416 8.8535 4.14635L4.8535 0.14635C4.67045 -0.036696 4.38093 -0.0479725 4.18455 0.112171L4.14647 0.14635L0.146468 4.14635Z" fill="currentColor"/></svg></button><div class="qn-ddm" role="listbox" hidden></div></div>'
      + '<div class="qn-in qn-tin" hidden><input name="t" maxlength="40" placeholder="팀 이름을 입력해주세요."></div></div>'
      + '<div class="qn-row"><button type="button" class="no">취소</button><button class="ok">등록</button></div></form></div>';
    const box = bg.querySelector('.qn-box'), pick = box.querySelector('.qn-pick'), form = box.querySelector('.qn-form');
    const q = pick.querySelector('input'), list = pick.querySelector('.qn-list');
    const done = v => { bg.remove(); document.removeEventListener('keydown', onKey); asking = null; res(v); };
    const onKey = e => { if(e.key === 'Escape') done(''); };
    const mine = rootOf(uid);
    const draw = () => {
      const t = norm(q.value), all = roster().filter(p => !t || norm(p.name).includes(t) || norm(p.team).includes(t));
      all.sort((a, b) => (a.team || '￿').localeCompare(b.team || '￿', 'ko') || a.name.localeCompare(b.name, 'ko'));
      if(!all.length){ list.innerHTML = t ? '<div class="qn-empty qn-es"><img src="img/ic_empty_search.svg" alt="" width="72" height="72"><p>검색결과가 없습니다.<br>검색어를 다시 확인해주세요.</p></div>' : '<p class="qn-empty">아직 등록된 이름이 없습니다.</p>'; return; }
      let html = '', last = null;
      all.forEach(p => {
        if(p.team !== last){ html += '<div class="qn-g">' + esc(p.team || '팀 미입력') + '</div>'; last = p.team; }
        html += '<button type="button" role="option" class="qn-o' + (p.id === mine ? ' on' : '') + '" aria-selected="' + (p.id === mine) + '" data-id="' + esc(p.id) + '">' + esc(p.name) + '</button>';
      });
      list.innerHTML = html;
    };
    list.addEventListener('click', async e => {
      const b = e.target.closest('.qn-o'); if(!b) return;
      const id = b.dataset.id;
      if(id !== uid) await savePerson({ same: id }); else syncName();
      done(myName);
    });
    const sb = pick.querySelector('.qn-sb'), mark = () => sb.classList.toggle('has', !!q.value);
    q.addEventListener('input', () => { mark(); draw(); });
    const clr = pick.querySelector('.qn-clr');
    clr.addEventListener('mousedown', e => e.preventDefault());
    clr.addEventListener('click', () => { q.value = ''; mark(); draw(); q.focus(); });
    const showForm = () => {
      pick.hidden = true; form.hidden = false;
      const n = form.elements.n; if(q.value.trim()) n.value = q.value.trim().slice(0,20); n.focus();
    };
    pick.querySelector('.qn-self').addEventListener('click', showForm);
    let team = '', custom = false;
    const ddb = form.querySelector('.qn-ddb'), ddm = form.querySelector('.qn-ddm'), tin = form.querySelector('.qn-tin');
    const closeDd = () => { ddm.hidden = true; ddb.setAttribute('aria-expanded', 'false'); };
    const setTeam = (v, isCustom) => {
      team = v; custom = isCustom; const lb = ddb.querySelector('.v');
      lb.textContent = isCustom ? '직접 입력' : (v || '팀을 선택해주세요.'); lb.classList.toggle('ph', !isCustom && !v);
      tin.hidden = !isCustom; closeDd(); if(isCustom) form.elements.t.focus();
    };
    ddb.addEventListener('click', e => {
      e.stopPropagation();
      if(!ddm.hidden){ closeDd(); return; }
      const teams = [...new Set(roster().map(p => p.team).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'));
      const CK = '<svg class="ck" viewBox="0 0 18 18" aria-hidden="true"><path d="M3.75 9.4 7.3 12.9 14.25 5.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const opt = (attr, label, on) => '<button type="button" role="option" aria-selected="' + on + '" ' + attr + (on ? ' class="on"' : '') + '><span>' + esc(label) + '</span>' + (on ? CK : '') + '</button>';
      ddm.innerHTML = teams.map(t => opt('data-t="' + esc(t) + '"', t, !custom && t === team)).join('')
        + (teams.length ? '<hr>' : '') + opt('data-c="1"', '직접 입력', custom);
      ddm.hidden = false; ddb.setAttribute('aria-expanded', 'true');
    });
    ddm.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if(!b) return; if(b.dataset.c) setTeam('', true); else setTeam(b.dataset.t, false); });
    bg.addEventListener('click', closeDd);
    form.querySelector('.no').addEventListener('click', () => { if(roster().length){ form.hidden = true; pick.hidden = false; q.focus(); } else done(''); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const n = form.elements.n.value.trim().slice(0,20), t = (custom ? form.elements.t.value : team).trim().slice(0,40); if(!n) return;
      const key = norm(n) + '|' + norm(t), hit = roster().find(p => p.key === key);
      if(hit && hit.id !== uid) await savePerson({ same: hit.id }); else await savePerson({ name: n, team: t });
      done(myName);
    });
    box.querySelector('.qn-x').addEventListener('click', () => done(''));
    document.addEventListener('keydown', onKey);
    document.body.appendChild(bg);
    draw();
    if(roster().length) q.focus(); else { pick.hidden = true; form.hidden = false; form.querySelector('.no').textContent = '취소'; form.elements.n.focus(); }
  }));
  chip.addEventListener('click', askName);
  load('people').then(syncName).catch(() => {});
  (subs.people = subs.people || []).push({ cb: syncName });
  const needName = async () => {
    if(myName) return;
    const v = await askName();
    if(!v) throw new Error('이름이 없어 저장하지 않았습니다');
  };

  const split = path => { const i = path.indexOf('/'); return [path.slice(0,i), path.slice(i+1)]; };
  const put = async (col, id, data) => {
    mapOf(col).set(id, data); emit(col);
    const { error } = await sb.from(TABLE).upsert({ col, id, data, updated_at: new Date().toISOString() });
    if(error) throw error;
  };
  const db = {
    doc(path){
      const [col, id] = split(path);
      return {
        async set(d){ await needName(); await put(col, id, d); },
        async update(patch){ await needName(); const cur = mapOf(col).get(id) || {}; await put(col, id, Object.assign({}, cur, patch)); },
        async delete(){
          mapOf(col).delete(id); emit(col);
          const { error } = await sb.from(TABLE).delete().eq('col', col).eq('id', id);
          if(error) throw error;
        }
      };
    },
    collection(col){
      return {
        onSnapshot(cb, onErr){
          const s = { cb }; (subs[col] = subs[col] || []).push(s);
          load(col).then(() => { if((subs[col] || []).includes(s)) cb({ docs: [...mapOf(col)].map(([id,d]) => ({ id, data: () => d })) }); })
                   .catch(e => { if(onErr) onErr(e); else console.error(e); });
          return () => { subs[col] = (subs[col] || []).filter(x => x !== s); };
        }
      };
    }
  };
  const user = {
    async id(){ return uid; },
    async can(){ return true; },
    async canEdit(){ return LS.get('qa-editor') === '1'; },
    async profiles(ids){
      try{ await load('people'); }catch(e){}
      const out = {};
      (ids || []).forEach(i => { const p = personOf(i); if(p && p.name) out[i] = { name: p.name, team: p.team }; });
      return out;
    }
  };
  window.claude = { use: async k => k === 'db' ? db : k === 'user' ? user : null };
})();
