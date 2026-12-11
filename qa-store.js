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
.qn-chip b{color:var(--fg,#1d1f24);font-weight:600}
.qn-chip.in-dock{position:static;box-shadow:none;right:auto;bottom:auto;z-index:auto}
.qn-me{flex:none;display:inline-flex;align-items:center;gap:4px;height:32px;margin-left:-8px;padding:0 12px 0 10px;border:1px solid var(--line2,#d9dce2);border-radius:8px;background:var(--card,#fff);box-sizing:border-box;font:inherit;font-size:14px;font-weight:400;line-height:1;color:#333;cursor:pointer;white-space:nowrap}
.qn-me svg{width:14px;height:14px;color:var(--mute,#868c99)}
.qn-me:hover{color:var(--fg,#1d1f24);border-color:var(--mute,#868c99)}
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
.qn-row button.ok:hover{background:#0943c6;border-color:#0943c6}`;
  document.head.appendChild(css);

  const chip = document.createElement('button');
  chip.type = 'button'; chip.className = 'qn-chip';
  const PERSON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14.876 12.8906C18.4718 13.0939 21.25 16.2418 21.25 20C21.2499 20.4142 20.9142 20.75 20.5 20.75C20.0858 20.75 19.7501 20.4142 19.75 20C19.75 16.9575 17.5195 14.5434 14.7871 14.3877L14.5215 14.3799H9.48145L9.21582 14.3887C6.49066 14.5524 4.2587 16.9678 4.25 20.002C4.24882 20.4161 3.91217 20.7511 3.49805 20.75C3.08394 20.7488 2.74899 20.4121 2.75 19.998C2.76105 16.1302 5.71977 12.9028 9.47168 12.8799H14.5254L14.876 12.8906Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C14.6234 2 16.75 4.12665 16.75 6.75C16.75 9.37335 14.6234 11.5 12 11.5C9.37665 11.5 7.25 9.37335 7.25 6.75C7.25 4.12665 9.37665 2 12 2ZM12 3.5C10.2051 3.5 8.75 4.95508 8.75 6.75C8.75 8.54492 10.2051 10 12 10C13.7949 10 15.25 8.54493 15.25 6.75C15.25 4.95507 13.7949 3.5 12 3.5Z"/></svg>';
  const paintChip = () => {
    chip.innerHTML = PERSON + '<span class="lb"></span>';
    chip.querySelector('.lb').textContent = myName || '이름 등록';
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
  const askName = () => asking || (asking = new Promise(res => {
    const bg = document.createElement('div'); bg.className = 'qn-bg';
    bg.innerHTML = '<form class="qn-box"><button type="button" class="qn-x" aria-label="닫기"><img src="img/ic_close.svg" alt=""></button><h4>이름을 입력해주세요</h4><p>상태 표시와 코멘트에 이 이름이 함께 남아요.<br>이 브라우저에 기억해요.</p><div class="qn-body"><div class="qn-in"><input maxlength="20" placeholder="예: 홍길동 (디자인)" required><button type="button" class="qn-clr" aria-label="지우기"><img src="img/ic_del_fill.svg" alt=""></button></div></div><div class="qn-row"><button type="button" class="no">취소</button><button class="ok">저장</button></div></form>';
    const f = bg.querySelector('form'), inp = f.querySelector('input');
    inp.value = myName;
    const done = v => { bg.remove(); asking = null; res(v); };
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const v = inp.value.trim().slice(0,20); if(!v) return;
      myName = v; LS.set('qa-name', v); paintChip();
      mapOf('people').set(uid, { name: v, at: Date.now() });
      try{ await sb.from(TABLE).upsert({ col: 'people', id: uid, data: { name: v, at: Date.now() }, updated_at: new Date().toISOString() }); }catch(err){}
      done(v);
    });
    f.querySelector('.no').addEventListener('click', () => done(''));
    f.querySelector('.qn-x').addEventListener('click', () => done(''));
    const clr = f.querySelector('.qn-clr');
    clr.addEventListener('mousedown', e => e.preventDefault());
    clr.addEventListener('click', () => { inp.value = ''; inp.focus(); });
    document.body.appendChild(bg); inp.focus();
  }));
  chip.addEventListener('click', askName);
  const needName = async () => {
    if(myName) return;
    const v = await askName();
    if(!v) throw new Error('이름이 없어 저장하지 않았어요');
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
      const m = mapOf('people'), out = {};
      (ids || []).forEach(i => { const p = m.get(i); if(p && p.name) out[i] = { name: p.name }; });
      return out;
    }
  };
  window.claude = { use: async k => k === 'db' ? db : k === 'user' ? user : null };
})();
