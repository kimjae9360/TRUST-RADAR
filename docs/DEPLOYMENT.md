# 운영 및 Vercel 배포 준비

## 비용 0원 제약

유료 결제·구독·카드 등록은 진행하지 않습니다. 로컬 PC에서 실행하는 경로가 기본입니다. 현재 [Vercel Fair Use](https://vercel.com/docs/limits/fair-use-guidelines)는 스크래퍼를 허용되지 않는 사용 사례로 명시합니다. UI 호스팅과 수집 실행을 분리해야 하며, 아래 호환 절차가 수집 워커까지 Vercel에 배포해도 된다는 뜻은 아닙니다. 배포 전 최신 약관과 계정 할당량을 확인합니다.

## Supabase 무료 프로젝트 준비

1. 실제 프로젝트에서 무료 플랜·현재 할당량을 확인합니다. 결제 없이 허용되는 범위만 사용합니다.
2. SQL Editor에서 `supabase/migrations/001_initial.sql` 실행.
3. Auth → Providers에서 공개 이메일 가입을 비활성화합니다. Auth 관리자에서 두 사용자만 직접 생성합니다. 임의 가입 사용자에게는 membership이 생기지 않습니다.
4. 두 사용자의 실제 UUID로 다음 SQL 실행(이메일·비밀번호를 저장소에 넣지 않음):

```sql
insert into public.memberships(user_id,role,approved)
values ('FIRST_AUTH_USER_UUID','admin',true),
       ('SECOND_AUTH_USER_UUID','analyst',true);
```

두 분 모두 소스 관리를 해야 하면 두 번째 role도 `admin`으로 지정합니다. DB 트리거가 승인 계정을 최대 두 개로 제한합니다. 이미 승인된 계정을 바꿀 때는 기존 계정을 먼저 해제합니다.

5. URL, publishable key, service role key를 배포 환경에 입력합니다. service role key는 서버 전용입니다. `.env.local`이나 배포 콘솔에 입력하며 채팅·Git에 붙여 넣지 않습니다.
6. `RADAR_LOCAL_PREVIEW=false`. `CRON_SECRET`은 `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` 등으로 운영자가 생성해 비밀 저장소에 보관합니다. 로컬 키와 운영 키를 분리합니다.
7. Storage `documents` bucket은 비공개입니다. 직접 URL 접근을 허용하는 정책을 추가하지 않습니다. 문서는 인증된 서버 다운로드를 사용합니다.

## Vercel 준비 절차

- Git 저장소 연결(현재 GitHub 업로드는 수행하지 않음).
- Framework: Next.js. Install: `npm ci`. Build: `npm run build`. Node: 24.
- `.env.example`의 운영 변수 입력. `RADAR_LOCAL_PREVIEW=false`; Vercel에서는 로컬 인증 우회가 항상 비활성입니다.
- Supabase 없이 배포하면 API는 503과 로그인 안내를 반환합니다. SQLite로 자동 전환하지 않습니다.
- 배포 후 두 계정 성공, 비승인 계정 차단, Viewer 쓰기 차단, 개인 문서 접근, 직접 DB/Storage 접근 차단, 저장 후 새로고침 테스트를 실행합니다. 계정이 없으므로 이 hosted 검증은 아직 수행하지 않았습니다.
- Vercel 요청 본문 한도를 고려해 운영 문서 업로드는 4MB로 제한합니다. 대용량 문서용 signed upload flow는 미구현입니다.

## 자동 수집 워커

Vercel Hobby 자체 Cron은 하루 1회 제한이므로 5분 수집 용도로 사용하지 않습니다. 유료 Railway도 사용하지 않습니다. 기존 PC의 Python 워커를 켜둡니다:

```powershell
$env:RADAR_URL='https://YOUR_APPROVED_DEPLOYMENT_HOST'
# CRON_SECRET은 운영자가 환경변수/별도 비밀 env 파일로 주입
.\.venv\Scripts\python.exe worker/main.py --env-file .env.worker
```

원격 주소에는 HTTPS가 필수입니다. 워커는 `/api/cron`, `/api/worker/documents`만 호출합니다. 이 비밀키는 내부 문서 원본에 접근할 수 있으므로 대표/담당자 외에 공유하지 않습니다. PC 절전·인터넷 단절·호스트 함수 제한 시 자동 수집이 중단될 수 있으며 화면의 실행 시각과 오류를 확인해야 합니다.

## 국내 API 연결

기업마당: [공식 API 신청 및 스키마](https://www.bizinfo.go.kr/apiDetail.do?id=bizinfoApi). 발급된 무료 키를 `BIZINFO_API_KEY`에 입력합니다. 미마감 지원사업 100건 내 보안·기술·육성·입주 관련 자료를 수집하는 어댑터입니다. API 신규/과거 전체 페이지 백필은 추가 구현 대상입니다. 실제 발급키 연결 전에는 운영 연결 완료로 표시하지 않습니다.

나라장터/공공데이터포털, K-Startup, DART 등은 서비스별 무료 이용신청·인증키 및 승인 범위가 필요하며 현재 레지스트리만 등록되어 있습니다. 값을 입력하는 것만으로 미구현 커넥터가 동작하지는 않습니다. 소스 화면의 연결 상태를 기준으로 판단하세요.

## 백업·용량

SQLite DB의 실행 중 백업은 SQLite backup API 또는 종료 후 `data/radar.sqlite`와 `data/uploads`를 함께 복사합니다. Supabase는 운영자가 비공개 DB export 및 Storage 백업을 별도로 관리합니다. JSONB 상태는 소규모 초기 버전용이며 오래된 버전·본문 누적으로 무료 할당량을 넘지 않도록 관찰해야 합니다. 자동 결제 기능은 구현하지 않았습니다.

2026-12-01: 기업마당의 별도 공개 검색 커넥터는 키 없이 연결되어 있으며 API 키 경로와 구분합니다. 한국핀테크지원센터·서울핀테크랩 공개 게시판도 연결했습니다. 기관 전체 범위나 과거 전체 자료 수집은 보장하지 않습니다.

## 2026-12-04 현재 운영 방식
추가 변경: 소유자 요청으로 공개 접속에서 IR 전용 업로드·생성·편집·업체 분류·휴지통/복원을 허용합니다. 일반 관리 API는 계속 인증을 요구합니다. RADAR_PUBLIC_IR_EDIT=false로 IR 공개 수정을 막을 수 있습니다. GPT/Claude 키가 연결되면 생성 기능이 켜지며 IR_DECK_AI_ENABLED=false로 차단할 수 있습니다. 입력한 요청에 대한 전송 동의와 공유 일일 5회·분당 1회 제한을 적용합니다. 실제 유료 API 호출은 자동 검증에 포함하지 않습니다. PPTX 텍스트는 서버의 제한된 ZIP/XML 분석으로 즉시 추출하며, 원본 디자인은 파일에 그대로 보관합니다. PDF는 원본 뷰어로 열며 슬라이드 도형 편집으로 변환하지 않습니다.
최종 변경: 일반 Vercel URL의 자료 조회는 로그인 없이 허용합니다. IR 덱은 별도 메뉴에서 사내 목록이 먼저 표시되며, 생성 폼은 버튼으로 엽니다. 데이터 변경·유료 AI·관리 기능은 관리자 연결 또는 로컬 환경에서만 가능합니다. 아래 초대 방식은 관리자용입니다.
이메일·비밀번호 대신 관리자 초대 링크를 사용합니다. 초대는 30분 내 한 번 교환하고, 브라우저의 HttpOnly/Secure 쿠키로 1년 접속을 유지하며 사용 중 자동 연장합니다. 쿠키 삭제·만료 시 새 링크를 발급합니다. 설정에서 초대 링크를 복사할 수 있습니다.
수집은 PC에서 진행하며 RADAR_SYNC_URL로 Supabase에 전달합니다. PC 종료·절전 시 중단됩니다. 데이터 수집마다 GitHub 푸시나 Vercel 재배포를 하지 않습니다. 클라우드의 관심 표시·담당자·메모·제출 상태와 IR 수정은 수집 동기화가 덮어쓰지 않습니다.
서버 키는 Vercel 환경변수에만 설정합니다. OPENAI_API_KEY, ANTHROPIC_API_KEY, PEXELS_API_KEY 값을 사이트나 Git에 넣지 않습니다. AI 전체 덱 생성은 IR_DECK_AI_ENABLED=true 설정과 화면의 개별 동의가 모두 필요하며 제공자 요금이 적용됩니다. 실제 유료 API 호출 검증은 별도입니다. Pexels 키 존재 여부만 확인하며 사진 검색/삽입은 아직 연결하지 않았습니다.
현재 초대 방식에는 앞 절의 Supabase Auth 사용자 생성 단계가 필요하지 않습니다. workspace_state 및 documents 버킷은 공개하지 않고 서비스 역할로만 서버가 접근합니다. 수집기 연결키 변경 시 RADAR_SYNC_KEY_HASH에 로컬 CRON_SECRET의 SHA256을 설정합니다. 저장소의 초기 연결 지문은 키 원문이 아닙니다.
2026-12-10 소유자 결정: IR은 사내 전용으로 되돌립니다. 위의 공개 IR 수정 설명은 더 이상 적용되지 않으며, `RADAR_PUBLIC_IR=true`를 설정해야만 다시 열립니다. 문서·보고서 공개 열람은 당분간 유지합니다.
