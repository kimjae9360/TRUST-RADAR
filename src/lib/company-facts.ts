export type CompanyFact = {
  label: string;
  value: string;
  source: string;
  note?: string;
  date?: string;
};
export const companyFacts: Record<string, CompanyFact[]> = {
  소프트캠프:[
    {label:'설립',value:'1999-07-15 · 영업회사 설립',source:'https://kind.krx.co.kr/external/2019/10/30/000275/20191030000872/10081.htm',note:'SPAC 합병 전 영업회사 기준. 상장 법인의 설립일과 구분합니다.'},
    {label:'주요 사업',value:'문서보안 오케스트레이션 · 제로트러스트 · 공급망 보안',source:'https://www.softcamp.co.kr/company/'},
    {label:'접근보안 제품',value:'2025 · SHIELD Gate CSAP 취득 및 Teams App 공개',date:'2025',source:'https://www.softcamp.co.kr/company/',note:'제조사 연혁 기준. 제로트러스트 사업 최초 개시일을 뜻하지 않습니다.'},
    {label:'신제품',value:'2026 · RBI 기반 보안 접속 플랫폼 SHIELD Web 출시',date:'2026',source:'https://www.softcamp.co.kr/company/'}
  ],
  모니터랩:[
    {label:'설립',value:'2005-02-22',source:'https://kind.krx.co.kr/external/2026/05/13/000521/20260513001175/11013.htm'},
    {label:'주요 사업',value:'웹 애플리케이션 보안 · 웹방화벽 · SSE',source:'https://kind.krx.co.kr/external/dst/irReference/17764/%28%2725.3Q%29%EB%AA%A8%EB%8B%88%ED%84%B0%EB%9E%A9_IR.PDF',note:'2025년 3분기 IR 자료 기준'},
    {label:'제로트러스트 실증',value:'2025년 3분기 IR에서 실증사업 주관사 선정 공개',date:'2025',source:'https://kind.krx.co.kr/external/dst/irReference/17764/%28%2725.3Q%29%EB%AA%A8%EB%8B%88%ED%84%B0%EB%9E%A9_IR.PDF#page=13',note:'해당 자료에서 확인한 사실이며 최초 사업 시작 시점은 추가 확인 필요'}
  ],
  피앤피시큐어:[
    {label:'설립',value:'2003-12 · 제조사 소개 기준',source:'https://en.pnpsecure.com/company_info'},
    {label:'본사',value:'서울특별시 강서구 마곡서로 182',source:'https://en.pnpsecure.com/company_info'},
    {label:'제품 이력',value:'2003 · DBSAFER V1.0 출시',date:'2003',source:'https://en.pnpsecure.com/company_info'},
    {label:'주요 제품',value:'DBSAFER · Unified-IAM · FaceLocker · INFOSAFER',source:'https://www.pnpsecure.com/'},
    {label:'제로트러스트 방향',value:'클라우드·AI·제로트러스트로 사업 확대',date:'2025-09-01',source:'https://blog.pnpsecure.com/myuaeyeocompany/',note:'제조사 2025년 소개 기준. 최초 제품 출시일과 구분'}
  ],
  휴네시온:[
    {label:'설립',value:'2003-12-15',source:'https://englishdart.fss.or.kr/dsbc001/selectPopup.ax?selectKey=01251577'},
    {label:'상장',value:'2018-08-02 · 코스닥',source:'https://kind.krx.co.kr/external/2024/03/20/002705/20240320012447/11011.htm'},
    {label:'접근통제 제품',value:'2021 · i-oneNAC 출시',date:'2021',source:'https://kind.krx.co.kr/external/dst/irReference/17003/%ED%9C%B4%EB%84%A4%EC%8B%9C%EC%98%A8_IR%20BOOK_KOSDAQ%20Connect%202025%28%EC%B5%9C%EC%A2%85%29.pdf#page=19'},
    {label:'주요 사업',value:'망연계 · NAC 및 제로트러스트 기반 기술',source:'https://kind.krx.co.kr/external/dst/irReference/17003/%ED%9C%B4%EB%84%A4%EC%8B%9C%EC%98%A8_IR%20BOOK_KOSDAQ%20Connect%202025%28%EC%B5%9C%EC%A2%85%29.pdf#page=19',note:'2025년 공개 IR 기준'}
  ],
  genians: [
    {
      label: "설립",
      value: "2005-01-06 (공시 기준)",
      source:
        "https://kind.krx.co.kr/external/2026/05/15/000001/20260515000004/11013.htm",
      note: "회사 홈페이지에는 2005-01-07로 표기되어 날짜가 다릅니다.",
    },
    {
      label: "본사",
      value: "경기도 안양시 동안구",
      source: "https://www.genians.co.kr/company/summary",
    },
    {
      label: "상장",
      value: "2017-08-02 · KOSDAQ 263860",
      source:
        "https://kind.krx.co.kr/external/2026/05/15/000001/20260515000004/11013.htm",
    },
    {
      label: "ZTNA 공개",
      value: "2022-06 · RSAC Genian ZTNA 공개",
      date: "2022-06",
      source: "https://www.genians.co.kr/company/history",
      note: "확인된 제품 공개 시점이며 제로트러스트 연구·사업의 최초 시작일과 같다고 단정하지 않습니다.",
    },
    {
      label: "제로트러스트 실증",
      value: "2023-06 · 실증 과제 컨소시엄 참여",
      date: "2023-06",
      source: "https://www.genians.co.kr/company/history",
    },
    {
      label: "제로트러스트 시범사업",
      value: "2024-05 · 시범사업 수주",
      date: "2024-05",
      source: "https://www.genians.co.kr/company/history",
    },
    {
      label: "제품군",
      value: "Genian NAC · Genian ZTNA · Insights E · GPI",
      source:
        "https://kind.krx.co.kr/external/2026/05/15/000001/20260515000004/11013.htm",
    },
    {
      label: "매출",
      value: "2026년 1분기 연결 117.40억원",
      source:
        "https://kind.krx.co.kr/external/2026/05/15/000001/20260515000004/11013.htm",
      note: "연간 매출이나 현재 분기 실적이 아닌 해당 공시 기간의 수치입니다.",
    },
  ],
  sga솔루션즈: [
    {
      label: "설립",
      value: "2002-01-11",
      source:
        "https://kind.krx.co.kr/external/dst/irReference/17754/2025_SGA%EC%86%94%EB%A3%A8%EC%85%98%EC%A6%88_IRBook_251121_.pdf.pdf#page=23",
    },
    {
      label: "상장",
      value: "2015-06-16 · 코스닥",
      source:
        "https://kind.krx.co.kr/external/dst/irReference/17754/2025_SGA%EC%86%94%EB%A3%A8%EC%85%98%EC%A6%88_IRBook_251121_.pdf.pdf#page=23",
    },
    {
      label: "제로트러스트 R&D",
      value: "2021 · IITP 제로트러스트 접근제어·이상징후 분석 국책과제",
      date: "2021",
      source: "https://www.sgasol.kr/introduce/companyHistory",
    },
    {
      label: "ZT 제품 출시",
      value: "2023 · SGA ZTA 출시",
      date: "2023",
      source: "https://www.sgasol.kr/introduce/companyHistory",
    },
    {
      label: "제로트러스트 실증",
      value: "2023 · 보안 실증 지원사업 주관사업자 선정",
      date: "2023",
      source: "https://www.sgasol.kr/introduce/companyHistory",
    },
  ],
  안랩: [
    {
      label: "설립",
      value: "1995-03-15",
      source: "https://www.ahnlab.com/ko/30th/history",
    },
    {
      label: "상장",
      value: "2001-09-11 · 코스닥",
      source:
        "https://image.ahnlab.com/company/ir/ecbff7c94818496ba9c61ef4fb7b92f2.pdf#page=4",
    },
  ],
  엠엘소프트: [
    {
      label: "설립",
      value: "1995-06-01",
      source: "https://saas.or.kr/corporate/cs_view.php?idx=639&page=19&sca=C",
      note: "SaaS 전환지원센터 기업정보 기준",
    },
    {
      label: "주요 제품",
      value: "Tgate SDP",
      source: "https://www.mlsoft.com/pdf/sdp-whitepaper.pdf",
    },
  ],
  pribit: [
    {
      label: "설립",
      value: "2018-03-14",
      source:
        "https://old.cloudhelp.kr/company/company-intro/?mod=document&pageid=9&uid=4972",
      note: "클라우드 지원포털 기업정보 기준",
    },
    {
      label: "주요 제품",
      value: "PRIBIT Connect · PacketGo",
      source:
        "https://old.cloudhelp.kr/company/company-intro/?mod=document&pageid=9&uid=4972",
    },
  ],
  zscaler: [
    {
      label: "설립",
      value: "2007년",
      source: "https://www.zscaler.com/learn/company-faq",
    },
    {
      label: "ZPA 공개",
      value: "2016-04-26 · Zscaler Private Access 발표",
      date: "2016-04-26",
      source:
        "https://www.zscaler.com/press/zscaler-private-access-remote-access-without-security-risks-vpns",
    },
    {
      label: "플랫폼",
      value: "Zero Trust Exchange",
      source:
        "https://www.zscaler.com/products-and-solutions/zero-trust-exchange-zte",
    },
  ],
  cloudflare: [
    {
      label: "설립",
      value: "2009-07 · 델라웨어 법인 설립",
      source:
        "https://www.sec.gov/Archives/edgar/data/1477333/000147733324000013/cloud-20231231.htm",
    },
    {
      label: "Access 공개",
      value: "2018-01-17 · Cloudflare Access 발표",
      date: "2018-01-17",
      source: "https://blog.cloudflare.com/introducing-cloudflare-access/",
    },
    {
      label: "플랫폼",
      value: "Cloudflare One · SASE",
      source: "https://www.cloudflare.com/sase/",
    },
  ],
  netskope: [
    {
      label: "설립",
      value: "2012년",
      source:
        "https://investors.netskope.com/static-files/54a65179-cc5a-430a-a084-38ce61f283ac#page=21",
    },
    {
      label: "ZTNA 제품 이력",
      value: "2019 · Private Access (ZTNA)",
      date: "2019",
      source:
        "https://investors.netskope.com/static-files/764b699f-2119-478e-becd-eefde687ffc4#page=4",
    },
    {
      label: "플랫폼",
      value: "Netskope One Private Access · Universal ZTNA",
      source: "https://www.netskope.com/products/private-access",
    },
  ],
  okta: [
    {
      label: "설립",
      value: "2009년 · 2010년 Okta 법인 재설립",
      source:
        "https://www.sec.gov/Archives/edgar/data/1660134/000166013419000006/okta-1312019_10k.htm",
    },
    {
      label: "주요 영역",
      value: "Workforce Identity · Auth0",
      source: "https://www.okta.com/company/?pm=true",
    },
  ],
  fortinet: [
    {
      label: "설립",
      value: "2000-10",
      source:
        "https://www.fortinet.com/content/dam/fortinet/assets/reports/fortinet-2024-sustainability-report.pdf#page=3",
    },
    {
      label: "창업자",
      value: "Ken Xie",
      source: "https://investor.fortinet.com/management/ken-xie",
    },
  ],
};
export const comparisonFeatures = [
  ["identity", "신원·IdP 연동", "Identity integration"],
  ["device", "단말 신뢰·보안 상태", "Device posture"],
  ["access", "애플리케이션별 접근제어", "Application access"],
  ["deployment", "구축·제공 방식", "Deployment"],
  ["passwordless", "패스워드리스", "Passwordless"],
  ["audit", "감사·로그", "Audit logs"],
  ["agent", "AI 에이전트 보안", "AI agent security"],
  ["certification", "인증·보안적합성", "Certifications"],
] as const;
export type FeatureEvidence = {
  companyId: string;
  feature: string;
  product: string;
  value: string;
  source: string;
  status: "confirmed" | "planned" | "unknown";
  checkedAt: string;
};
const feature = (
  companyId: string,
  product: string,
  key: string,
  value: string,
  source: string,
): FeatureEvidence => ({
  companyId,
  product,
  feature: key,
  value,
  source,
  status: "confirmed",
  checkedAt: "2026-12-01",
});
const g = "https://www.genians.co.kr/products/genian-ztna/";
const n = "https://www.netskope.com/products/private-access";
const c = "https://blog.cloudflare.com/introducing-cloudflare-access/";
export const publicFeatureEvidence: FeatureEvidence[] = [
  feature(
    "genians",
    "Genian ZTNA",
    "deployment",
    "온프레미스·클라우드 구독형",
    g,
  ),
  feature(
    "genians",
    "Genian ZTNA",
    "certification",
    "제조사 페이지에 CC·GS 및 디지털서비스몰 등록 표기",
    g,
  ),
  feature(
    "netskope",
    "Netskope One Private Access",
    "access",
    "ZTNA·애플리케이션 세분화 및 최소 권한 정책",
    n,
  ),
  feature(
    "netskope",
    "Netskope One Private Access",
    "device",
    "기기 상태·위치·행위·위협 문맥 기반 평가",
    n,
  ),
  feature(
    "netskope",
    "Netskope One Private Access",
    "deployment",
    "에이전트·브라우저·Local Broker 제공",
    n,
  ),
  feature(
    "cloudflare",
    "Cloudflare Access",
    "identity",
    "Google·Azure AD·Okta IdP 연동 (2018 발표)",
    c,
  ),
  feature(
    "cloudflare",
    "Cloudflare Access",
    "access",
    "그룹·사용자별 애플리케이션 접근 정책 (2018 발표)",
    c,
  ),
  feature(
    "cloudflare",
    "Cloudflare Access",
    "audit",
    "감사·변경 로그 중앙화 (2018 발표)",
    c,
  ),
];
