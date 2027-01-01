# 공인노무사 유정민 사무소 웹앱

기본기 학교 저장소 안에 잠시 있는 **독립 앱**이다. 밖의 코드를 불러 쓰지 않으며, 밖에서도 이 폴더를 불러 쓰지 않는다.

- 실행: `npm install` 뒤 `npm run dev -- -p 3100`, 주소는 `http://localhost:3100/nomusa`
- 임시 주소: `https://gibongi.vercel.app/nomusa` (검색에 잡히지 않음)
- 배포: 이 폴더에서 `npx vercel deploy --prod`. 깃 푸시로는 배포되지 않는다. 기본기 학교의 `next.config.ts`가 `/nomusa`를 이 배포로 이어 준다.
- 사무소 정보와 시안 표시(`DRAFT`): `lib/office.ts`
- 분야별 안내 글과 법령 확인일: `lib/areas.ts`
- 노동법 이야기 글: `lib/stories.ts` (새 글은 맨 위에)
- 판례·행정해석 글: `lib/cases.ts` (새 글은 맨 위에. 원문을 읽고 새로 쓴다. 노무사가 확인하면 `reviewed: true`, 의견은 `comment`에)
- 상담 준비에 적은 내용은 저장하거나 보내지 않는다.
- 비밀 상담(`/consult`)은 눌러 보는 시안이다. 글이 브라우저 화면에만 있다가 사라지고, `DRAFT`가 `false`면 메뉴와 화면이 모두 닫힌다. 실제로 쓰려면 저장할 서버, 비밀번호 암호화와 시도 횟수 제한, 노무사 로그인, 개인정보 동의와 보관 기간, 새 글 알림이 필요하다.

## 공개하기 전에
1. 노무사가 `lib/areas.ts`, `lib/stories.ts`, `lib/cases.ts`의 내용과 기한을 확인한다.
2. `lib/office.ts`의 `DRAFT`를 `false`로 바꾼다 (위쪽 띠가 사라지고 검색이 허용된다).

## 따로 떼어 낼 때
1. 이 폴더를 새 저장소로 옮긴다.
2. Vercel의 `nomusa` 프로젝트를 새 저장소에 연결하고, `next.config.ts`의 `basePath`를 지운다.
3. 원래 저장소의 `tsconfig.json`, `eslint.config.mjs`, `app/globals.css`, `.claude/launch.json`, `next.config.ts`에서 `nomusa` 줄을 지운다.
