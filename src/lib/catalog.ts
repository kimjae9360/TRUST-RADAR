import type { Company, Source } from "./domain";
import { companyNewsSource } from "./company-news";
const source = (
  id: string,
  name: string,
  country: string,
  url: string,
  auth: string,
  scope: string,
  connector: Source["connector"] = "none",
  termsUrl = url,
): Source => ({
  id,
  name,
  country,
  url,
  auth,
  scope,
  connector,
  kind:
    connector === "grants" ? "api" : connector === "none" ? "website" : "rss",
  intervalMinutes: connector === "none" ? 1440 : 5,
  termsUrl,
  policy:
    connector === "grants"
      ? "공식 공개 검색 API. 기본 5분 주기, 최대 25건. 오류 시 지수 백오프, 고정 호출 한도는 공개 문서에서 미확인."
      : "자동 수집 전 이용약관·robots·호출 제한 확인 필요. 미확인 소스는 비활성.",
  enabled: connector !== "none",
  lastAttempt: null,
  lastSuccess: null,
  error: null,
});
export const sources: Source[] = [
  ...[
    [
      "zscaler-ir",
      "Zscaler IR 자료실",
      "https://ir.zscaler.com/news-events/events-presentations",
      "zscaler",
    ],
    [
      "cloudflare-ir",
      "Cloudflare IR 자료실",
      "https://www.cloudflare.net/events-and-presentations/default.aspx",
      "cloudflare",
    ],
    [
      "okta-ir",
      "Okta IR 자료실",
      "https://investor.okta.com/news-and-events/events-and-presentations/default.aspx",
      "okta",
    ],
    [
      "fortinet-ir",
      "Fortinet IR 자료실",
      "https://investor.fortinet.com/events-and-presentations",
      "fortinet",
    ],
  ].map(([id, name, url, companyId]) => ({
    ...source(
      id,
      name,
      "GLOBAL",
      url,
      "불필요 · 공개 IR 자료실",
      "Investor presentation·기업 IR 및 실적 자료 링크",
      "company-page",
    ),
    kind: "website" as const,
    intervalMinutes: 60,
    companyId,
    policy:
      "기업 공식 IR 자료실의 공개 제목·문서 링크와 페이지 변경을 관찰합니다. 접근 제한을 우회하지 않으며 PDF 재배포 권한은 별도입니다.",
  })),
  {
    ...source(
      "incident-global",
      "보안사고 뉴스 · 해외",
      "GLOBAL",
      "https://news.google.com",
      "불필요 · 공개 검색 RSS",
      "계정 탈취·내부 확산·원격 접근 관련 보안사고 후보",
      "news-rss",
      "https://policies.google.com/terms",
    ),
    intervalMinutes: 15,
    policy:
      "기사 제목·매체·발행일·링크만 수집. 사고 원인과 제로트러스트 통제의 관련성은 검토 가설이며 예방을 보장하는 판단이 아닙니다.",
  },
  {
    ...source(
      "incident-korea",
      "보안사고 뉴스 · 국내",
      "KR",
      "https://news.google.com",
      "불필요 · 공개 검색 RSS",
      "국내 해킹·정보유출·인증 및 접근통제 사고 뉴스",
      "news-rss",
      "https://policies.google.com/terms",
    ),
    intervalMinutes: 15,
    policy:
      "국내 보안사고 보도 후보. 공식 조사 결과와 원문 확인이 필요하며 제로트러스트 도입만으로 예방 가능했다고 단정하지 않습니다.",
  },
  {
    ...source(
      "news-global",
      "제로트러스트 뉴스 · 해외",
      "GLOBAL",
      "https://news.google.com",
      "불필요 · 공개 검색 RSS",
      "Zero Trust·ZTNA·AI Agent Security 뉴스 제목·링크",
      "news-rss",
      "https://policies.google.com/terms",
    ),
    intervalMinutes: 15,
    policy:
      "뉴스 집계 RSS로 기사 제목·매체·발행일·링크만 보관합니다. 기사 전문은 복제하지 않습니다. 15분 주기이며 원문 매체의 발행 주기에 따릅니다.",
  },
  {
    ...source(
      "news-korea",
      "제로트러스트 뉴스 · 국내",
      "KR",
      "https://news.google.com",
      "불필요 · 공개 검색 RSS",
      "제로트러스트·ZTNA·N2SF 국내 뉴스",
      "news-rss",
      "https://policies.google.com/terms",
    ),
    intervalMinutes: 15,
    policy:
      "국내 관련 뉴스 검색 RSS. 공식 기관·기업의 발표로 사실 확인이 필요한 보도자료·기사를 포함합니다. 기사 전문은 복제하지 않습니다.",
  },
  {
    ...source(
      "startup-global",
      "신생 기업 발굴 · 해외 뉴스",
      "GLOBAL",
      "https://news.google.com",
      "불필요 · 공개 검색 RSS",
      "제로트러스트·ZTNA 관련 창업·출시·투자 소식 후보",
      "discovery-rss",
      "https://policies.google.com/terms",
    ),
    intervalMinutes: 15,
    policy:
      "공개 검색 RSS의 기사 제목·출처·링크만 후보로 보관합니다. 미검증 뉴스이며 공식 기업 공지로 교차 확인해야 합니다. 검색 RSS 형식·제공 범위는 변경될 수 있습니다.",
  },
  {
    ...source(
      "startup-korea",
      "신생 기업 발굴 · 국내 뉴스",
      "KR",
      "https://news.google.com",
      "불필요 · 공개 검색 RSS",
      "국내 제로트러스트 신생기업·투자·신제품 후보",
      "discovery-rss",
      "https://policies.google.com/terms",
    ),
    intervalMinutes: 15,
    policy:
      "공개 검색 RSS 기반 발굴 후보. 공식 회사 자료로 확인하기 전 신생 업체·투자 사실을 확정하지 않습니다. 기사 전문은 복제하지 않습니다.",
  },
  {
    ...source(
      "genians-ir",
      "Genians IR 자료실",
      "KR",
      "https://www.genians.co.kr/investment/ir",
      "불필요 · 공개 IR 자료실",
      "공개 IR·기업 분석 문서의 제목·링크·게시 현황",
      "company-page",
    ),
    kind: "website",
    intervalMinutes: 60,
    companyId: "genians",
    policy:
      "공개 IR 목록과 robots 정책 확인. 60분 간격으로 목록 변경 및 원문 링크만 관찰합니다. PDF 재배포·보고서 내용의 재사용 권한은 별도입니다.",
  },
  {
    ...source(
      "netskope-product",
      "Netskope Private Access",
      "GLOBAL",
      "https://www.netskope.com/products/private-access",
      "불필요 · 공개 제품 페이지",
      "ZTNA 제품 자료·공개 Datasheet 링크",
      "company-page",
      "https://www.netskope.com/terms-of-use",
    ),
    kind: "website",
    intervalMinutes: 60,
    companyId: "netskope",
  },
  {
    ...source(
      "cloudflare-blog",
      "Cloudflare Blog",
      "GLOBAL",
      "https://blog.cloudflare.com",
      "불필요 · 공식 RSS",
      "제품·기술·고객·기업 동향",
      "company-rss",
      "https://www.cloudflare.com/website-terms/",
    ),
    feedUrl: "https://blog.cloudflare.com/rss/",
    companyId: "cloudflare",
  },
  {
    ...source(
      "netskope-blog",
      "Netskope Blog",
      "GLOBAL",
      "https://www.netskope.com",
      "불필요 · 공식 RSS",
      "제품·SASE·SSE·제로트러스트 동향",
      "company-rss",
      "https://www.netskope.com/terms-of-use",
    ),
    feedUrl: "https://www.netskope.com/blog/feed",
    companyId: "netskope",
  },
  {
    ...source(
      "ibk",
      "IBK창공 모집",
      "KR",
      "https://ibkchanggong.com/scr/appl/applRecrtVw001.do",
      "불필요 · 공개 모집 페이지",
      "기업 육성·입주·접수 현황 확인",
      "ibk",
    ),
    kind: "website",
    intervalMinutes: 60,
    policy:
      "공개 모집 페이지 및 robots Allow 확인. 1시간 간격으로 상태 확인; 현재 모집 여부는 원문 기준. 공개 자료의 재배포 권한은 별도 확인.",
  },
  source(
    "grants",
    "Grants.gov",
    "US",
    "https://www.grants.gov",
    "불필요 · 공개 API",
    "사이버보안 지원사업 검색, 공고 ID·기관·마감일",
    "grants",
    "https://www.grants.gov/api/terms-conditions",
  ),
  source(
    "nist",
    "NIST CSRC",
    "US",
    "https://csrc.nist.gov",
    "불필요 · RSS",
    "보안 표준 및 CSRC 신규 발행",
    "nist",
    "https://www.nist.gov/disclaimer",
  ),
  source(
    "cisa",
    "CISA",
    "US",
    "https://www.cisa.gov",
    "불필요 · RSS",
    "공식 보안 권고 및 정책",
    "cisa",
    "https://www.cisa.gov/about/website-policies",
  ),
  ...[
    [
      "g2b",
      "나라장터",
      "KR",
      "https://www.g2b.go.kr",
      "공공데이터포털 서비스키",
      "발주계획·사전규격·입찰·낙찰",
    ],
    [
      "data",
      "공공데이터포털",
      "KR",
      "https://www.data.go.kr",
      "서비스별 이용 신청 및 키",
      "조달 및 공공 데이터 API",
    ],
    [
      "kisa",
      "KISA",
      "KR",
      "https://www.kisa.or.kr",
      "범위별 확인 필요",
      "보안사업·입찰·기술 자료",
    ],
    [
      "msit",
      "과학기술정보통신부",
      "KR",
      "https://www.msit.go.kr",
      "확인 필요",
      "사업공고 및 정책",
    ],
    ["iitp", "IITP", "KR", "https://www.iitp.kr", "확인 필요", "정보통신 R&D"],
    [
      "nipa",
      "NIPA",
      "KR",
      "https://www.nipa.kr",
      "확인 필요",
      "사업 및 실증 공고",
    ],
    [
      "iris",
      "IRIS",
      "KR",
      "https://www.iris.go.kr",
      "확인 필요",
      "국가 R&D 공고",
    ],
    [
      "ntis",
      "NTIS",
      "KR",
      "https://www.ntis.go.kr",
      "API 신청·승인 검토",
      "과제·연구·성과",
    ],
    [
      "bizinfo",
      "기업마당",
      "KR",
      "https://www.bizinfo.go.kr",
      "API 인증키 신청",
      "중소기업 지원사업",
    ],
    [
      "kstartup",
      "K-Startup",
      "KR",
      "https://www.k-startup.go.kr",
      "공공데이터포털 키 검토",
      "창업·투자 프로그램",
    ],
    [
      "kotra",
      "KOTRA",
      "KR",
      "https://www.kotra.or.kr",
      "서비스별 확인",
      "해외시장 및 사업",
    ],
    [
      "dart",
      "DART",
      "KR",
      "https://opendart.fss.or.kr",
      "Open DART 인증키",
      "기업공시·재무",
    ],
    [
      "kind",
      "KRX KIND",
      "KR",
      "https://kind.krx.co.kr",
      "자동수집 허용 범위 확인",
      "상장사 IR·공시",
    ],
    [
      "dapa",
      "방위사업청",
      "KR",
      "https://www.dapa.go.kr",
      "서비스별 확인",
      "방산 사업 및 조달",
    ],
    [
      "sam",
      "SAM.gov",
      "US",
      "https://sam.gov",
      "API 키 필요",
      "미 연방 조달 공고",
    ],
    [
      "darpa",
      "DARPA",
      "US",
      "https://www.darpa.mil",
      "범위 확인 필요",
      "연구·BAA 공고",
    ],
    [
      "sec",
      "SEC EDGAR",
      "US",
      "https://www.sec.gov/edgar",
      "식별 가능한 User-Agent 필요",
      "공시·재무·투자",
    ],
    [
      "eu",
      "EU Funding & Tenders",
      "EU",
      "https://ec.europa.eu/info/funding-tenders/opportunities/portal",
      "API 및 조건 확인",
      "EU 지원사업",
    ],
    [
      "ted",
      "TED",
      "EU",
      "https://ted.europa.eu",
      "Search API 조건 확인",
      "EU 공공 조달",
    ],
    [
      "enisa",
      "ENISA",
      "EU",
      "https://www.enisa.europa.eu",
      "RSS·이용조건 확인",
      "사이버보안 정책·백서",
    ],
    [
      "company-ir",
      "기업 공식 홈페이지 · IR",
      "GLOBAL",
      "https://www.sec.gov",
      "기업별 robots·이용조건 검토",
      "제품·투자·IR 자료실",
    ],
  ].map(([id, name, country, url, auth, scope]) =>
    source(
      id,
      name,
      country,
      url,
      auth,
      scope,
      id === "bizinfo" ? "bizinfo" : "none",
    ),
  ),
];
const company = (name: string, country: string, url: string): Company => ({
  id: name.toLowerCase().replace(/[^a-z0-9가-힣]+/g, "-"),
  name,
  country,
  url,
  watching: true,
  verified: false,
});
export const companies: Company[] = [
  ...[
    ["Genians", "https://www.genians.co.kr"],
    ["PRIBIT", "https://www.pribit.com"],
    ["SGA솔루션즈", "https://www.sgasol.kr"],
    ["안랩", "https://www.ahnlab.com"],
    ["엠엘소프트", "https://www.mlsoft.com"],
    ["소프트캠프", "https://www.softcamp.co.kr"],
    ["모니터랩", "https://www.monitorapp.com"],
    ["피앤피시큐어", "https://www.pnpsecure.com"],
    ["휴네시온", "https://www.hunesion.com"],
  ].map(([n, u]) => company(n, "KR", u)),
  ...[
    ["Zscaler", "https://www.zscaler.com"],
    ["Cloudflare", "https://www.cloudflare.com"],
    ["Netskope", "https://www.netskope.com"],
    ["Okta", "https://www.okta.com"],
    ["Beyond Identity", "https://www.beyondidentity.com"],
    ["Microsoft Entra", "https://www.microsoft.com"],
    ["Palo Alto Networks", "https://www.paloaltonetworks.com"],
    ["Cisco", "https://www.cisco.com"],
    ["Appgate", "https://www.appgate.com"],
    ["Twingate", "https://www.twingate.com"],
    ["Check Point", "https://www.checkpoint.com"],
    ["Akamai", "https://www.akamai.com"],
    ["Fortinet", "https://www.fortinet.com"],
  ].map(([n, u]) => company(n, "GLOBAL", u)),
];
// Domestic opportunities and security news only; international company documents stay enabled.
export const stoppedSources = [
  "grants",
  "news-global",
  "incident-global",
  "startup-global",
  "cloudflare-blog",
  "netskope-blog",
];
sources.push(...companies.map(companyNewsSource));
sources.push(
  ...[
    [
      "expo-secon",
      "SECON · eGISEC 공식 행사",
      "https://www.seconexpo.com/2027/kor/visit/sub01.asp",
    ],
    [
      "expo-isec",
      "ISEC 공식 행사",
      "https://www.isecconference.org/2027/eng/intro01.html",
    ],
    [
      "expo-fintech",
      "코리아 핀테크 위크 공식 공고",
      "https://fintech.or.kr/web/board/boardContentsView.do?board_id=3&contents_id=d55e6774bd6946f1be3f24e871ce47c0",
    ],
  ].map(([id, name, url]) => ({
    ...source(
      id,
      name,
      "KR",
      url,
      "불필요 · 공식 공개 페이지",
      "국내 핀테크·정보보안 행사 날짜·장소",
      "exhibition",
    ),
    kind: "website" as const,
    intervalMinutes: 1440,
    policy:
      "공식 지정 페이지를 매일 확인. 행사일과 모집 마감을 구분하며 날짜·장소를 읽지 못하면 오류로 표시. 부스비·무료 참가를 추정하지 않음. 현재 회차만 연결, 차기 미공고 일정은 별도 추적.",
  })),
);
sources.push({
  ...source(
    "kisa-notices",
    "KISA 공지사항 (설명회·모집)",
    "KR",
    "https://www.kisa.or.kr/rss/401",
    "불필요 · 공식 RSS",
    "보안 사업설명회·세미나·지원사업 모집 공지",
    "kisa-notice",
    "https://www.kisa.or.kr/702",
  ),
  intervalMinutes: 30,
  policy:
    "KISA가 구독용으로 공개한 RSS를 30분 간격으로 확인. 제목·링크·게시일만 제공되므로 행사일·마감은 제목에 적힌 경우에만 기록.",
});
for (const s of sources) if (stoppedSources.includes(s.id)) s.enabled = false;
// Sites first listed for manual checking that now have a collector.
export const connectedBoards = ["msit", "nipa", "kstartup", "iris"];
for (const s of sources.filter((s) => connectedBoards.includes(s.id)))
  Object.assign(s, {
    connector: "opportunity-board",
    enabled: true,
    intervalMinutes: 180,
    auth: "불필요 · 공개 게시판",
    policy:
      "공개 공고 목록의 최근 목록(IRIS는 접수 중·예정)을 3시간 간격으로 확인(2026-12-10 robots.txt 확인). 로그인·차단 우회 없음. 과거 공고 전체 수집은 아님.",
  });
sources.push(
  ...[
    [
      "fintech-programs",
      "한국핀테크지원센터 지원사업",
      "https://fintech.or.kr/web/board/boardContentsList.do?board_id=3&menu_id=6300",
    ],
    [
      "bizinfo-public",
      "기업마당 국내 지원사업",
      "https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do",
    ],
    [
      "bank-programs",
      "금융권 입주·육성 공고 (기업마당)",
      "https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do",
    ],
    [
      "startup-support-programs",
      "국내 입주·배치·협업 공고 (기업마당)",
      "https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do",
    ],
    [
      "exhibition-programs",
      "국내 핀테크·보안 전시 참가 지원 (기업마당)",
      "https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do",
    ],
    [
      "seoul-fintech",
      "서울핀테크랩 지원·입주·IR",
      "https://seoulfintechlab.kr/main/main.html",
    ],
  ].map(([id, name, url]) => ({
    ...source(
      id,
      name,
      "KR",
      url,
      "불필요 · 공개 게시판",
      "핀테크·보안·창업·입주·실증·기술개발·사업화",
      "opportunity-board",
    ),
    kind: "website" as const,
    intervalMinutes: 60,
    policy:
      "공개 제목·신청기간·첨부 링크를 60분 간격으로 확인. 로그인·차단 우회 없음. 상세 수집은 회당 최대 10~12건, 전체 과거 공고 완전 수집은 아님.",
  })),
);
sources.push(
  ...[
    ["smes", "중소벤처24 (SMES)", "https://www.smes.go.kr"],
    ["kosmes", "중소벤처기업진흥공단 (정책자금)", "https://www.kosmes.or.kr"],
    ["mssmiv", "중소기업 스마트서비스 지원사업", "https://www.mssmiv.com"],
    ["semas", "소상공인시장진흥공단 온라인지원", "https://ols.semas.or.kr"],
  ].map(([id, name, url]) => ({
    ...source(id, name, "KR", url, "자동 수집 미연동 · 직접 확인", "정부 지원사업·정책자금 공고"),
    policy:
      "정부 지원사업 탐색 대상이지만 자동 수집은 연결하지 않았습니다. 공고를 직접 확인해 필요한 건만 수동 등록합니다.",
  })),
);
sources.push({
  ...source(
    "kosa",
    "KOSA 수요예보·발주정보·설명회",
    "KR",
    "https://www.sw.or.kr",
    "자동 수집 불가 · 공개 열람만",
    "공공부문 SW·ICT장비·정보보호 수요예보, 발주정보, 설명회 공지",
  ),
  policy:
    "robots.txt가 검색엔진 외 전체 접근을 막고 있어(2026-12-09 확인) 자동 수집하지 않습니다. 협회 사이트의 수요예보·발주정보·공지사항을 직접 열람해 확인된 행사·일정만 수동 등록합니다. 매년 하반기 수요예보 설명회 공지를 점검합니다.",
});
sources.push(
  ...[
    [
      "genians-products",
      "Genians ZTNA 제품 자료",
      "https://www.genians.co.kr/products/genian-ztna/",
    ],
    [
      "genians-company",
      "Genians 회사소개 자료",
      "https://www.genians.co.kr/company/summary",
    ],
  ].map(([id, name, url]) => ({
    ...source(
      id,
      name,
      "KR",
      url,
      "불필요 · 공식 공개 자료",
      "회사소개·제품소개·데이터시트·백서",
      "company-page",
    ),
    companyId: "genians",
    kind: "website" as const,
    intervalMinutes: 360,
    policy: "공식 공개 자료 링크 확인. 원본 재배포 없음.",
  })),
);
sources.push(
  ...companies.map((c) => ({
    ...source(
      "profile-" + c.id,
      c.name + " 기업·제품 자료",
      c.country,
      c.url,
      "불필요 · 공개 홈페이지",
      "기업 소개와 공개 문서 링크",
      "company-profile",
    ),
    companyId: c.id,
    kind: "website" as const,
    intervalMinutes: 1440,
    policy:
      "robots 확인 후 공식 홈페이지와 같은 호스트의 자료 페이지 최대 3개를 하루 1회 확인. 확인 실패·수집 제한은 오류로 남기며 우회하지 않음.",
  })),
);
