# WEHAGO Q 디자인 검수

WEHAGO Q 모바일 앱의 디자인 검수 문서예요.

- 주소: https://wehago-q-design-qa.pages.dev
- `main`에 푸시하면 Cloudflare Pages가 자동으로 배포해요(1분 안팎).

## 내용 고치기

**`index.html`이 유일한 원본이에요.** 카드 문구, 이미지, 새 섹션, 히스토리(`QA_HIST`) 모두 여기서 고쳐요.

1. 고치기 전에 항상 최신본을 받아요: `git pull`
2. `index.html`을 고치고, 새 이미지는 `img/`에 넣어요.
3. 커밋하고 푸시해요: `git add -A && git commit -m "무엇을 고쳤는지" && git push`
   - 다른 사람이 먼저 푸시했다고 나오면 `git pull` 후 다시 `git push`

GitHub 웹에서 `index.html`을 열어 연필 아이콘으로 바로 고쳐도 돼요.

### 지키면 좋은 것

- `index.html` 위쪽의 Pretendard·supabase·`qa-store.js` 세 줄은 지우지 마세요. 저장 기능이 이 줄로 연결돼요.
- `qa-store.js`를 고쳤다면 `index.html`의 `qa-store.js?v=…` 값도 아무 값으로 바꿔 주세요(브라우저 캐시 갱신).
- 같은 시간에 같은 부분을 여러 명이 고치면 충돌이 날 수 있어요. 큰 작업 전에는 팀 채널에 알려 주세요.

## 저장 기능

- 완료·보류 표시와 코멘트는 `qa-store.js`가 Supabase에 저장해요. 처음 저장할 때 이름을 물어봐요.
- 다른 사람 코멘트 삭제·히스토리 수정 같은 편집자 기능은 주소 뒤에 `?editor=1`을 붙여 한 번 열면 그 브라우저에서 켜져요.
- Supabase 표 준비: `supabase-setup.sql`을 SQL Editor에서 실행해요(이미 되어 있어요).
