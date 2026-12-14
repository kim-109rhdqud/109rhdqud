# 진행 상황

마지막 업데이트: 2026-10-24

## 완료된 것
- 기본 뷰 구현: 홈, 검색 결과, 밈 상세, 트렌드(기간별 랭킹), 밈 사전(정렬/필터), 역사(연도별 아카이브), 로그인/회원가입(Mock), 마이페이지, 스크랩 목록(독립 화면)
- 스크랩(찜), 최근 본 밈, 로그인 세션 localStorage 영속화 (새로고침해도 유지)
- Mock 데이터 9개 항목 (`src/data/memes.js`의 `MEMES`)
- CLAUDE.md, PROGRESS.md 작성 (PC방 워크플로우용 — git으로 컨텍스트 유지)
- 원본 기획서(초기 제작 프롬프트) 전문을 [docs/SPEC.md](SPEC.md)로 보존, CLAUDE.md에서 참조 연결
- **코드 전면 재작성**: 1227줄짜리 단일 `App.jsx`를 `data/`, `lib/`, `hooks/`, `components/`, `pages/`로 분리. 재작성 과정에서 `vite.config.js`에 `@tailwindcss/vite` 플러그인이 애초에 연결되어 있지 않았던 것을 발견해 수정 — 그동안 Tailwind 유틸리티 클래스가 실제로는 전혀 적용되지 않고 있었음. Vite 스캐폴드 잔재 파일(`App.css`, 미사용 이미지)도 정리.
- SPEC.md 대비 보강한 기능: 관련 밈 섹션을 카테고리별(관련 밈/유행어/상품/챌린지)로 그룹화, 유행 지표에 시간 추이 스파크라인 추가, 검색 결과 없음일 때 유사도 기반 추천으로 개선
- **`npm install` → 빌드 → 린트 → dev 서버까지 전부 실행 검증 완료.** `npm run build`가 Tailwind 유틸리티가 실제로 포함된 CSS(17KB)를 생성하는 것 확인, dev 서버(`localhost:5175`)로 실제 서빙되는 CSS에 `.border-black` 등 클래스가 정상 컴파일되어 있는 것까지 확인. oxlint로 실제 경고 1건(NavBar.jsx에서 렌더 중 컴포넌트 재생성) 발견해 수정 완료, 재실행 시 클린.
- **사용자가 직접 `npm run dev`로 브라우저에서 눈으로 확인 완료** ("아직까지는 좋은거 같아") — 레이아웃·네비게이션 정상 확인됨.
- 위 변경사항 전부 커밋 + push 완료 (`0e5b0bf`).
- **기획 피드백 토론을 [docs/STRATEGY.md](STRATEGY.md)로 정리.** 차별화 전략(콘텐츠 제작자용 원본 소재 라이브러리 + 인증마크 투트랙), 수익모델(프리미엄/B2B + 라이선스 중개) 방향까지 논의됨. CLAUDE.md에서 참조 연결.
- **STRATEGY.md 2-3(인증마크의 순환 신뢰 문제) 해결.** 인증마크의 의미를 "브랜드 권위"가 아니라 "클릭하면 검증 가능한 근거(최초 출처 링크, 독립 출처 2개 이상, 원저작권자 표기, 검수 편집자·검수일, 수정 이력 공개)"로 재정의해 순환 문제를 우회. 이걸로 STRATEGY.md의 모든 스레드(2-1~2-8) 닫힘 — **기획 단계 확정 및 마무리.**
- 새 PC(PC방)에서 세션 재개: Node 신규 설치 확인 → `npm install` → CLAUDE.md에 기록된 Vite `net use`(cmd.exe 스폰 차단) 이슈 재발 확인 및 패치 재적용 → build/lint/dev 서버 재검증 완료.
- **STRATEGY.md 2-3(인증마크의 순환 신뢰 문제) 해결 및 기획 전체 확정.** "브랜드 권위" 대신 "클릭하면 검증 가능한 근거"로 인증마크 의미를 재정의.
- **인증마크(에디터 검증) 기능 구현.** `src/data/memes.js`에 `verification` 필드 추가(알잘딱깔센/오운완/무물 3개 `verified: true` + 출처·검수자·수정이력, 나머지 6개 `verified: false`). [src/components/VerificationBadge.jsx](../src/components/VerificationBadge.jsx) 신규 작성(목록용 배지 + 상세 페이지용 전체 섹션), `MemeCard`/`DetailView`에 연결. build/lint 재검증 완료.
- **백엔드 아키텍처 논의 및 확정** — Node/Express + Neon(Postgres) + Prisma + httpOnly 쿠키 JWT, 모노레포(`server/` 디렉토리) 구조로 결정. 데이터 모델·API 엔드포인트 초안·구현 순서를 [docs/BACKEND.md](BACKEND.md)에 정리.
- **백엔드 골격 구현 + 실제 DB 연동까지 전부 완료** — `server/` 신규(Express 앱, Prisma 스키마, 인증/밈/스크랩/제보 라우트, Mock 데이터 이관용 시드 스크립트). 사용자가 Neon 프로젝트 생성 후, 마이그레이션 적용 → Mock 9개 밈 시드 → signup/login/me/memes/scraps API + 에러 케이스(401/409)까지 curl로 실동작 확인 완료. 테스트 계정은 정리해둠.
- **중요 발견 1**: `npm install`도 Prisma처럼 postinstall 스크립트 있는 패키지가 끼면 cmd.exe 스폰이 막혀서 실패할 수 있음 — `--ignore-scripts`로 설치 후 `node node_modules/prisma/build/index.js generate`처럼 직접 실행하면 우회됨.
- **중요 발견 2(꽤 큼)**: 이 PC방 네트워크는 Postgres 기본 포트(5432)도 막아놔서 표준 TCP로는 DB 접속 자체가 불가능했음(443은 정상). `@neondatabase/serverless` + `@prisma/adapter-neon`으로 HTTP/WebSocket 접속하게 바꿔서 해결 — `prisma migrate dev`는 여전히 이 네트워크에서 안 되므로, 스키마 변경 시 `migrate diff --script`로 SQL만 뽑아서 직접 실행하는 방식을 써야 함. 둘 다 CLAUDE.md/BACKEND.md에 상세히 기록해둠.
- **프론트 `AuthView`를 실제 API에 연결 완료** — `src/lib/api.js` 신규(fetch 래퍼), 로그인/회원가입이 진짜 `/auth/*` API를 호출하고 실패 시 에러 메시지도 화면에 뜸. 로그인 세션은 이제 localStorage가 아니라 **서버의 httpOnly 쿠키**로 관리(앱 로드 시 `/auth/me`로 확인). 이 과정에서 User 스키마에 `nickname` 컬럼이 원래 빠져있던 것(프론트 3곳에서 이미 쓰고 있었음)과 비밀번호 입력값이 아예 캡처 안 되던 버그를 발견해 같이 고침. 프론트+백엔드 동시 기동해서 회원가입→쿠키→닉네임 저장까지 end-to-end 확인 완료.
- **회원가입/로그인 필드 확장 + 프로필 수정 기능 추가** (사용자 요청) — 회원가입 시 닉네임/이메일/아이디/실명/생년월일/휴대전화번호 전부 입력받고, 로그인은 이메일 대신 **아이디**로 하도록 변경. `users` 테이블에 컬럼 4개 추가(마이그레이션), 새 페이지 [EditProfileView](../src/pages/EditProfileView.jsx)로 마이페이지에서 "내 정보 수정"(닉네임/이메일/실명/휴대전화번호, 아이디·생년월일은 불변) 가능. 중복 아이디/이메일/휴대전화번호 각각 구체적인 에러 메시지까지 확인. 자세한 내용은 [docs/BACKEND.md](BACKEND.md) 참고.
- **문서 정합성 점검** — CLAUDE.md/PROGRESS.md/BACKEND.md/STRATEGY.md/SPEC.md를 실제 코드(파일 목록·스키마·라우트)와 대조. SPEC.md에 스크랩 화면 분리가 "아직 갭"이라고 잘못 남아있던 것(실제로는 이미 완료됨)과 CLAUDE.md의 컴포넌트/페이지 목록 누락(VerificationBadge, EditProfileView), `useAppState` 설명 오류(user는 이제 localStorage 아님) 등을 발견해 수정.
- **전면 디자인 리뉴얼** (사용자 요청: "진짜 상용 웹처럼, 화려하지만 정신없지 않게") — 기존의 딱딱한 흑백 모노톤·무그림자·직각 컨벤션을 버리고, 브랜드 그라데이션(보라→핑크→로즈) 한 가지를 로고/CTA/1위 배지 등 포인트에만 쓰는 방식으로 전면 리디자인. 카드에 그림자·둥근 모서리·hover 인터랙션 추가, 카테고리별 색상 태그, 랭킹 등락 빨강/파랑(국내 차트 관행), 인증마크는 에메랄드 톤으로 브랜드 컬러와 구분, 네비게이션은 글래스모피즘(backdrop-blur). `src/index.css`에 `@layer components`로 재사용 유틸리티(`btn-primary`, `input-field`, `surface-card` 등) 추가하고 모든 컴포넌트·페이지(총 22개 파일)에 일관 적용. README.md도 Vite 스캐폴드 기본 문구에서 실제 프로젝트 설명으로 교체. Tailwind v4에서 커스텀 클래스를 `@apply`로 중첩할 수 없다는 것도 확인(빌드 에러로 발견, 우회함). build/lint 클린.
- **디자인 후속 다듬기** (사용자 피드백) — 네비게이션의 아바타+로그아웃 아이콘이 뭘 누르는 자리인지 불명확하다는 지적 반영해 "아바타+닉네임+화살표 → 드롭다운(마이페이지/내 정보 수정/로그아웃)" 메뉴로 교체([src/components/NavBar.jsx](../src/components/NavBar.jsx)). 화면 전환이 너무 뚝뚝 끊긴다는 지적도 반영해 전체 화면 전환에 페이드+슬라이드 애니메이션 추가, 로그인/회원가입 성공 시 바로 넘기지 않고 체크마크 확인 화면을 짧게 보여주도록 변경([src/pages/AuthView.jsx](../src/pages/AuthView.jsx)).

## 완료된 것 (2026-09-12 세션 추가)
- **밈 데이터를 정적 import에서 `GET /memes` API로 완전 교체.** `src/lib/api.js`에 `getMemes`/`getScraps`/`addScrap`/`removeScrap` 추가 + 서버 응답을 기존 Mock 데이터 형태로 맞춰주는 `normalizeMeme()` 정규화 로직 추가. `data/rank.js`와 페이지 9개(HomeView/SearchResultsView/DetailView/TrendView/DictionaryView/ArchiveView/ScrapsView/MyPageView/SearchBar/NavBar)를 정적 import 대신 props로 받도록 리팩터. `CATEGORIES`는 정적 유지(DB 이관 대상 아님), `MEMES`/`memeById`는 이제 `server/prisma/seed.js` 전용(지우면 안 됨).
- **스크랩(찜)을 localStorage에서 서버로 완전 이관.** 비로그인 스크랩은 로그인 화면으로 유도하기로 확정(하이브리드 대신 이 방식 선택 — 게스트 스크랩 없음). `useAppState`가 로그인 시에만 `GET /scraps`로 채우고, `toggleScrap`은 낙관적 업데이트 후 실패 시 롤백.
- **검증**: build/lint 클린 + 헤드리스 크롬을 CDP로 직접 조작해서 실제 클릭 시나리오 전부 확인(회원가입→로그인→상세페이지 스크랩→**localStorage를 강제로 지우고 새로고침해도 스크랩 유지**되는 것까지 확인해서 서버 연동 증명). 인증마크 배지도 정상 표시, 콘솔 에러 없음.
- **사용자 역할 관리(신규) 구현.** `requireAdmin` 미들웨어 추가, `GET /users`(admin 전용, PII 최소화해서 nickname/username/email/role만 반환)·`PATCH /users/:id/role` 신규 라우트. 프론트 [AdminUsersView](../src/pages/AdminUsersView.jsx)(admin만 접근, 네비 드롭다운의 "사용자 관리")에서 유저 목록 보고 역할(user/editor/admin) 바로 변경 가능. 최초 admin 계정(`admin`)은 사용자가 직접 회원가입 후 DB에서 role 컬럼 수동 변경으로 부트스트랩 완료 — curl + 실제 admin 계정으로 헤드리스 브라우저 테스트까지 end-to-end 확인.
- 코드 리뷰 통과: `GET /users`가 애초엔 실명/생년월일/휴대폰까지 다 내려주고 있었던 것(불필요한 PII 노출)과 `AdminUsersView`의 미처리 promise rejection을 리뷰에서 잡아서 수정함.
- **설계 검토 완료 — 남은 6개 기능(아래 "진행 중" 참고)의 구현 순서·아키텍처 결정까지 정리해둠.** 라우팅은 새 라이브러리(react-router 등) 대신 기존 `view` state에 `history.pushState`/`popstate`만 얹는 방식으로 결정(이 프로젝트가 지금까지 의존성을 최소로 유지해온 방향과 일치). 커스텀 기간 트렌드는 AI 기반 외부 데이터 수집 없이, 앱 자체 실사용 신호(조회수/검색량)를 매일 스냅샷으로 쌓는 자체 애널리틱스로 대체하기로 함(배포 직후엔 데이터 거의 없다는 점 사용자에게 고지 필요).

## 완료된 것 (2026-09-13 세션 추가)
- **새 PC(PC방) 세팅 재확인** — Node v24.21.0 기설치 확인. 루트/서버 모두 `node_modules` 없는 상태였어서 새로 설치: 루트는 평범한 `npm install`, 서버는 `npm install --ignore-scripts`(prisma postinstall 회피) 후 `node node_modules/prisma/build/index.js generate`.
- **`npm install`이 성공해도 일부 패키지가 손상된 채 설치될 수 있다는 새 이슈 발견 및 해결** — `@tailwindcss/oxide-win32-x64-msvc`의 네이티브 바이너리 손상, `lucide-react` 아이콘 파일 대량 누락(4000여 개 중 1155개만 설치됨, `index.mjs` 포함) 두 건 모두 재현됨. 원인은 이 네트워크의 다운로드 불안정으로 추정. 해당 패키지(또는 전체 `node_modules`+`package-lock.json`) 재설치로 둘 다 해결. Vite의 `net use`/cmd.exe 우회 패치도 새 `node_modules`에 재적용함(둘 다 CLAUDE.md에 기록).
- **최근 본 밈 서버 이관 — 코드 작업 완료.** `server/src/index.js`에 `/recently-viewed` 라우트 마운트, `src/lib/api.js`에 `getRecentlyViewed`/`recordRecentlyViewed` 추가, `useAppState.js`를 스크랩과 동일 패턴(로그인 시에만 서버 fetch/기록, 비로그인 추적 안 함)으로 교체하고 이제 안 쓰는 `src/lib/storage.js` 삭제(localStorage 완전히 걷어냄). 빌드/린트 클린, `curl`로 `/health`·`/recently-viewed`(401 확인)까지 서버 기동 후 확인 완료.
- 스키마 변경분(`RecentlyViewed` 테이블) 마이그레이션 SQL도 생성해둠 — `server/prisma/migrations/20260913180750_add_recently_viewed/migration.sql`. 이 과정에서 `migrate diff --from-migrations`가 문서와 달리 shadow database(=5432 TCP)를 요구해서 이 네트워크에선 안 된다는 것 발견 → 스키마 스냅샷 두 개를 직접 비교하는 `--from-schema-datamodel` 방식으로 우회(CLAUDE.md에 상세 기록). `prisma/migrations/migration_lock.toml`이 애초에 없었던 것도 발견해서 새로 만듦.
- **DB 마이그레이션 적용 완료 + 실동작 확인 완료.** 실제 `DATABASE_URL`을 `server/.env`에 채우고 `apply-migration.js`로 `recently_viewed` 테이블 생성. curl로 비로그인 401, 조회 기록 204, 같은 밈 재조회 시 upsert로 중복 안 쌓이는 것, 최신순 정렬, 5개 초과 시 5개로 잘리는 것까지 전부 확인. 이 항목 완전히 끝남.
- **제보(밈 제안) → 승인 → 실제 밈 등록 흐름 신규 구현.** [SubmitMemeView](../src/pages/SubmitMemeView.jsx)(제보 폼, 이름/카테고리/한줄설명/출처 링크), [MySubmissionsView](../src/pages/MySubmissionsView.jsx)(내 제보 목록, 역할 무관 항상 본인 것만 보이는 `GET /submissions/mine` 신규 분리), [SubmissionQueueView](../src/pages/SubmissionQueueView.jsx)(에디터/관리자 전용 승인 큐, `GET /submissions`는 이제 에디터 전용). 원래 계획엔 없었지만 승인만으론 부족하다는 걸 확인해서(아래 참고) 승인된 제보를 실제로 `POST /memes`로 등록하는 [RegisterMemeView](../src/pages/RegisterMemeView.jsx)까지 같이 만듦 — Meme 스키마 전체 필드(설명 3종/플랫폼/키워드/유행 지표/타임라인/관련영상/관련인물/관련밈)를 채우는 폼, 제보 내용으로 이름/카테고리/한줄소개 미리 채움. `Submission.registeredMemeId` 컬럼 추가(마이그레이션 `20260913200000_add_submission_registered_meme`)해서 같은 제보가 중복 등록되는 걸 막음.
- **인증마크 갱신 UI 신규 구현.** `PATCH /memes/:id/verification`을 curl로 먼저 검증하다가 "인증됨인데 출처가 1개뿐이어도 통과되는" 검증 누락을 발견해 서버에 "독립 출처 2개 이상" 체크 추가(STRATEGY.md 2-3 기준). [DetailView](../src/pages/DetailView.jsx)에 에디터/관리자 전용 [VerificationEditForm](../src/components/VerificationEditForm.jsx) 신규 추가(인증 토글, 출처 추가/삭제, 원저작권자, 수정 메모 → changeLog에 쌓임).
- **코드 리뷰로 실제 버그 여러 건 발견·수정** — ① 제보 승인/반려 낙관적 업데이트의 롤백이 스냅샷 클로저 방식이라 동시에 다른 항목을 처리하면 그 변경을 덮어쓰는 문제 → 서버 재조회 방식으로 수정. ② 밈 등록 시 ID 중복 체크가 사전 체크만 있어서 동시 요청 레이스에 취약 → DB 고유 제약 위반(P2002)을 잡아 409로 변환. ③ **가장 중요**: 같은 제보의 중복 등록 방지 로직이 `$transaction`으로만 감싸져 있었는데, Postgres 기본 격리 수준(READ COMMITTED)에서는 그것만으론 두 동시 요청을 못 막는다는 걸 리뷰에서 지적받음 — `tx.submission.updateMany({ where: { id, registeredMemeId: null }, ... })` 조건부 원자적 UPDATE로 교체하고, 실패 시 방금 만든 밈까지 롤백되는 것까지 curl로 재검증. ④ 제보 카드 마크업이 3곳에 복붙돼 있던 것을 [SubmissionCard](../src/components/SubmissionCard.jsx)로 공용화.
- 위 전부 build/lint 클린 + curl로 각 API의 정상/에러 케이스(401/403/404/409/400) 전부 실동작 확인, 테스트 계정·데이터는 매번 정리. 커밋 + push 완료(`e97bcf5`).
- **실제 URL 라우팅 구현 완료.** [src/lib/routes.js](../src/lib/routes.js) 신규(view state ↔ 실제 경로 매핑, 라우팅 라이브러리 없이 `history.pushState`/`popstate`) — `useAppState.js`의 `setView`에 연결. 기존 `setView(...)` 호출부(~40곳)는 전혀 안 건드림. `registerMeme`의 prefill(제보 큐에서 넘어올 때 채워지는 값)은 URL에 안 실림(새로고침하면 빈 폼 — 북마크 대상 아닌 일회성 화면이라 의도적). build/lint 클린, Vite dev 서버에서 모든 경로 curl로 200 확인. 브라우저 뒤로가기/새로고침 직접 확인은 사용자가 진행 중.
- **배포 착수 — 백엔드(Render) 완료, 프론트(Vercel)는 중단(폰 필요).**
  - 배포 전 실제 버그 발견: `server/package.json`에 `prisma`가 devDependencies에 있고 `generate` 자동 실행 스크립트가 없어서 Render에서 Prisma Client가 안 만들어질 뻔함 → `prisma`를 dependencies로 옮기고 `postinstall: prisma generate` 추가(Prisma 공식 권장 방식).
  - Render가 Node 서비스 기본 Build Command로 `npm install; npm run build`를 쓰는데 `server/`엔 `build` 스크립트가 없어서 첫 배포 실패(`Missing script: "build"`) → 무해한 `"build": "echo ..."` 추가해서 해결.
  - 루트에 `vercel.json`(SPA rewrite) 추가 — 실제 경로가 생겼으니 배포 후 `/meme/:id` 같은 딥링크 새로고침 시 404 안 나게.
  - **Render 배포 성공 + 검증 완료**: `https://trend-book.onrender.com` — `/health` 200, `/memes` 9개 정상 반환(Neon 연결 확인). 환경변수: `DATABASE_URL`/`JWT_SECRET`/`NODE_ENV=production` 설정 완료, `CLIENT_ORIGIN`은 아직 플레이스홀더(Vercel URL 나오면 업데이트 필요).
  - **Vercel은 GitHub 레포 연결까지 진행했는데 계정 2FA(인증 앱) 설정 화면에서 멈춤 — 휴대폰이 있어야 진행 가능해서 다음 세션으로 미룸.**

## 완료된 것 (2026-09-14 세션 추가)
- **새 PC 세팅** — Node v24.21.0 기설치 확인, git identity도 이미 설정돼 있었음(`109kim`). 루트 `npm install` + 서버 `npm install --ignore-scripts` → `prisma generate` 수동 실행, Vite `net use` 패치 재적용, build/lint 클린 확인. 루트/서버 `.env` 템플릿에서 새로 생성 — `DATABASE_URL`(Neon pooled connection string)과 `JWT_SECRET`은 사용자가 보관해둔 값 붙여넣음.
- **Vercel 배포 완료.** 2FA는 이미 통과된 상태였음(지난 세션 우려와 달리 이번엔 로그인만으로 바로 대시보드 진입). 레포 import → Environment Variables에 `VITE_API_URL=https://trend-book.onrender.com` 자동 감지된 값 그대로 Deploy. 프로덕션 URL: `https://109rhdqud.vercel.app`.
- Render의 `CLIENT_ORIGIN`을 Vercel URL로 갱신 → 자동 재배포 성공 확인(로그 확인: `prisma generate` postinstall 정상 실행, `npm start`로 서비스 기동).
- **end-to-end 최종 확인 완료** — 실제 Vercel URL에서 로그인 세션 유지(admin 계정으로 로그인된 상태 확인), 밈 사전 페이지 실제 DB 데이터 정상 로드(CORS 정상), 밈 상세 페이지 진입 후 새로고침해도 404 없이 정상 로드(URL 라우팅 확인), 스크랩 추가/조회 정상 동작까지 사용자가 직접 브라우저로 확인. **배포 완전히 끝남.**
- **배포 후 코드 리뷰로 보안 취약점 발견 및 수정** — 로그인/회원가입에 rate limit이 전혀 없어서(실명/생년월일/휴대전화까지 수집하는 앱이 무제한 로그인 시도에 노출된 상태) `express-rate-limit`으로 IP당 15분/10회 제한 추가, Render 프록시 뒤에서 실제 클라이언트 IP를 보려고 `trust proxy` 설정도 같이 켬. 로컬 curl로 `RateLimit-Remaining` 헤더 감소하는 것까지 확인.
- 위 전부 build/lint 클린, 커밋+push 완료.
- 기존 테스트 계정 6개는 admin만 남기고 전부 삭제함(2026-09-15) — 연결된 제보(Submission) 2건도 같이 지워야 삭제가 됐음(FK 제약).

## 2026-10-18
- 회원가입/로그인은 아이디+비밀번호 일반 폼 하나로만 유지하기로 결정 — 그 외 가입/인증 관련 부가 기능은 코드·스키마·문서에서 전부 제거함.
- 위 제거에 맞춰 운영 환경 정리도 완료 — 라이브 DB(Neon)에서 해당 컬럼 삭제·필수값 복구, Render 환경변수와 외부 서비스에 만들어둔 관련 앱·키 삭제(Claude in Chrome으로 진행).
- **밈 수정/삭제 기능 추가.** 상세 페이지에 에디터 이상은 "수정"(등록 폼을 기존 값으로 채워서 재사용, `/meme/:id/edit`), 관리자는 "삭제" 버튼. 서버 `PATCH /memes/:id`(에디터)·`DELETE /memes/:id`(관리자) 신규. 밈 id는 공유 링크가 깨지지 않게 수정 불가. 삭제하면 랭킹/인증마크/스크랩/최근 본 기록이 같이 지워지고, 다른 밈의 관련 밈 목록에서도 빠지고, 이 밈으로 등록됐던 제보는 다시 등록 가능한 상태로 돌아감. DB 스키마 변경 없음.
- 검증: 로컬 Postgres에 시드 데이터를 넣고 API 시나리오 32개(권한 401/403, 검증 400, 없는 밈 404, 기존 등록 API 회귀, 삭제 시 연관 데이터 정리)와 브라우저(Playwright) UI 시나리오 16개 전부 통과. build/lint 클린.
- **작업 환경을 PC방(Windows)에서 클라우드 Claude Code로 전환.** CLAUDE.md의 PC방 전용 우회법은 [docs/WINDOWS_PC_NOTES.md](WINDOWS_PC_NOTES.md)로 옮기고 클라우드 기준으로 다시 씀. 세션 시작 시 의존성을 자동 설치하는 `.claude/hooks/session-start.sh`(`npm ci`) 추가.

## 2026-10-24
- **방향 확인**: 창화가 노션 "데이터 수집 방안"에 피드백 — 실시간 수집은 기존 사이트(썸트렌드·캐릿) 방식을 참고하고, **차별점은 2000년대부터의 연도별 아카이브 + 원본 소재 라이브러리 → 과거 밈을 가져오는 게 관건.** 문서를 A(대중 유행)/B(온라인 대유행)/C(커뮤니티 한정) 등급으로 나누고 국립국어원 신어 보고서·빅카인즈·연말 결산 기사·웨이백 머신으로 "확인된 최초 기록"을 붙이는 방식. AI가 후보·교차확인, 등급 판정·등록은 편집자. 이에 따라 작업 순서를 ① 아카이브용 데이터 모델 확장 → ② 과거 밈 후보 조사 → ③ 실시간 트렌드로 잡음.
- **① 아카이브 기록·근거 필드 추가 완료(코드).** `Meme`에 등급·최초 확인 기록·정점 시기·확산 경로·원본 소재 링크·미확인 항목 추가(상세는 CLAUDE.md). 상세 페이지 "기록과 근거" 섹션, 등록/수정 폼 섹션, 카드 등급 배지, 밈 사전 등급 필터. 기존 밈 9개는 전부 비어 있어 "아직 기록 정보가 없어"로 표시됨.
- 검증: 로컬 Postgres에 **이전 스키마로 테이블 생성 → 마이그레이션 SQL 적용 → `migrate diff --from-url`로 새 스키마와 일치 확인**(운영 적용 순서 그대로 재현) → 시드. API 신규 25개(기본값·전체 저장·정리·비우기·검증 실패 9종·POST) + 기존 회귀 32개 통과, 브라우저 UI 14개 + 사전 필터 통과. build/lint 클린.
- **운영 반영 순서(중요)**: 이번 마이그레이션은 컬럼 추가라 **SQL을 먼저 Neon에 적용한 뒤** `main`에 머지해야 함(반대로 하면 새 코드가 없는 컬럼을 조회해서 밈 목록이 깨짐). SQL: `server/prisma/migrations/20261024120000_add_archive_record_fields/migration.sql`.
- 구현 전에 짚은 제약(창화와 공유할 것): 기존 사이트 데이터·화면을 그대로 카피하는 건 저작권·약관 문제라 불가(지표 구성만 참고) / 빅카인즈는 대량 자동 조회 제한·기사 본문 저장 불가(링크·날짜만) / 국어원 보고서는 PDF라 자동 수집 아님 / 웨이백은 일부만 남아 있음 / AI 교차확인은 출처를 만들어낼 수 있어 최종 확인은 사람이 링크를 직접 열어봐야 함 / 2000년대 원본 소재는 대부분 유실 → 그 시기는 "확인된 기록"만 / 특정인 밈 리스크는 삭제 요청 창구를 아카이브 확장 전에 만드는 게 좋음.

## 2026-12-07
- 카테고리에서 "밈" 제거(코드·시드·운영 DB 2건·노션 조사 양식) — 사이트 전체가 밈이라 태그로는 무의미. 창화도 같은 피드백("밈-밈 제거, 밈 › 유행어 구조").
- **운영 DB의 예시 밈 9개와 연결 데이터 전부 삭제**(순위 36·인증 9·스크랩 1·최근 본 7·제보 0). 회원 3명 유지. 사이트는 밈 0개 상태 — 홈 TOP 5·트렌드는 빈 화면(빈 상태 처리 없음, 사용자가 괜찮다고 함).
- **관리자 카테고리 관리 기능 추가** — 카테고리를 DB로 옮기고 관리자 화면(추가·이름 변경·색·순서·필터 표시·삭제)을 만듦. 검증: 로컬 Postgres에서 이전 스키마 → 마이그레이션 → 스키마 일치 확인, API 29개·브라우저 14개 통과.
- 창화 피드백(등재 기준·대중화 시점) 검토: 등재 연도를 "대중화 시점"(언론이 새 현상으로 다루기 시작한 때 / 기사 수 급증)으로 잡기로. 사이트 반영 시 필요한 것 — **"대중화 시점" 칸 신설 + 역사(연도별) 화면을 그 기준으로 배치**, 기사 수 급증은 절대 건수 말고 전년 대비 증가율로(빅카인즈 수록 매체 증가 편향). 아직 구현 안 함(창화 기준 확정 후).
- **Mock Data 표시 전부 제거** — `MockTag` 컴포넌트 삭제, 홈·트렌드·상세·아카이브·인증마크의 "Mock Data" 문구와 하단 문구 정리. 트렌드 "직접 설정"의 해시 기반 가짜 순위(`customRankList`) 삭제 → 실제 집계 전까지 안내 문구. 홈·트렌드 순위가 비면 "아직 순위 데이터가 없어." 표시.
- **관리자 전용 사이트 통계 추가**(`/admin/stats`) — 방문(세션당 1번)·밈 상세 조회(세션당 밈마다 1번)를 날짜별 숫자로만 집계하는 표 2개 + 요약 API + 화면. 검증: 로컬 Postgres에서 API 22개(권한·기간·KST 날짜·집계·Cascade·rate limit JSON 응답)·브라우저 14개 통과.

## 2026-12-08
- **창화 "생각해볼 점" 반영** — 등재 연도 = 대중화 시점. `popularized` 필드 추가, 역사 화면을 대중화 시점으로 배치(월 미상 칸·연도별 개수), 상세에 대중화 시점 박스 + "밈 › 유행어" 경로, 등록 폼에 등재 기준 3개 체크(셋 다 체크해야 등록). 연도 탭이 선택된 해로 자동 스크롤. 검증: 로컬 Postgres에서 API 8개(날짜·근거·링크 검증, 비우면 null) + 브라우저(체크 안 하면 막힘·다 체크하면 등록·수정 화면엔 체크리스트 없음·역사 화면 배치).
- 아직 안 한 것(창화와 먼저 정할 것): 선수 데뷔·연예인 사건 등재 여부, 과거 트래픽 대체 지표(빅카인즈·구글 트렌드·네이버 데이터랩), "제목·명대사"의 의미.
- 관련 키워드를 클릭 가능한 `#태그`로(같은 키워드 밈 모아 보기), 검색어가 키워드보다 길어도 찾히게 검색 매칭 개선(`src/lib/search.js`). 로컬 Postgres로 브라우저 확인 완료.
- 밈 사전 화면 리디자인 — 체크박스 필터(카테고리·등급·키워드 여러 개 선택, 더보기, 칸 안 검색), 모바일 필터 시트, 빈 화면 안내. 모바일에서 메뉴줄 글자가 세로로 깨지던 것 수정(두 줄 배치). 로컬 Postgres + 브라우저(데스크톱·모바일) 확인.
- 사이트 전체 화면 점검(데스크톱·모바일 캡처) 후 묶음별 리디자인 시작. 1차: 홈·트렌드·역사 + 푸터 완료. 2차: 밈 상세(본문 + 오른쪽 요약 칸, 인증마크 수정은 접어둠, 영상은 줄 목록, 빈 섹션 숨김)·목록 화면 폭 `max-w-5xl` 통일 완료. 3차: 입력 화면(로그인·가입·제보·내 정보 수정) 칸마다 이름표(`Field`), 밈 등록·수정 폼을 주제별 카드로 나눔, 카테고리 관리는 색 동그라미를 눌렀을 때만 색 고르기 — 완료. 묶음 리디자인 끝.
- 창화 피드백(2026-12-12) 반영: 밈 등록에서 등록 시점 칸 삭제, 관심도 추이 선택으로(서버 검증도), 유행 시기 [시작] ~ [끝] 두 칸, 임시저장(브라우저 자동 저장·불러오기·지우기). 로컬 Postgres + 브라우저로 등록/수정/임시저장 복원·삭제 확인.
- **다크모드(2026-12-12)** — 네비 해/달 버튼, 처음엔 기기 설정 따라감, 고른 값은 브라우저에 기억. 화면 코드는 안 고치고 `src/index.css`의 `:root.dark`에서 색 변수만 바꿔치기. 로컬에서 모든 화면 라이트/다크·데스크톱/모바일 캡처로 확인.

## 2026-12-14
- 밈 사전 "최근 유행순"이 아무것도 안 뜨던 버그 수정 — 순위(`meme_ranks`) 없는 밈에서 `rank.daily.r`를 읽다 에러. 이제 유행 시기 시작 연·월 기준. 정렬 드롭다운을 기본 `<select>`에서 사이트 디자인 메뉴(`SelectMenu`)로 교체. 같은 메뉴로 사용자 관리 역할·제보 카테고리·밈 등록 등급도 교체 — 이제 앱에 기본 `<select>` 없음.
- **검색 노출 1단계** — 페이지별 제목·설명·공유 카드, robots.txt·sitemap.xml, 밈 페이지를 내용이 들어간 HTML로 내보내는 Vercel 함수(`api/page.js`). 다음: 2단계 구글 서치 콘솔·네이버 서치어드바이저 등록(사용자 가입 필요, 소유 확인 코드는 index.html에), 3단계 도메인(선택).

## 진행 중 / 다음에 할 일

### 완료된 6개 기능
**사용자 확정: 아래 6개 기능 전부 구현(AI 기반 외부 데이터 수집만 제외).** 설계 검토에서 나온 권장 순서:

1. ~~사용자 역할 관리~~ **완료** (위 참고)
2. ~~최근 본 밈 서버 이관~~ **완료** (마이그레이션 적용 + curl 실동작 확인까지, 위 참고)
3. ~~인증마크 갱신 UI~~ **완료** (위 참고 — curl 검증 중 출처 개수 미검증 버그 발견해 같이 고침)
4. ~~제보(Submission) UI~~ **완료** (제보 폼/내 제보 목록/승인 큐 3화면 + 승인된 제보를 실제 밈으로 등록하는 화면까지, 위 참고)
5. **실제 트렌드 데이터 (커스텀 기간)** — (2026-12-07: 가짜 생성은 삭제했고, 밈 조회 집계 `meme_daily_views`는 생김 — 남은 건 이걸로 순위를 계산하는 부분과 검색 이벤트 집계.) 원래 계획: `rank.js`의 해시 기반 가짜 생성(`customRankList`)을 실제 데이터로 교체. 새 모델 `MemeDailyStat`(memeId+date+views+searches, 이벤트마다 upsert 증가) 추가, `POST /memes/:id/view`·`POST /search-events`(둘 다 비로그인 허용 — 실사용 신호라 익명도 카운트) + `GET /memes/trend/custom` 신규. `TrendView`의 커스텀 기간 분기가 동기 함수에서 비동기 fetch로 구조 자체가 바뀌는 게 이 작업의 핵심 — `rank.js`의 `customRankList`/해시 함수는 삭제. **배포 직후엔 데이터가 거의 비어있음 — UI에 그 점을 고지할 것.**
6. ~~실제 URL 라우팅~~ **완료** (위 참고)
7. ~~배포~~ **완료** — 백엔드(Render) `https://trend-book.onrender.com`, 프론트(Vercel) `https://109rhdqud.vercel.app`. `CLIENT_ORIGIN` 연결 + end-to-end 확인까지 전부 끝남(위 2026-09-14 세션 항목 참고).

설계 검토 결과 전문은 이 세션 대화에만 있고 별도 문서화는 안 함 — 다음 세션에서 이어갈 때 위 요약이면 충분할 것.

부가 사항:
- 로컬에서 서버까지 띄워볼 땐 `server/.env`뿐 아니라 **루트 `.env`도** git에 안 잡히니 `.env.example` 보고 새로 만들어야 함(`VITE_API_URL`, 로컬이면 보통 `http://localhost:4000` — 없어도 같은 값이 기본값). 빌드·린트만 할 땐 필요 없음.
- STRATEGY.md에 남겨둔 작은 논리 틈(2-1의 AI 생성 소스 위계, 2-7의 타깃 불일치)은 급하지 않음 — 여유 있을 때 다듬을 것.
- 원본 소재 라이브러리(효과음·자료화면), 프리미엄/B2B 수익모델은 아직 어떤 화면/기능으로 구현할지 미정 — 위 순서보다 후순위.

## 알려진 한계
- 커스텀 기간 트렌드는 아직 비어 있음(가짜 데이터는 2026-12-07 삭제) — 실시간 트렌드는 "데이터 수집 방안" ③단계에서 다룸(아카이브 ①②보다 후순위로 조정)
- 최초 admin 계정 부트스트랩은 여전히 DB 직접 수정 필요(그 이후 승격은 관리 화면으로 가능)
- `server/` 의존성 npm audit: 2026-10-18 `npm audit fix`로 4건 해결(critical 1 — `proxy-addr` IP 위조, moderate 3 — `qs`·`ip-address`). 남은 high 3건은 전부 Prisma CLI 내부 `deepmerge-ts`(설정 파일 로딩할 때만 쓰이고 사용자 요청 데이터는 안 거침)라 실제 공격 경로는 없음 — 고치려면 Prisma 6 → 7 이상 메이저 업그레이드가 필요해서 보류
- 자동화 테스트(유닛/통합)가 전혀 없음 — 지금까지 전부 수동 curl/브라우저 검증으로만 확인

## 세션 마무리 체크리스트
- [ ] 이 파일의 "진행 중 / 다음에 할 일" 업데이트
- [ ] `git add` → `git commit` → `git push`
