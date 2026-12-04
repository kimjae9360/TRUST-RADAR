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
