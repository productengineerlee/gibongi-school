# 공인노무사 유정민 사무소 웹앱

기본기 학교 저장소 안에 잠시 있는 **독립 앱**이다. 밖의 코드를 불러 쓰지 않으며, 밖에서도 이 폴더를 불러 쓰지 않는다.

- 실행: `npm install` 뒤 `npm run dev -- -p 3100`
- 사무소 정보와 시안 표시(`DRAFT`): `lib/office.ts`
- 분야별 안내 글과 법령 확인일: `lib/areas.ts`
- 상담 준비에 적은 내용은 저장하거나 보내지 않는다.

## 공개하기 전에
1. 노무사가 `lib/areas.ts`의 내용과 기한을 확인한다.
2. `lib/office.ts`의 `DRAFT`를 `false`로 바꾼다 (위쪽 띠가 사라지고 검색이 허용된다).

## 따로 떼어 낼 때
1. 이 폴더를 새 저장소로 옮긴다.
2. Vercel 프로젝트를 새 저장소에 연결한다. 그 전까지는 Root Directory를 `nomusa`로 둔다.
3. 원래 저장소의 `tsconfig.json`, `eslint.config.mjs`, `app/globals.css`, `.claude/launch.json`에서 `nomusa` 줄을 지운다.
