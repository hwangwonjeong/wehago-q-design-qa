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
  const PERSON = '<svg class="av" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M0 12C0 5.37258 5.37258 0 12 0H20C26.6274 0 32 5.37258 32 12V20C32 26.6274 26.6274 32 20 32H12C5.37258 32 0 26.6274 0 20V12Z" fill="#D0D6E5"/><path d="M12 0.5H20C26.3513 0.5 31.5 5.64873 31.5 12V20C31.5 26.3513 26.3513 31.5 20 31.5H12C5.64873 31.5 0.5 26.3513 0.5 20V12C0.5 5.64873 5.64873 0.5 12 0.5Z" stroke="black" stroke-opacity="0.06"/><path d="M18.157 16.668C20.8538 16.8204 22.9375 19.1813 22.9375 22C22.9375 22.3106 22.6856 22.5625 22.375 22.5625C22.0644 22.5625 21.8125 22.3106 21.8125 22C21.8125 19.7181 20.1396 17.9075 18.0903 17.7908L17.8911 17.7849H14.1111L13.9119 17.7915C11.868 17.9143 10.194 19.7258 10.1875 22.0015C10.1866 22.3121 9.93413 22.5633 9.62354 22.5625C9.31296 22.5616 9.06174 22.3091 9.0625 21.9985C9.07079 19.0977 11.2898 16.6771 14.1038 16.6599H17.894L18.157 16.668Z" fill="white"/><path fill-rule="evenodd" clip-rule="evenodd" d="M16 8.5C17.9675 8.5 19.5625 10.095 19.5625 12.0625C19.5625 14.03 17.9675 15.625 16 15.625C14.0325 15.625 12.4375 14.03 12.4375 12.0625C12.4375 10.095 14.0325 8.5 16 8.5ZM16 9.625C14.6538 9.625 13.5625 10.7163 13.5625 12.0625C13.5625 13.4087 14.6538 14.5 16 14.5C17.3462 14.5 18.4375 13.4087 18.4375 12.0625C18.4375 10.7163 17.3462 9.625 16 9.625Z" fill="white"/></svg>';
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
