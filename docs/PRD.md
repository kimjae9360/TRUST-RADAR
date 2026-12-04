# TRUST RADAR PRD

2026-11-30 · SYINNOVATION · Internal strategic intelligence

## Outcome
Help an approved business analyst discover a source-backed security opportunity, assess it, assign an owner, and retain the evidence for a decision. Competitor, investment, policy, technology and global views share the same searchable intelligence store.

## Users and access
Administrator: manage sources, companies and collection. Analyst: manage records, documents, saved items, pipeline and reports. Viewer: read permitted records. Membership is provisioned by an administrator, never public signup. Confidential documents are restricted to owner and administrators. Future Trust Gateway identity integration uses the authorization boundary without changing data policies.

## Functional scope
- IR workspace: upload existing PPTX/PDF decks from the list, preserve originals, classify by recipient company and purpose, and edit company metadata. Public IR editing is explicitly owner-authorized; other management remains protected. Paid generation keeps per-request consent and shared daily limits.
- Application pipeline: active workflow excludes stage=closed; completed applications have their own tab, retained notes and outcomes. Expired recruitment alone does not close an application awaiting results.
- All 14 navigation entries route to working views. Global search, category/country/source filters, sorting, pagination and detail evidence.
- Empty installation has no artificial intelligence records. Official source registry and the requested 22-company watchlist are reference configuration, not collected evidence.
- Collection on demand and authenticated scheduled jobs; normalize, canonicalize, hash, deduplicate, retain changed versions and collection logs. Failed jobs retain previous records.
- Opportunity records retain original URL, agency, publication/deadline (nullable), eligibility and budget when supplied. Pipeline supports owner, participation route, stage and notes. Keyword matching is explicitly a transparent heuristic, never AI or an eligibility decision.
- Company management, official-page snapshots, text diffs and company timelines. Investment classifications only when supporting text exists; no inferred round or investor.
- Document upload, safe text extraction, classification, versions, download and keyword search. Complex binary parsers run in isolated worker. Translation, semantic embeddings and LLM analyses stay disabled until configured and reviewed.
- Watchlist, persisted report snapshots, in-app unread notifications, deadline notifications and CSV export. Email delivery requires separate integration.
- Data Sources displays connector readiness, authentication requirements, rate policy, last attempt/success and errors. Unknown licensing/rates remain unverified and disabled.

## Acceptance
TypeScript, ESLint, unit security/pipeline tests, browser E2E and production build. Persistence across API calls and restart; duplicate collection does not duplicate records; unauthorized production access fails closed; real connector run with logs. Supabase hosted Auth/RLS/Storage and Vercel deployment must be marked unverified without credentials.

## Tradeoffs
Selected: Next.js + Supabase production with local SQLite development adapter and Python worker. This provides an executable installation while keys are unavailable. A browser-only prototype would not verify persistence or collection. An all-in-one crawler in Vercel would not suit long running document processing. The local adapter is never permitted on Vercel.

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
