# Architecture

Browser → Next.js App Router → authorization → repository → SQLite (loopback development) / Supabase PostgreSQL (production).

Collector: authenticated scheduler/manual action → allowlisted connector → bounded fetch/retries → normalized record → canonical URL + SHA256 → upsert/version → notification + audit. Python worker can invoke collection on a schedule and extract supported document text in a separate runtime. Vercel handles interactive requests; Railway runs the worker.

## Boundaries
- `src/lib/domain.ts`: types and deterministic normalization/matching.
- `src/lib/catalog.ts`: source and company reference registry.
- `src/lib/server/store.ts`: persistent repository; JSON state inside one transactional DB row, with normalized production RLS schema reserved for relational expansion. Never store secrets in state.
- `src/lib/server/auth.ts`: verified Supabase user + approved membership and RBAC.
- `src/lib/server/collect.ts`: approved read-only public connectors; no arbitrary network URLs.
- `src/app/api/*`: server validation and authorization for every data operation.
- `src/components/*`: shell, intelligence table, detail panel, management views.
- `worker/`: isolated Python extraction/collection scheduler.

## Security
Same-origin write validation; authentication before data reads; server roles; source allowlist; HTTPS, no redirects, bounded response size/time; parameterized DB writes; sanitized external text; file size and signatures; private storage and owner checks. LLM interface denies confidential documents by default and supplies no tools. Document prompt text cannot authorize actions. All modifications append audit events.

## Persistence and schema
See `supabase/migrations/001_initial.sql`. Production app uses a private workspace state row with member-only read, analyst/admin mutation, and compare-and-swap revision to avoid lost concurrent writes. Normalized records/versions/documents/jobs tables and pgvector are available for migration to high-volume ingestion. Local SQLite uses WAL and atomic transactions. Production has no local fallback.

## Deployment
See `docs/DEPLOYMENT.md`. Hosted integration tests require an actual Supabase project and approved test users. Never claim RLS verified from static SQL alone.

## 2026-12-01 current scope (supersedes older navigation/data scope)

Six primary menus: dashboard, opportunities, companies, Korean security news, library, reports. Management is a utility hub. Forest/neutral colors and rounded readable panels replace the earlier blue accent. Dashboard metrics count relevant actual businesses and competitors; the deadline calendar lists all named programs for the selected day.

Domestic zero-trust/fintech programs and explicitly relevant accelerators only; generic unrelated grants and foreign programs are excluded. Domestic security news only; international official company documents remain. Future recruitment without an announcement is a separate watch target, never an active application count.

Daily 09:00 KST evidence draft from the worker; reviewed daily research uses the Codex automation and versioned report publishing. Local archive import stores original attribution, issuer, observation date and protected saved copies. 93 files imported; 81 extracted, 12 require manual/OCR review. Company facts and comparison entries retain their individual sources and document pages. Hosted membership/Auth/RLS integration, full nationwide connector coverage, OCR/HWP and semantic search remain unverified or unimplemented; do not mark all phases complete.

## 2026-12-04 opportunity calendar and financial programs

See `OPPORTUNITY-CALENDAR.md`. Opportunities default to a named monthly calendar with card view retained. Verified `schedule` entries store date, optional time, kind, certainty and source URL; unknown periods and unannounced recruitment never receive invented dates. Financial institution programs are explicitly included even without security keywords. The bounded `bank-programs` connector searches official Bizinfo public notices hourly; directly blocked or dynamic bank pages are not labeled as connected. The existing JSON workspace supports optional schedule arrays; no relational migration or paid dependency is required. Local browser, calendar classification, source/date validation, and preserved user workflow are required verification points.


## 2026-12-04 기업 분석·대시보드 재구성

최신 지시는 기업을 비교하기 쉬운 구조와 흰색·먹색·중립 회색의 차분한 화면이다. 기존 forest 색상 지시보다 우선한다. 변경·검수 상세는 `UX-REVIEW-2026-12-04.md`를 따른다.

- 기업 분석의 첫 화면은 국내/해외 비교 목록이다. 회사명에서 개요·사업 이력·당사 제품 비교·문서·뉴스로 들어간다. 상세에서는 회사 선택 열과 상위 중복 탭을 숨겨 본문 폭을 확보한다.
- 대시보드는 실제 추적 기업, 신청 기한이 남은 검토 후보, 7일 내 마감, 금융권 후보를 집계한다. 적격 판정 또는 투자 확약으로 표현하지 않는다. 이름·시간·예정 여부가 보이는 4주 일정과 지원 기록을 배치한다.
- 소스 수, 누적 수집 수, 알림 수는 사업 성과 지표로 사용하지 않는다. 뉴스는 발행일순을 기본으로 제목과 동일한 RSS 요약을 반복하지 않는다.
- 카드 모서리는 10~12px 범위로 부드럽게 유지하고, 주요 정보는 표·행·구분선으로 정리한다. 큰 색상 면·장식용 그래프·반복 아이콘을 추가하지 않는다. 다크 모드에도 같은 중립 계열을 적용한다.


## 2026-12-04 ONDOT·IR 작업 공간 확장

최신 참고 검토는 `SERVICE-BENCHMARK-2026-12-04.md`, 화면 규칙은 `ONDOT-REFERENCE.md`, IR 구조와 한계는 `IR-DECKS.md`를 따른다. 현재 AGENTS.md의 여섯 왼쪽 메뉴와 하단 관리 배치를 유지한다. 자료실 내부의 사내 IR 덱에서 원본 PPTX·불변 버전·실제 제출 파일·제출처·결과를 관리하며, 편집 초안은 실제 PPTX로 내보낸다. 업로드 원본의 디자인·이미지를 복원하는 기능으로 표현하지 않는다. 외부 AI는 내부 IR을 전송하지 않으며 공개 수집 자료 기반의 제안만 명시적 서버 설정과 요청 동의가 있을 때 호출한다. 무료 사이트 운영과 API 제공자 요금은 별개이며 유료 계정 개설·호출을 자동 수행하지 않는다.


## 2026-12-04 국내 행사·경쟁사 기사·가독성 보완

`EVENTS-NEWS-2026-12-04.md`에 연결 범위와 한계를 기록했습니다. 사업 기회에 박람회·행사 분류와 박람회 제외 옵션을 함께 제공하며 대시보드에는 확인된 다음 행사를 표시합니다. 회사명·별칭의 국내 기사 검색 RSS와 네이버·구글 검색 링크를 기업 분석에 연결합니다. 본문·표·필터·날짜 등의 작은 글자는 대부분 2px, 15px 본문은 1px 확대하고 줄바꿈·모바일·테마를 다시 확인합니다.
