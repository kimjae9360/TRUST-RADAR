# 정보 구조 재설계

## 해결할 문제

기업 화면이 이름과 링크 수만 제공하고, 기사가 기업에 연결되지 않는다. 공개 자료는 파일명·영상·IR 자료가 섞이며 기관 문서와 기업 문서가 같은 목록을 차지한다. 사업 기회는 미국 공고와 IBK 한 페이지에 치우쳐 국내 금융·보안 사업을 찾기 어렵다.

## 사용자 흐름

- 홈: 검토할 사업, 관심 기업의 변화, 최근 뉴스와 문서를 우선한다. 소스 운영 지표는 소스 화면으로 옮긴다.
- 사업 기회: 국내 우선. 핀테크·보안/R&D·입주/육성·투자·조달 분류, 마감/자격 확인 상태, 지원 목적과 원문 근거를 표시한다. 공식 모집처 디렉터리를 함께 제공하고 자동 연결 여부를 구분한다.
- 기업 정보: 회사 목록과 회사 상세를 한 화면에 둔다. 회사 개요, 제품/기술, 문서, 동향을 회사별로 연결한다. 공식 자료실 링크와 수집 문서를 구분한다. URL에 선택 기업을 보존한다.
- 자료실: 회사 문서와 정책/기술 자료, 내부 등록 자료를 분리한다. 문서 유형·발행 주체·연도·원문 자료실을 표시한다. PDF와 영상/웹 링크를 섞어 문서 수로 세지 않는다.
- 뉴스: 관련 기업으로 바로 이동한다. 기사 제목과 짧은 발췌만 저장한다.
- 정책·기관: 정책/기술/기관 보조 탐색.
- 업무 관리: 관심 정보·지원 현황·보고서와 운영 설정.

## 시각 설계

흰색 #FFFFFF, 바탕 #F7F8FA, 구분선 #E6E8EC, 본문 #20242A, 보조 #727A87, 선택 #315BDE. Inter/Pretendard 유지. 기업 화면은 236px 선택 목록 + 유동 상세. 자료는 2~3열 카드, 출처·날짜·유형은 고정 위치. 페이지 설명용 문구와 중복 탭은 줄인다. 모바일에서는 기업 선택을 목록/상세 전환으로 바꾸고 가로 넘침을 금지한다.

## 데이터와 검증

기업 별칭·공식 호스트로 기사를 연결하되 짧은 모호한 문자열의 부분 일치는 금지한다. 문서 제목/분류/연도는 링크·자료실 근거에서 추출하고 추정임을 표시한다. 지원자격은 회사 설립일·소재지·인증 정보가 확인되기 전 확정하지 않는다. 이미 마감된 사업을 현재 모집으로 표시하지 않는다. 무료 공개 소스만 사용하며 전 기관 완전 수집을 주장하지 않는다.

실제 공식 페이지 점검, 중복/기업 연결/문서 정규화/마감 판정 단위 테스트, 주요 화면 E2E, 빌드, 실제 화면 캡처로 검증한다. 외부 배포는 현재 개선 작업 뒤로 둔다.

## 2026-12-01 current scope (supersedes older navigation/data scope)

Six primary menus: dashboard, opportunities, companies, Korean security news, library, reports. Management is a utility hub. Forest/neutral colors and rounded readable panels replace the earlier blue accent. Dashboard metrics count relevant actual businesses and competitors; the deadline calendar lists all named programs for the selected day.

Domestic zero-trust/fintech programs and explicitly relevant accelerators only; generic unrelated grants and foreign programs are excluded. Domestic security news only; international official company documents remain. Future recruitment without an announcement is a separate watch target, never an active application count.

Daily 09:00 KST evidence draft from the worker; reviewed daily research uses the Codex automation and versioned report publishing. Local archive import stores original attribution, issuer, observation date and protected saved copies. 93 files imported; 81 extracted, 12 require manual/OCR review. Company facts and comparison entries retain their individual sources and document pages. Hosted membership/Auth/RLS integration, full nationwide connector coverage, OCR/HWP and semantic search remain unverified or unimplemented; do not mark all phases complete.
