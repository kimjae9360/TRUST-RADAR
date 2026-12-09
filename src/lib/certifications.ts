export type CertificationGuide = {
  id: string;
  name: string;
  scope: "registration" | "product" | "service" | "organization";
  /** security = 보안 인증·검증, quality = 품질·성능, procurement = 조달·등록, overseas = 해외 */
  category: "security" | "quality" | "procurement" | "overseas";
  issuer: string;
  summary: string;
  relevance: string;
  intake: string;
  application: string;
  fee: string;
  timing: string;
  validity: string;
  steps: string[];
  documents: {
    id: string;
    name: string;
    detail: string;
    kind: "official" | "preparation";
  }[];
  cautions: string[];
  sources: { title: string; url: string }[];
  checkedAt: string;
  /** One-line facts for the comparison table. */
  brief?: { intake: string; fee: string; timing: string; validity: string };
};
export const certificationCategories = [
  ["security", "보안 인증·검증", "Security"],
  ["quality", "품질·성능", "Quality"],
  ["procurement", "조달·등록", "Procurement"],
  ["overseas", "해외 진출", "Overseas"],
] as const;
export const certificationStages = [
  "research",
  "preparing",
  "consulting",
  "submitted",
  "testing",
  "certified",
  "hold",
] as const;
export type CertificationPlan = {
  id: string;
  stage: (typeof certificationStages)[number];
  owner: string;
  targetDate: string | null;
  notes: string;
  checked: string[];
  updatedAt: string;
};
// Official source evidence is reviewed before adding a guide. This is not a live feed.
export const certificationGuides: CertificationGuide[] = [
  {
    id: "gs",
    name: "GS 소프트웨어 품질인증",
    category: "quality",
    scope: "product",
    issuer: "TTA · KTL 등 지정 시험인증기관",
    summary:
      "소프트웨어 품질 인증. 보안 인증·입찰참가 자격·공공 도입 검증과 각각 구분합니다.",
    relevance:
      "신청 검토 대상. 인증 보유·적격·취득을 확인한 것은 아님. 설치형 제품의 GS 요구·품질증빙 필요를 실제 공고에서 확인합니다.",
    intake: "연중 수시 접수(상시). 다만 기관별로 시험 착수 전 대기가 있음(KTC 약 6주, 2024.11.1 기준). 사전상담 신청 후 견적서를 받고 계약하는 순서.",
    application:
      "TTA 고객서비스포털 시험신청(기업 공인증서 회원가입 안내). KTL은 gs@ktl.re.kr 이메일/방문. TTA 마포 문의 sqsc@tta.or.kr · 02-2132-4040, KTL 02-860-1235.",
    fee: "공식 자료에서 확인되지 않음 · 기관 견적 필요. TTA·KTC·KTR 모두 수수료 단가표를 공표하지 않고, 사전상담 후 견적서로 안내함(TTA는 제품 운영환경·복잡도를 반영해 인건비·경비·간접비로 산정한다고 안내, 검색 발췌). 과기정통부 보도(2024.10.29, 정책브리핑)는 상담 후 견적서를 1주일 이내 발급하도록 했고, 재인증 수수료는 경미한 변경 면제·중대한 변경 50% 감면이라고 밝힘.",
    timing:
      "과기정통부 보도(2024.10.29): 5월 1일 이후 접수 109건 기준 GS인증 기간 평균 3개월에서 2개월로 단축. KTC 안내(기준일 2024.11.1): 신청 후 착수까지 대기 약 6주, 시험 일수는 기능 수·복잡도에 따라 상이. TTA 안내(검색 발췌, 미열람)는 시험 대기 평균 10~15일, 상담 1~2주, 시험평가 평균 1개월, 심의 1~2주, 발급 1주 이내. 2024.3 전자신문은 접수~발급 6개월 이상 적체를 보도(언론). 현재 적체 수준은 공식 자료로 확인되지 않음.",
    validity:
      "별도 유효기간 없음 안내·인증 버전과 변경 관리 필요. 새 버전·암호·접근통제·주요기능 변경은 재인증/간소화 시험 범위를 기관과 확인합니다.",
    steps: [
      "제품·버전·모듈 범위와 시험환경 정의",
      "기관 상담·신청서류·견적·납부",
      "환경 협의·품질 시험·결함 보완·회귀시험",
      "심의·발급·실제 인증 제품과 납품 버전 대조",
    ],
    documents: [
      {
        id: "tta-checklist",
        name: "TTA 사전 체크리스트",
        detail:
          "공식 안내의 GS시험인증_사전_체크리스트_260908.xlsx 및 최신 개정 확인",
        kind: "official",
      },
      {
        id: "manual",
        name: "사용자·설치·운용 매뉴얼",
        detail: "기관 안내 필수. 지원 환경·설치·삭제·오류 처리 포함",
        kind: "official",
      },
      {
        id: "business",
        name: "사업자등록증",
        detail: "TTA/KTL 공통 안내. 법인·제품 권리 등 추가 자료는 기관 확인",
        kind: "official",
      },
      {
        id: "ktl-request",
        name: "KTL 견적의뢰서·제품설명서",
        detail: "KTL 경로에서 해당. 견적의뢰서 최신 서식은 공식 자료실",
        kind: "official",
      },
      {
        id: "sme",
        name: "중소기업 등 할인 증빙",
        detail: "해당 시 제출. 할인 비율·적용 여부는 별도 견적",
        kind: "official",
      },
      {
        id: "build",
        name: "시험용 빌드·기능 목록·환경",
        detail: "시험 대응을 위한 실무 준비 제안. 모든 기관 공통 서류 아님",
        kind: "preparation",
      },
    ],
    cautions: [
      "상시 즉시 착수·고정 완료일을 보장하지 않음. 지원금 회차 모집과 구분",
      "GS만으로 CC·보안기능 확인서 취득이나 모든 공공입찰 참가가 보장되지 않습니다.",
      "같은 제도 페이지에는 구법·과거 할인 정보가 있어 현행 비율로 재사용하지 않음. 신규 버전 자동 인증 아님",
      "사전 보안 인증이 있는 경우 GS 보안성 평가 면제 신청 여부를 따로 확인하며 역방향 대체는 아닙니다.",
    ],
    sources: [
      {
        title: "TTA GS 절차·상담",
        url: "https://cs.tta.or.kr/tta/introduce/introCont.do?menuId=700&tabMode=cont&tnc_cls_no=T000127&tnc_lab=T000003&up_tnc_cls_no=T000020",
      },
      {
        title: "TTA 사전상담·체크리스트",
        url: "https://cs.tta.or.kr/tta/board/boardView.do?board_id=BBS000004&flag=Y&menuId=694&seq=139",
      },
      {
        title: "KTL 신청 서류·견적 서식",
        url: "https://ktlsw.kr/user/bbs/selectArticleDetail.do?bbsId=BBSMSTR_000000000012&menuCl=INFO&nttId=79",
      },
      {
        title: "KTL 변경·재인증·문의",
        url: "https://ktlsw.kr/user/GS_Authentication/GS_Info.do",
      },
      {
        title: "e나라표준인증 GS 제도(일부 과거 정보 주의)",
        url: "https://standard.go.kr/KSCI/crtfcSystem/searchCrtfcSystemView.do?crtfcstId=0000000139&crtfcstReformNo=0000&menuId=537&topMenuId=536&viewPage=system",
      },
      {"title": "정책브리핑 - 소프트웨어 품질인증 기관 인증분야 8개 → 13개로 확대(2024.10.29)", "url": "https://www.korea.kr/news/policyNewsView.do?newsId=148935620"},
      {"title": "KTR - GS인증", "url": "https://ktr.or.kr/test-evaluation/ai-software/contentsid/2000/index.do"},
      {"title": "KTC - GS인증 시험 안내", "url": "https://ktc.re.kr/web_united/task/task.asp?pagen=2540"},
      {"title": "뉴시스 - 과기정통부 인증제도 개선(2024.4.25, 인증기관 5곳 확대)", "url": "https://www.newsis.com/view/NISX20240425_0002712629"},
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "상시 접수(기관별 착수 대기 있음)", "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요", "timing": "과기정통부 평균 2개월(2024) · 대기 별도", "validity": "별도 유효기간 없음 안내 · 변경 관리"},
  },
  {
    id: "security-function",
    name: "보안기능 확인서",
    category: "security",
    scope: "product",
    issuer: "지정 시험·평가기관 / IT보안인증사무국 등",
    summary: "제품 · 공공 설치형 제품의 도입 경로 우선 검토",
    relevance:
      "Trust Gateway의 실제 보안기능·배포형태·제품 유형과 해당 국가용 요구사항을 시험기관에 먼저 확인한다. ZTNA라는 명칭만으로 적용 유형이나 취득 자격을 확정하지 않는다.",
    intake:
      "공식 페이지에 접수 기간 공표 없음(시험기관별 접수). 시험 가능 기관은 TTA 포함 6곳(2026.7 보도)이며 기관별 상시 접수 여부는 문의 필요.",
    application:
      "공식 안내·양식 및 최신 접수 창구를 확인한 후 기관에 신청합니다. 제품 유형·요구사항 확인 필요",
    fee: "공식 자료에서 확인되지 않음 · 기관 견적 필요. KTR·KTC·KOIST의 보안기능 시험 페이지에 수수료 표·산식이 없고 문의(KTR 사이버보안평가팀 031-8039-6985, KOIST 02-586-1230)를 안내함. 참고(언론, 비공식): 보안뉴스 2026.2.24는 영상정보 분야에서 TTA 기존 인증 대비 시험 비용이 2배 이상 늘었다고만 보도하고 금액은 밝히지 않음.",
    timing:
      "공식 기관 페이지에는 시험 기간이 명시되지 않음. 참고(언론, 영상정보 IP카메라·VMS 대상): 보안뉴스 2026.7.1은 TTA 권장 기본시험 근무일 35~40일, 동일성 확인시험 3~5일이라고 보도. 정보보호시스템·네트워크 장비 일반 제품에도 같은 기간이 적용되는지는 공식 자료로 확인되지 않음.",
    validity:
      "KTR 현행 안내는 국가용 또는 일반 보안요구사항 적용 5년, 신청기관 구현명세서 적용 2년. 실제 발급서·적용 절차·연계 인증 만료조건을 확인한다.",
    steps: [
      "제품 형상·구성·적용 요구사항 사전협의",
      "신청서·준수확인·보증서약 및 기술 문서 제출",
      "보안기능·취약점 시험과 보완",
      "발급 및 형상·취약점 사후관리",
    ],
    documents: [
      {
        id: "document-1",
        name: "보안기능 시험 신청서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-2",
        name: "신청기관 준수사항 확인서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-3",
        name: "취약점 개선 보증 서약서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-4",
        name: "제품설명서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-5",
        name: "보안기능 구현명세서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-6",
        name: "보안기능 운용 설명서 등 기관 지정 제출물",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
    ],
    cautions: [
      "2021년 V1.5 안내의 일반 요구사항 1년 정보를 최신 기준으로 재사용하지 않는다.",
      "CC 또는 확인서만으로 모든 기관·모든 용도의 보안적합성 검증이 자동 생략되는 것은 아니다.",
      "승인된 제품 버전·보안기능·운영환경과 실제 납품 형상의 일치를 확인한다.",
    ],
    sources: [
      {
        title: "KTR 보안기능확인서 공식 안내",
        url: "https://ktr.or.kr/test-evaluation/cybersecurity/contentsid/2074/index.do",
      },
      {
        title: "KOIST 보안기능시험 신청 제출물",
        url: "https://koist.ai.kr/services/security-test/apply",
      },
      {"title": "KOIST - 보안기능시험 개요", "url": "https://koist.ai.kr/services/security-test/overview"},
      {"title": "KTC - 보안기능 시험", "url": "https://ktc.re.kr/web_united/task/task.asp?pagen=1858"},
      {"title": "보안뉴스(언론) - 영상보안업계 국정원 보안기능확인서 시험기관 준비 현황(2026.7.1)", "url": "https://www.boannews.com/news/articleView.html?idxno=144406"},
      {"title": "보안뉴스(언론) - 국정원 보안기능 확인서 발급 현황(2026.2.24)", "url": "https://www.boannews.com/news/articleView.html?idxno=142359"},
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "시험기관별 접수(상시 여부 미확인)", "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요", "timing": "TTA 기본시험 35~40 근무일(언론)", "validity": "5년(국가용·일반) / 2년(구현명세서)"},
  },
  {
    id: "cc",
    name: "국내용 CC 평가·인증",
    category: "security",
    scope: "product",
    issuer: "지정 시험·평가기관 / IT보안인증사무국 등",
    summary: "제품 · 발주 규격·도입 제품군이 요구할 때",
    relevance:
      "평가기관과 제품 유형·TOE 경계·보증등급·국가용 요구사항을 정한다. 국내용과 국제용을 구분하고 제로트러스트 제품 전반에 일괄 필수라고 하지 않는다.",
    intake:
      "상시 접수. KOIST는 2026.4.10 기준 신청 즉시 착수 안내. 절차: 평가 문의, 평가 신청, 계약, 제출물 설명회, 평가 진행, 인증서 발급(KOIST). KTR는 평가 신청, 사전 검토, 접수, 평가 수행, 평가 종료 순.",
    application:
      "공식 안내·양식 및 최신 접수 창구를 확인한 후 기관에 신청합니다. 도입군·보증등급 협의 필요",
    fee: "공식 자료에서 확인되지 않음 · 기관 견적 필요. IT보안인증사무국(itscc.kr)은 평가기관 7곳(KISA, 한국시스템보증, 한국아이티평가원, TTA, 한국정보보안기술원, KTL, KTR)만 게시하고 수수료 표·산식은 게시하지 않음(정보보호제품 평가·인증 수행규정 2026.4.7 개정은 본문 미열람). KOIST·KTR·KTC 페이지도 수수료 미게재. 참고(언론, 과기정통부 2024.4 개선안 보도): 5천만원 내외이던 수수료를 신규 신청기업 50% 이상 감면으로 2천만원 수준으로 낮추는 방안, 5월 1일 시행 예정.",
    timing:
      "KOIST 공지(2026.4.10): CC평가 대기기간 0개월로 신청 즉시 착수 가능. 같은 기관의 2021.1.26 공지는 접수증 발급 후 대기 3개월(국내용 EAL2)이었으나 이는 오래된 자료. EAL별 소요 기간을 공표한 공식 자료는 확인되지 않음. 참고(언론, 2024.4): 평균 5개월 이상이던 시험 기간을 2개월로 단축한다는 정부 계획이 보도됨.",
    validity:
      "공식 FAQ·2021년 개선 안내는 국내용 5년과 중간점검·조건부 효력연장 절차를 설명한다. 2026-04-07 개정 수행규정 및 실제 인증서 조건을 계약 전 재확인한다.",
    steps: [
      "공고 요구와 제품·평가 경계 확인",
      "평가 신청 및 사전검토·계약",
      "보안목표명세서·설계·시험·개발환경 증거 평가",
      "취약점·침투시험 및 보완",
      "인증기관 검토·인증",
      "중간점검·변경승인·효력연장 검토",
    ],
    documents: [
      {
        id: "document-1",
        name: "정보보호제품 평가 신청서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-2",
        name: "정보공개동의서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-3",
        name: "개인정보 수집·이용 및 제3자 제공 동의서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-4",
        name: "보안목표명세서(ST)",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-5",
        name: "평가보증등급과 수행규정에 따른 설계·운용·시험 등 평가제출물",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
    ],
    cautions: [
      "CC 마크가 모든 제품 기능·다른 버전·모든 설치 환경의 안전을 보증하지 않는다.",
      "수정된 제품은 인증효력유지/변경승인 여부를 검토한다.",
      "평가 접수와 인증서 발급은 다르며 평가 중을 인증 완료로 표시하지 않는다.",
    ],
    sources: [
      {
        title: "KTR CC 평가 절차·제출물",
        url: "https://ktr.or.kr/mngwserc/test-evaluation/cybersecurity/contentsid/1999/index.do",
      },
      {
        title: "IT보안인증사무국 최신 관련규정",
        url: "https://www.itscc.re.kr/bbs/listB.do",
      },
      {
        title: "IT보안인증사무국 기술 가이드 자료실",
        url: "https://www.itscc.re.kr/bbs/listC.do",
      },
      {
        title: "KOIST CC 형상변경·효력유지 설명",
        url: "https://koist.ai.kr/services/cc",
      },
      {"title": "IT보안인증사무국 - 정보보호제품 평가·인증제도(평가기관 목록)", "url": "https://itscc.kr/svc/svc/openPageB.do"},
      {"title": "KOIST - CC평가 신청 즉시 착수 안내(2026.4.10)", "url": "https://koist.ai.kr/support/notice/3"},
      {"title": "KOIST - CC평가 신청방법", "url": "https://koist.ai.kr/services/cc/apply"},
      {"title": "KTR - CC 평가", "url": "https://ktr.or.kr/test-evaluation/cybersecurity/contentsid/1999/index.do"},
      {"title": "KTC - CC평가", "url": "https://www.ktc.re.kr/web_united/task/task.asp?pagen=1856"},
      {"title": "뉴시스(언론) - 과기정통부 인증제도 개선(2024.4.25)", "url": "https://www.newsis.com/view/NISX20240425_0002712629"},
      {"title": "보안뉴스(언론) - 정보보호 인증제도 6개 시험기간 단축·수수료 인하(2024.4.26)", "url": "https://www.boannews.com/news/articleView.html?idxno=129270"},
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "상시 접수 · KOIST 즉시 착수(2026.4)", "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요", "timing": "KOIST 대기 0개월(2026.4)·EAL별 미공표", "validity": "공식 자료에서 확인되지 않음"},
  },
  {
    id: "csap",
    name: "클라우드서비스 보안인증(CSAP)",
    category: "security",
    scope: "service",
    issuer: "KISA·지정 심사기관",
    summary: "클라우드 서비스 · 공공 대상 SaaS 등 서비스로 제공할 때 검토",
    relevance:
      "설치형 소프트웨어 제품 인증이 아니라 운영하는 클라우드서비스 범위의 평가다. 인증 IaaS 사용만으로 당사 SaaS도 인증됐다고 표시하지 않는다.",
    intake:
      "신청 기간 공표 없음. 신청서·서류를 이메일로 제출(KISA 안내). 신청 시 평가 범위·일정을 지정평가기관과 사전 협의(고시 제9조②). 갱신평가는 유효기간 만료 6개월 전까지 신청(고시 제20조①). 평가기관: 한국정보통신진흥협회, 한국아이티평가원, 한국시스템보증(KISA는 인증기관). 단 CSAP 전용 누리집(isms-p.or.kr)은 2026.11.17부터 보안 점검으로 임시 중단, 재개일 미정.",
    application:
      "공식 안내·양식 및 최신 접수 창구를 확인한 후 기관에 신청합니다. 최신 접수창구·전환 규정 확인 필요",
    fee: "공표 금액표는 없고 산식만 공표됨. 클라우드컴퓨팅서비스 보안인증에 관한 고시 제12조·별표 8(국가법령정보센터 게재본, 시행 2023.1.31): 인증 수수료 = 직접인건비 + 제경비 + 기술료 + 직접경비. 직접인건비는 평가인력 인건비로 소프트웨어 진흥법 제46조 준용, 제경비는 최대 직접인건비×120%, 기술료는 최대 (직접인건비+제경비)×40%, 직접경비(교통·숙박·식대)는 별도 지급 가능. 평가기관이 산정 수수료를 공지하고 중소기업 등은 감면·조정 가능(제12조③). 평가원 보수는 평가기관 업무지침. 구체 금액은 공식 자료에서 확인되지 않음 · 기관 견적 필요.",
    timing:
      "공식 자료에서 확인되지 않음 · 기관 견적 필요. KISA 절차 안내(2026.3.12 갱신): 접수, 사전점검, 보안인증 계약, 본점검(현장평가·취약점 점검), 보완조치, 이행점검, 인증위원회 심의, 인증서 발급. 기간 수치는 게시되지 않음.",
    validity:
      "기존 공식 제도 안내는 5년과 매년 사후평가·만료 전 갱신을 설명한다. 2026년 제도 개편 관련 보도가 있어 실제 신청 전 시행 규정·경과조치를 재확인한다.",
    steps: [
      "서비스 유형·공공 이용 범위·인증 범위 확인",
      "서비스·관리체계와 증적 준비",
      "신청·예비점검·계약",
      "현장평가·취약점 점검",
      "보완·이행점검·위원회",
      "발급·매년 사후평가·갱신",
    ],
    documents: [
      {
        id: "document-1",
        name: "클라우드서비스 보안인증 신청서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-2",
        name: "취약점 점검·모의침투 동의서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-3",
        name: "보안인증 명세서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-4",
        name: "보안운영 명세서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-5",
        name: "범위 내 자산관리대장",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-6",
        name: "사업자등록증",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-7",
        name: "할인·지원 신청 시 중소기업확인서 등 증빙",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
    ],
    cautions: [
      "공공 클라우드 도입을 위한 추가 검증·기관별 요구를 별도 확인한다.",
      "공공·민간, 서비스 유형, 보안등급 및 평가범위를 나눈다.",
      "2027년 전환 관련 언론 보도만으로 CSAP 현재 폐지·접수 종료를 확정하지 않는다.",
    ],
    sources: [
      {
        title: "KISA CSAP 공식 절차·메일 접수",
        url: "https://www.kisa.or.kr/1050603",
      },
      {
        title: "공식 클라우드 자료실·최신 양식 확인",
        url: "https://isms-p.or.kr/ntcn/rcsrm/selectGnrlVrtlRcsrmList.do",
      },
      {
        title: "KISA CSAP 2024 제도 안내서(과거 기준 참고)",
        url: "https://isms-p.kisa.or.kr/board/file/bbs_0000000000000004/86/FILE_000000000001043/202406201003162031033806441.pdf",
      },
      {"title": "국가법령정보센터 - 클라우드컴퓨팅서비스 보안인증에 관한 고시(제12조, 별표 8)", "url": "https://www.law.go.kr/%ED%96%89%EC%A0%95%EA%B7%9C%EC%B9%99/%ED%81%B4%EB%9D%BC%EC%9A%B0%EB%93%9C%EC%BB%B4%ED%93%A8%ED%8C%85%EC%84%9C%EB%B9%84%EC%8A%A4%EB%B3%B4%EC%95%88%EC%9D%B8%EC%A6%9D%EC%97%90%EA%B4%80%ED%95%9C%EA%B3%A0%EC%8B%9C"},
      {"title": "과기정통부 영문 보도 - MSIT and NIS Announce Plan to Streamline Entry Procedures for Public Cloud Market", "url": "https://msit.go.kr/eng/bbs/view.do?bbsSeqNo=42&mId=4&mPid=2&nttSeqNo=1249&sCode=eng&searchOpt=ALL"},
      {"title": "정책브리핑 - 과기정통부·국정원 공공 클라우드 시장 진입 절차 개선 방안 발표(2026.4.20)", "url": "https://www.korea.kr/briefing/pressReleaseView.do?newsId=156756627&call_from=rsslink"},
      {"title": "KISA 공지 - ISMS-P 누리집 서비스 임시 중단(2026.11.17)", "url": "https://www.kisa.or.kr/401/form?postSeq=3799"},
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "신청 기간 공표 없음(이메일 제출)", "fee": "고시 별표8 산식(인건비+제경비+기술료+경비)", "timing": "공식 자료에서 확인되지 않음", "validity": "2027 하반기 단일 검증체계 개편 예정"},
  },
  {
    id: "isms-p",
    name: "ISMS / ISMS-P",
    category: "security",
    scope: "organization",
    issuer: "KISA·지정 심사기관",
    summary:
      "조직의 관리체계·정해진 서비스 범위 · 의무 요건 또는 고객·운영 범위에 맞춰 검토",
    relevance:
      "조직의 정보보호·개인정보보호 관리체계 인증이다. Trust Gateway 제품 자체의 보안기능 인증을 대신하지 않는다. 당사 의무대상 여부는 매출·이용자·업종 등 사실 확인 전 확정하지 않는다.",
    intake:
      "신청 기간 공표 없음. 인증범위·일정을 심사수행기관과 사전 협의해 신청(고시 제18조③). KAIT는 공문 제출(출력물 1부+전자문서 1부), 우편·방문 접수는 18:00 이후 불가, 전자문서는 isms@kait.or.kr. 심사기관은 KAIT, TTA, 개인정보보호협회(OPA), 인증기관은 KISA·금융보안원. ISMS-P 전용 누리집(isms-p.or.kr)은 2026.11.17부터 임시 중단 중.",
    application:
      "공식 안내·양식 및 최신 접수 창구를 확인한 후 기관에 신청합니다. 최신 접수 방식 재확인 필요",
    fee: "공표 금액표는 없고 산식이 공표됨. 정보보호 및 개인정보보호 관리체계 인증 등에 관한 고시 제21조·별표 6(시행 2024.7.24): 인증 수수료 = 직접인건비 + 제경비 + 기술료 + 직접경비. 직접인건비는 투입 인증심사원 인건비, 제경비 최대 직접인건비×120%, 기술료 최대 (직접인건비+제경비)×40%, 직접경비(교통·숙박·식대)는 현장 상황에 따라 별도 지급 가능. 심사원 보수·경비는 한국인터넷진흥원이 정해 공고. 심사수행기관이 수수료를 공지하며 소기업, 심사 일부 생략, 정보보호 공시, 특례 적용 시 감면·조정 가능(제21조③). KAIT는 직접인건비를 소프트웨어 기술자 노임단가 준용으로 안내. 중소기업 간편인증(2024.7.24 시행, 개인정보위 보도): ISMS-P 수수료 1,000~1,800만원에서 600~1,100만원으로 인하. 일반 인증의 실제 금액은 공식 자료에서 확인되지 않음 · 기관 견적 필요.",
    timing:
      "공식 소요 기간은 공식 자료에서 확인되지 않음. 인증 유효기간 3년, 매년 1회 이상 사후심사, 3년 만기 갱신심사(KAIT). 절차는 심사 신청, 예비점검·계약, 심사팀 구성, 현장심사, 보완조치, 심사결과 보고, 인증위원회 심의, 인증서 발급 순(개인정보위·KISA). 심사 일정 확정 후 KISA가 심사원 모집을 요청해 팀을 구성(고시 제24조①).",
    validity:
      "인증 유효기간 3년, 매년 1회 이상 사후심사, 만료 전 갱신심사. 정확한 범위·기간을 함께 표시한다.",
    steps: [
      "의무·자율 및 ISMS/ISMS-P 인증 범위 선택",
      "관리체계 구축·운영증적 준비(심사기관 안내 최소 2개월)",
      "최신 방식으로 신청·예비점검·심사기관 배분·계약",
      "서면·현장 심사와 보완",
      "위원회 심의·발급",
      "매년 사후심사·만료 전 갱신",
    ],
    documents: [
      {
        id: "document-1",
        name: "인증신청 공문·신청서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-2",
        name: "관리체계 명세서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-3",
        name: "ISMS/ISMS-P 운영현황·운영명세서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-4",
        name: "사업자등록증·해당 법인 서류",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-5",
        name: "특례·할인 신청 증빙",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-6",
        name: "범위 내 자산·개인정보 흐름·위험평가·보호대책·점검 증적",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
    ],
    cautions: [
      "인증심사원 자격시험 모집기간과 기업 인증 신청을 혼동하지 않는다.",
      "옛 신청 메일·v2.5 서식을 현재 접수 방식으로 고정하지 않는다.",
      "취득 예정·준비 중은 보유 인증으로 표시하지 않는다.",
      "의무대상 요건(KISA 페이지, 최종수정 2026-05-14): 정보통신망 서비스 제공 사업자(ISP), 직접정보통신시설 사업자(IDC), 정보통신서비스 부문 전년도 매출액 100억원 이상 또는 전년도 일일 평균 이용자 수 100만명 이상인 자, 전년도 매출액 또는 세입 1,500억원 이상인 상급종합병원 및 재학생 1만명 이상 학교.",
      "정부는 2026-04-10 보도자료에서 ISMS-P 의무화(주요 공공시스템 운영기관, 이동통신사업자, 본인확인기관, 매출액과 개인정보 처리 규모를 고려한 대규모 개인정보처리자)와 강화·표준·간편 3단계 차등 인증을 2027년부터 시행하도록 추진한다고 밝혔다. 대상 확정 기준과 수수료 변경은 해당 보도자료 본문에 없어 확인되지 않았다.",
      "같은 보도자료는 심사원 인건비를 현실에 맞게 높여 심사원 처우를 개선한다고 밝혀, 단가가 바뀔 수 있다.",
      "정보보호 공시를 자율공시한 기업은 ISMS·ISMS-P 인증심사 수수료 30% 할인을 공시 후 1년간 받는다(KISA 정보보호 공시 포털 안내). 대상·적용은 심사기관에 확인한다.",
    ],
    sources: [
      {
        title: "KISA 공식 ISMS-P 제도·제출물",
        url: "https://www.kisa.kr/1050602",
      },
      {
        title: "공식 누리집 최신 공지 확인",
        url: "https://isms-p.or.kr/ntcn/ntc/selectGnrlNtcList.do",
      },
      {
        title: "공식 누리집 최신 신청서 자료실",
        url: "https://isms-p.or.kr/ntcn/rcsrm/selectGnrlRcsrmList.do",
      },
      {
        title: "지정 심사기관 KMR 절차·운영실적·유효기간",
        url: "https://www.ikmr.co.kr/page/view.do?menuId=MENU001134&pageId=PAGE000442",
      },
      {"title": "국가법령정보센터 - 정보보호 및 개인정보보호 관리체계 인증 등에 관한 고시(제21조, 별표 6)", "url": "https://www.law.go.kr/%ED%96%89%EC%A0%95%EA%B7%9C%EC%B9%99/%EC%A0%95%EB%B3%B4%EB%B3%B4%ED%98%B8%EB%B0%8F%EA%B0%9C%EC%9D%B8%EC%A0%95%EB%B3%B4%EB%B3%B4%ED%98%B8%EA%B4%80%EB%A6%AC%EC%B2%B4%EA%B3%84%EC%9D%B8%EC%A6%9D%EB%93%B1%EC%97%90%EA%B4%80%ED%95%9C%EA%B3%A0%EC%8B%9C"},
      {"title": "한국정보통신진흥협회(KAIT) - 인증절차 및 신청", "url": "https://isms.kait.or.kr/user/sub03.do"},
      {"title": "KISA - 정보보호 및 개인정보보호 관리체계 인증(ISMS-P)", "url": "https://www.kisa.or.kr/1050602"},
      {"title": "개인정보보호위원회 - ISMS-P 인증제도", "url": "https://pipc.go.kr/np/default/page.do?mCode=D040020000"},
      {"title": "개인정보보호위원회 보도자료 - 간편인증 제도 시행(2024.7.23)", "url": "https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&mCode=C020010000&nttId=10379"},
      {"title": "정책브리핑 - 개인정보보호 인증제 전면 개편(2026.4.10)", "url": "https://www.korea.kr/news/policyNewsView.do?newsId=148962457"},
      {"title": "개인정보보호위원회 - ISMS-P 심사 개선 시행령 개정안 입법예고(2026.9.16)", "url": "https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&mCode=C020010000&nttId=12500"},
      {"title": "KISA 공지 - ISMS-P 누리집 서비스 임시 중단(2026.11.17)", "url": "https://www.kisa.or.kr/401/form?postSeq=3799"},
      {"title": "KAIT ISMS 인증 수수료 안내", "url": "https://isms.kait.or.kr/user/sub03.do"},
      {"title": "KISA 정보보호 및 개인정보보호 관리체계 인증(ISMS-P)", "url": "https://www.kisa.or.kr/1050602"},
      {"title": "KISA ISMS-P 누리집 서비스 임시 중단 및 인증 현황 안내", "url": "https://www.kisa.or.kr/401/form?postSeq=3799"},
      {"title": "KISA 정보보호 공시 종합 포털 제도안내", "url": "https://safe.kisa.or.kr/kr/subPage.do?menuNo=204924"},
      {"title": "개인정보위 인증제도 전면 개편 보도자료(2026-04-10)", "url": "https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&mCode=C020010000&nttId=11976"},
      {"title": "정책브리핑 개인정보보호 인증제 전면 개편", "url": "https://www.korea.kr/news/policyNewsView.do?newsId=148962457"},
      {"title": "정책브리핑 간편인증 제도 시행 보도자료(2024-07-23)", "url": "https://www.korea.kr/briefing/pressReleaseView.do?newsId=156642394&call_from=rsslink"},
      {"title": "국가법령정보센터 정보보호 및 개인정보보호 관리체계 인증 등에 관한 고시", "url": "https://www.law.go.kr/행정규칙/정보보호및개인정보보호관리체계인증등에관한고시"},
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "신청 기간 공표 없음 · 일정 사전 협의", "fee": "별표6 산식 · 간편인증 ISMS-P 600~1,100만원", "timing": "공식 자료에서 확인되지 않음", "validity": "3년 · 매년 사후심사"},
  },
  {
    id: "fast-track",
    name: "정보보호제품 신속확인",
    category: "security",
    scope: "product",
    issuer: "KISA·지정 심사기관",
    summary:
      "기존 인증기준이 없는 신기술·융복합 제품 · 기존 기준 부재 여부를 먼저 판별",
    relevance:
      "단순히 빨리 인증받기 위한 CC 우회 절차가 아니다. 국가용 요구사항·PP 등 기존 제도로 평가 가능한지 먼저 검토받아 대상 통지가 필요하다. 당사 ZTNA 적용 가능 미확인.",
    intake:
      "신속확인기관에 대상검토 요청. 인증 자체의 접수와 연도별 수수료 지원 기간은 다르다.",
    application:
      "공식 안내·양식 및 최신 접수 창구를 확인한 후 기관에 신청합니다. 대상 검토 필요·지원 적격 미확인",
    fee: "제3자 점검·시험 비용은 별도 확인. 지원이 있어도 전액 무료가 아니다.",
    timing:
      "사전 검토·평가 범위·기관 배정·보완에 따라 협의합니다. 당사 확정 착수일·발급일은 미확인입니다.",
    validity:
      "최초 2년. 제품 변경 시 변경승인, 연장 검토가 필요하고 기존 국가용 평가기준이 마련되면 연장 불가·만료 후 종료.",
    steps: [
      "대상여부 검토요청서·제품 기능설명서 제출",
      "기존 요구사항·PP 유무 검토 및 대상 통지",
      "이해관계 없는 제3자 보안점검·소스 약점진단·기능시험",
      "신속확인 신청·기업발표·위원회 심의",
      "적합 시 발급·변경승인·사후관리",
    ],
    documents: [
      {
        id: "document-1",
        name: "대상여부 검토요청서·제품 기능설명서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-2",
        name: "신속확인 신청서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-3",
        name: "취약점 분석·평가 결과서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-4",
        name: "소프트웨어 보안약점 진단 확인서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-5",
        name: "기능시험 확인서 또는 소프트웨어 품질인증서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-6",
        name: "법인사업자등록증",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-7",
        name: "준수사항 서약서·정보 제공 공개 동의서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
    ],
    cautions: [
      "국가용 요구사항이 이미 있는 제품이면 기존 제도 적용을 우선 검토한다.",
      "지원사업 마감과 신속확인 제도 운영 종료를 혼동하지 않는다.",
    ],
    sources: [
      {
        title: "KISA 신속확인 공식 대상·서류·절차",
        url: "https://www.kisa.or.kr/1041502",
      },
      {
        title: "2026 신규제품 수수료 지원·공식 첨부 양식",
        url: "https://www.kisa.or.kr/401/form?lang_type=KO&page=12&postSeq=3614",
      },
      {
        title: "2026 연장 수수료 지원(기간 종료)",
        url: "https://www.kisa.or.kr/401/form?postSeq=3660",
      },
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "신속확인기관 대상검토 요청 후 접수", "fee": "점검 비용 별도 · 지원은 연도별 공고", "timing": "기관 협의 · 확정 일정 미공표", "validity": "최초 2년 · 연장 검토"},
  },
  {
    id: "adoption",
    name: "도입기관 보안적합성 검증",
    category: "security",
    scope: "registration",
    issuer: "도입기관 보안담당·해당 검증기관",
    summary: "기관의 제품 도입·운영 용도 · 공공 입찰·납품 전에 발주기관과 확인",
    relevance:
      "제품 인증 목록과 별도로 도입기관이 해당 제품·형상·용도에 대해 검증 또는 생략 조건을 확인하는 경로다. 기업이 인증서 하나를 받아 모든 정부 입찰을 통과하는 제도가 아니다.",
    intake:
      "도입기관 보안담당자를 통해 적용 지침·검증기관·제품군·생략 가능 여부·운용 전 완료 조건 확인. 공급사 자체 공모 접수가 아니다.",
    application:
      "공식 안내·양식 및 최신 접수 창구를 확인한 후 기관에 신청합니다. 도입기관·제품 범위 협의 필요",
    fee: "도입기관 경로와 별도 제품 시험·인증 비용을 구분한다. 당사 비용·기간은 미확인.",
    timing:
      "사전 검토·평가 범위·기관 배정·보완에 따라 협의합니다. 당사 확정 착수일·발급일은 미확인입니다.",
    validity:
      "제품 인증서 기간과 실제 도입 검증·용도·형상을 함께 확인. 변경 시 재검증 등 조치가 필요할 수 있다.",
    steps: [
      "발주기관·제품군·설치형/클라우드·운용 용도 확인",
      "제품 인증·확인서·검증필 목록과 실제 버전 대조",
      "기관 지침상 생략 또는 검증 신청 경로 확인",
      "기관 요청 기술자료·제품·보완 제출",
      "결과 범위대로 도입·형상/용도 변경 시 재협의",
    ],
    documents: [
      {
        id: "document-1",
        name: "기관별 검증 신청서·도입확인·제안요청 등 지정 제출물",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-2",
        name: "유효한 제품 인증·보안기능 확인 근거",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-3",
        name: "보안기능·구현·운용 문서",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-4",
        name: "버전·형상·운영환경과 변경 내역",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-5",
        name: "필요시 시험 제품·추가자료",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
    ],
    cautions: [
      "행안부 지침의 기관 신청 절차를 모든 기관에 그대로 복사하지 않는다.",
      "확인서·CC·GS·CSAP·ISMS-P가 서로 자동 대체된다고 표시하지 않는다.",
      "당사 제품에 적용되는 ZTNA 국가용 보안요구사항·PP·암호모듈 조건은 시험기관 확인 질문으로 남긴다.",
    ],
    sources: [
      {
        title: "행정안전부 사이버보안지침 제33~38조(2026-09-15 시행)",
        url: "https://www.law.go.kr/LSW/admRulLsInfoP.do?admRulSeq=2100000285136",
      },
      {
        title: "KTR 제품별 보안기능확인서 안내",
        url: "https://ktr.or.kr/test-evaluation/cybersecurity/contentsid/2074/index.do",
      },
      {
        title: "국가사이버안보센터",
        url: "https://www.ncsc.go.kr/",
      },
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "도입기관 보안담당 경유", "fee": "제품 시험·인증 비용과 별도", "timing": "기관별 협의", "validity": "인증 기간 + 형상 변경 시 재검증"},
  },
  {
    id: "g2b",
    name: "나라장터 입찰참가자격 등록",
    category: "procurement",
    scope: "registration",
    issuer: "조달청",
    summary: "기업의 입찰 참가 등록. 제품 인증과 별도의 기본 준비입니다.",
    relevance:
      "공급 방식에 맞는 업종·제조/공급 물품·세부품명을 공고와 대조합니다. 당사 등록 완료 여부는 미확인입니다.",
    intake: "수시 등록 · 실제 공고의 등록 마감 전 승인 여부 확인",
    application:
      "나라장터 현행 이용안내에 따라 신청. 정부24는 인터넷·방문·우편 접수를 안내합니다. 조달등록팀 070-4056-7162.",
    fee: "정부24 안내상 민원수수료 없음. 전자서명 수단·증명 발급·보증 등 부대비용까지 전부 무료라는 뜻은 아닙니다.",
    timing:
      "정부24 표준 처리 총 1일 안내. 신청유형·보완·승인 상황에 따른 기간 보장 아님.",
    validity: "변경된 상호·대표·업종·물품·권한·증명서 정보를 최신화합니다.",
    steps: [
      "제품 공급/개발·유지보수 용역 구분",
      "업체정보·업종·물품별 등록과 증빙 준비",
      "정식 신청·대리인/전자서명·보완",
      "등록 승인·증명·개별 공고의 참가요건 확인",
    ],
    documents: [
      {
        id: "document-1",
        name: "사업자·법인 정보와 공동이용 동의/해당 서류",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-2",
        name: "대표/대리 권한·인감 또는 본인서명 등 해당 서류",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-3",
        name: "등록 업종·물품별 면허·인력·제조/공급 증빙",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-4",
        name: "사업자 인증수단·전자입찰 이용 절차 확인",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
    ],
    cautions: [
      "모든 입찰에 같은 업종코드·물품 등록·서류가 요구되지 않습니다.",
      "등록과 입찰 마감은 별도입니다. 전일 18시 등 해당 공고가 정한 등록 기한을 확인하세요.",
      "구형 지문보안토큰 안내를 현재 모든 전자입찰 절차로 복제하지 않습니다.",
    ],
    sources: [
      {
        title: "정부24 경쟁입찰 참가자격 등록·구비서류",
        url: "https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=12300000001&HighCtgCD=A09001&tp_seq=01",
      },
      {
        title: "입찰참가자격등록규정(2026년 시행 확인)",
        url: "https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2100000274756",
      },
      {
        title: "나라장터 공식",
        url: "https://www.g2b.go.kr/",
      },
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "수시 등록 · 공고 마감 전 승인 확인", "fee": "민원수수료 없음(부대비용 별도)", "timing": "정부24 표준 처리 1일 안내", "validity": "정보 변경 시 최신화"},
  },
  {
    id: "sw-business",
    name: "SW사업자 일반현황 관리확인서",
    category: "procurement",
    scope: "registration",
    issuer: "한국인공지능·소프트웨어산업협회 / SWIT",
    summary:
      "SW사업자의 기업·사업분야·재무 일반현황 증명. 제품 품질 인증이 아닙니다.",
    relevance:
      "공공 SW 공고에서 요구하는 사업분야·최근 결산·입찰참여 제한금액을 확인합니다.",
    intake: "신규·변경 연중 수시 · 최근 결산 및 변경사항 최신화",
    application:
      "협회 안내 → SWIT 회원가입·신청·수수료·검토·발급. 문의 02-2188-6967 / singo@sw.or.kr. SWIT 현행 화면은 별도 재확인.",
    fee: "협회 공개 표: 신규 5만원, 변경/합병 3만원, 일반현황 확인서 재발급 무료. 적용일·VAT·신청별 금액은 결제 전에 재확인합니다.",
    timing: "서류 검토·보완에 따라 달라집니다. 당사 처리기간 미확인.",
    validity:
      "고정 만료일을 임의 계산하지 않습니다. 최근 결산 미갱신 시 공공 SW 입찰참여 제한금액 확인불가 표시에 유의합니다.",
    steps: [
      "일반현황·실적 증명 구분",
      "별지25호 신청 및 기업·재무·변경 증빙",
      "온라인 신청·수수료·서류 검토",
      "별지27호 발급·최근 결산/변경 반영",
    ],
    documents: [
      {
        id: "document-1",
        name: "일반현황 관리신청서(별지25호)",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-2",
        name: "사업자·법인 정보/공동이용 동의 또는 서류",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-3",
        name: "최근 결산 재무·해당 세무 자료",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-4",
        name: "해당 기업 확인·변경/합병 증빙",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
    ],
    cautions: [
      "수행실적 증명서와 수수료·증빙이 별도입니다.",
      "과거 수행실적이 없다는 이유만으로 일반현황 신청 불가라고 단정하지 않습니다.",
    ],
    sources: [
      {
        title: "협회 신청 절차·수수료·문의",
        url: "https://www.sw.or.kr/site/sw/01/10113000000002017070309.jsp",
      },
      {
        title: "SWIT 공식 신청 시스템",
        url: "https://www.swit.or.kr/",
      },
      {
        title: "소프트웨어 진흥법 시행규칙·일반현황 관리",
        url: "https://www.law.go.kr/LSW/lsInfoP.do?ancYnChk=0&chrClsCd=010202&efYd=20250430&lsiSeq=271031&urlMode=lsInfoP",
      },
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "수시 · 결산 후 최신화", "fee": "신규 5만원 · 변경 3만원(협회 공개표)", "timing": "검토·보완에 따라 상이", "validity": "고정 만료일 없음 · 결산 갱신"},
  },
  {
    id: "sme",
    name: "중소기업 확인서",
    category: "procurement",
    scope: "registration",
    issuer: "중소벤처기업부 / SMINFO",
    summary:
      "기업 규모 확인. 소기업·소상공인 등 공고가 요구한 구분과 용도를 대조합니다.",
    relevance:
      "개업연도만으로 중소기업·소기업 자격을 확정하지 않습니다. 당사 보유·기업유형·관계기업 상태는 미확인입니다.",
    intake: "SMINFO 신청 유형별 발급 절차 · 해당 연도 자료와 유효기간 확인",
    application:
      "SMINFO 자료제출 → 회원가입·제출조회 → 신청·검토 → 확인서 발급. 문의 1357, 자료제출 1811-6508.",
    fee: "공식 신청화면에서 유형별 발급·부대비용을 확인합니다. 이번 조사에서 당사 확정 비용은 미확인.",
    timing:
      "온라인·오프라인·관계기업·보완 유형별로 확인합니다. 당사 처리기간 미확인.",
    validity:
      "2026년 안내 시즌 2026-04-01~2027-03-31. 발급일부터 자동 1년으로 계산하지 않고 발급 확인서의 실제 기간을 확인합니다.",
    steps: [
      "기업 형태·관계기업·예외 유형 확인",
      "해당 연도 세무·재무·인력 자료 제출",
      "신청서·자료 수신 확인·보완",
      "유효기간·공공입찰용 구분·전산조회 확인",
    ],
    documents: [
      {
        id: "document-1",
        name: "법인·개인 유형 및 관계기업/합병 정보",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-2",
        name: "법인 일반 안내: 2023~2025 재무·조정후수입금액 자료(예외 확인)",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-3",
        name: "2025 원천징수이행상황 등 유형별 인력/세무 자료",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-4",
        name: "자료제출 조회·면제/오프라인 대상 확인",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
    ],
    cautions: [
      "개인·법인·신고 이력·상시근로자 유형에 따라 제출자료가 다릅니다.",
      "존재하지 않는 과거 신고자료를 생성하지 않고 해당 예외·오프라인 검토를 선택합니다.",
    ],
    sources: [
      {
        title: "SMINFO 공식 제출자료·2026 안내",
        url: "https://sminfo.mss.go.kr/er/er/EER003R2.do",
      },
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "신청 유형별 발급(SMINFO)", "fee": "공식 신청화면에서 확인", "timing": "유형별 상이", "validity": "2026 시즌 ~2027-03-31"},
  },
  {
    id: "direct-production",
    name: "직접생산 확인",
    category: "procurement",
    scope: "registration",
    issuer: "SMPP / 한국중소벤처기업유통원",
    summary:
      "중소기업자간 경쟁제품의 해당 세부품명·공고에 필요한 경우 검토합니다.",
    relevance:
      "모든 보안 SW 입찰에 공통 필수는 아닙니다. 패키지·개발·유지관리 등 납품 방식별 세부품명과 확인기준부터 확인합니다.",
    intake: "연중 상시 · 제품별 확인기준으로 신청",
    application:
      "SMPP 기업·생산장소·제품 등록 → 신청·조사·검토 승인. 문의 1533-0092 내선1.",
    fee: "규모·최초/재신청·제품 수·조사생략에 따라 다릅니다. 소기업 창업 후 최초신청 무료 안내에도 예외가 있어 당사 무료를 확정하지 않습니다.",
    timing:
      "조사 배정·현장 확인·보완·검토에 따릅니다. 제품별 기한과 예상 일정을 문의합니다.",
    validity:
      "승인/발급일부터 2년 안내. 만료 전 재신청의 산정 예외, 장소·공정 등 변경 시 사후관리를 확인합니다.",
    steps: [
      "경쟁제품·세부품명·공고 요건 확인",
      "제품별 시설·인력·공정 기준과 증빙 준비",
      "SMPP 신청·비용 확인·현장조사/검토",
      "확인서 발급·유효기간/생산장소 변경 관리",
    ],
    documents: [
      {
        id: "document-1",
        name: "기업·본사/지점·생산장소 정보",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-2",
        name: "제품별 시설·보유/임차·필수 설비 증빙",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-3",
        name: "제품별 필수 인력·보험 등 증빙",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
      {
        id: "document-4",
        name: "직접 생산 공정·시연·자체 개발 등 해당 기준 자료",
        detail: "기관·신청유형·제품 범위에 따라 실제 제출 양식 확인",
        kind: "official",
      },
    ],
    cautions: [
      "공유오피스의 독립 공간·시설 적합 여부는 해당 제품 기준과 조사기관 확인이 필요합니다.",
      "외부 제품 판매권이나 GS·CC 보유가 직접생산을 자동 충족하지 않습니다.",
    ],
    sources: [
      {
        title: "유통원 직접생산 신청·유효기간",
        url: "https://www.kodma.or.kr/content.do?key=2409240020",
      },
      {
        title: "SMPP 직접생산 기준·수수료·사후관리",
        url: "https://smpp.go.kr/cst/smppInf/SelectMpeI2.do",
      },
      {
        title: "SMPP 기업·생산 정보 등록",
        url: "https://www.smpp.go.kr/cst/smppInf/SelectCstMgrE.do",
      },
    ],
    checkedAt: "2026-12-09",
    brief: {"intake": "연중 상시", "fee": "규모·최초 여부에 따라 상이", "timing": "조사 배정·보완에 따라 상이", "validity": "승인일부터 2년"},
  },
  {
    scope: "registration",
    checkedAt: "2026-12-09",
    brief: {"intake": "공고별 제출 기한", "fee": "공고별 보증·증빙 비용 별도", "timing": "공고 기준시점에 맞춰야 함", "validity": "공고·정정 시 재확인"},
    id: "bid-documents",
    name: "공고별 참가·제출 서류 점검",
    category: "procurement",
    issuer: "해당 발주기관 / 나라장터",
    summary:
      "등록·인증 보유와 실제 공고의 입찰 참가·제안·가격 제출 요건을 대조합니다.",
    relevance:
      "제품 라이선스 공급·개발·유지보수·SaaS에 따라 계약 방식과 요구 증빙이 달라집니다. 아래는 공고를 읽기 위한 준비 제안이며 공통 필수서류 목록이 아닙니다.",
    intake: "실제 공고의 참가등록·제안서·가격·보증 제출 기한을 각각 확인",
    application:
      "공고가 지정한 나라장터·별도 조달 시스템·방문/우편 등 경로. 제안 접수와 가격 제출 경로가 다를 수 있습니다.",
    fee: "공고별 입찰/계약 보증, 증명서·인증 및 납품·유지보수 비용을 별도로 산정합니다. 자동 투찰·납부하지 않습니다.",
    timing:
      "인증 취득일·참가등록 승인·증빙 유효기간이 각 공고의 기준시점에 맞아야 합니다. 같은 날 신청으로 즉시 적격이 된다고 가정하지 않습니다.",
    validity:
      "공고·정정·취소·재공고와 제출시점 기준 서류 유효성을 재확인합니다.",
    steps: [
      "공고 ID·정정·취소 여부와 원문 첨부 확보",
      "업종·물품·기업규모·인증/보안·지역·실적·공동계약 조건 대조",
      "규격서·제안서·양식·가격·보증과 지원/공급 증빙 점검",
      "각 제출경로·기한·접수증·기술/가격 분리 여부 확인",
    ],
    documents: [
      {
        id: "check-1",
        name: "원공고·정정·과업/규격·제안요청서",
        detail: "실제 발주 요구와 제출 서식의 최신판",
        kind: "preparation",
      },
      {
        id: "check-2",
        name: "참가등록·업종·물품·기업확인 증빙",
        detail: "공고가 요구할 때 해당 인증·직접생산·실적 등 유효성 대조",
        kind: "preparation",
      },
      {
        id: "check-3",
        name: "제품·인증 버전·보안 검증 근거",
        detail: "인증서 보안범위와 실제 납품/운영환경 일치 확인",
        kind: "preparation",
      },
      {
        id: "check-4",
        name: "제안·가격·규격 대응 및 공급/기술지원 증빙",
        detail: "라이선스 공급권·납기·동등성·지원 범위는 요구된 경우 확인",
        kind: "preparation",
      },
      {
        id: "check-5",
        name: "법인·세무·보험·보증·서약 등 요구 양식",
        detail: "공고별 제출목록에 해당하는 항목만 준비",
        kind: "preparation",
      },
      {
        id: "check-6",
        name: "제출기한·접수증·담당 승인",
        detail:
          "참가등록/기술/가격 접수를 구분하고 제출 여부는 실제 증거로 기록",
        kind: "preparation",
      },
    ],
    cautions: [
      "GS·CC 보유만으로 참가 업종·직접생산·규격·계약조건을 자동 충족하지 않습니다.",
      "정식 공동계약 허용 여부와 일반적인 파트너 협업은 다릅니다.",
      "인증 취득 계획이나 제안 마케팅 문구를 유효한 납품 증명으로 쓰지 않습니다.",
    ],
    sources: [
      {
        title: "조달청 입찰참가자격 등록 규정",
        url: "https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2100000274756",
      },
      {
        title: "정부24 등록·증빙 안내",
        url: "https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=12300000001&HighCtgCD=A09001&tp_seq=01",
      },
    ],
  },
  {
    scope: "registration",
    checkedAt: "2026-12-09",
    brief: {"intake": "지정 공고·회차 재확인", "fee": "계약 유형별 확인", "timing": "지정→계약→납품 별도 단계", "validity": "계약별 확인"},
    id: "procurement-channels",
    name: "벤처나라·디지털서비스몰 판로",
    category: "procurement",
    issuer: "조달청 / 해당 상품 지정·계약 기관",
    summary: "입찰참가 등록과 별도의 상품 지정·쇼핑몰 계약 경로입니다.",
    relevance:
      "기본 등록·제품 요구 정리 후 판매 형태에 맞는 추가 판로로 검토합니다. 설치형 SW와 클라우드 디지털서비스를 같은 계약 경로로 묶지 않습니다.",
    intake:
      "벤처나라 현행 지정 공고·회차는 재확인 필요. 디지털서비스몰은 해당 계약 유형별 절차 확인",
    application:
      "벤처나라 지정 공고와 해당 추천/신청 경로, 디지털서비스몰의 상용SW MAS·3자단가·카탈로그 등 계약 유형별 공식 안내를 확인합니다.",
    fee: "계약 유형·평가·증빙·납품 조건을 확인합니다. 당사 확정 비용·적격 미확인.",
    timing:
      "상품 지정·심사·계약·몰 등록과 실제 수요기관 납품요구는 별도 단계입니다.",
    validity:
      "지정·계약의 유효기간·갱신·제품/가격/형상 변경 조건을 각 계약에서 확인합니다.",
    steps: [
      "기업·제품 유형과 제품 권리 확인",
      "현행 지정 공고 또는 해당 몰 계약 유형 확인",
      "추천·심사·계약·몰 등록 단계별 서류 확인",
      "수요기관 제안·평가·납품요구 및 사후관리",
    ],
    documents: [
      {
        id: "channel-1",
        name: "기업유형·제품 권리/식별·생산/품질 증빙",
        detail: "실제 지정 공고·계약유형별 서식과 요건 확인",
        kind: "preparation",
      },
      {
        id: "channel-2",
        name: "현행 회차·추천/지정 신청·기술/품질 자료",
        detail: "실제 지정 공고·계약유형별 서식과 요건 확인",
        kind: "preparation",
      },
      {
        id: "channel-3",
        name: "계약유형·가격·납품·유지보수·보안 요구",
        detail: "실제 지정 공고·계약유형별 서식과 요건 확인",
        kind: "preparation",
      },
    ],
    cautions: [
      "GS 취득만으로 몰 등록·계약·수주가 자동 완료되지 않습니다.",
      "12월 벤처나라 현재 접수 회차·당사 적격을 이번 조사에서 확정하지 못했습니다.",
      "디지털서비스몰 전 계약유형의 요건을 완전히 검증한 안내는 아닙니다.",
    ],
    sources: [
      {
        title: "벤처나라 지정관리규정(2026-05-12 시행)",
        url: "https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000278906",
      },
      {
        title: "조달청 디지털서비스몰 계약 흐름",
        url: "https://digitalmall.g2b.go.kr/coGuide/dmall/CoGuideDS002.html",
      },
    ],
  },
  {
    "id": "kcmvp",
    "name": "검증필 암호모듈(KCMVP) 검증",
    "scope": "product",
    "category": "security",
    "issuer": "검증기관: 국가정보원 계열 검증기관(KISA 안내 페이지는 국가사이버안보센터로 표기) / 시험기관: KISA, 국가보안기술연구소(NSR), 한국시스템보증(KOSYAS), 한국정보보안기술원(KOIST), 한국정보통신기술협회(TTA)",
    "summary": "국가·공공기관이 도입하는 암호모듈의 안전성과 구현 적합성을 KS X ISO/IEC 19790·24759 기준으로 시험하고, 검증위원회 심의를 거쳐 검증필 암호모듈 목록에 등재하는 제도다. 시험기관에 신청해 시험계약을 맺고 시험을 받는 구조다.",
    "relevance": "Trust Gateway가 국가·공공기관에 납품되고 제품 안에서 암호 기능(통신 구간 암호화, 인증서·키 처리 등)을 제공한다면 검증필 암호모듈 탑재 여부가 도입 요건으로 확인될 수 있다. KISA(seed.kisa.or.kr) 안내는 VPN, SSO, 문서암호화 등을 검증필 암호모듈 탑재 대상 제품으로 예시하며, Trust Gateway가 대상 제품군에 해당하는지는 수요기관·시험기관 확인이 필요하다. 현재 보유하거나 적격이라는 의미가 아니다.",
    "intake": "공식 자료에서 확인되지 않음 · 기관 견적 필요 (접수 차수·마감 공고는 확인되지 않았고, 시험기관 '시험 문의'로 시작하는 구조로만 안내됨)",
    "application": "시험기관에 신청한다. KISA 안내는 신청 양식과 안내를 암호이용활성화 누리집(seed.kisa.or.kr)의 암호모듈검증 게시판에서 받도록 하고, KISA 문의처로 양자암호기술팀 061-820-3314를 표기한다. KOIST 신청 페이지는 암호시험팀 070-4236-9200 또는 온라인 문의 양식으로 시작하는 9단계 절차(시험 문의-시험 신청-제출물 검토-시험 계약-시험 수행-시험결과 보고-검증위원회 심의-심의결과 통보-검증필 등재)를 안내한다.",
    "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요 (KISA·KOIST 안내 페이지 모두 수수료를 표기하지 않음. 시험계약 단계에서 시험기관과 정하는 것으로 안내됨)",
    "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요 (KISA 절차 페이지와 KOIST 신청·개요 페이지에 소요 기간 표기 없음)",
    "validity": "공식 자료에서 확인되지 않음 · 기관 견적 필요. 참고: KISA 절차 페이지는 유효기간 만료 또는 모듈 구성 변경 시 재검증 절차(재검증 신청-시험-검증기관 심의-인증번호 갱신 또는 유지)를 두고 있으나 기간 숫자는 적지 않았다. 5년이라는 수치는 언론 보도에만 있어 공식 확인이 필요하다. seed.kisa.or.kr 안내는 도입 시점에 검증 효력을 확인하고, 만료되거나 제조사 지원이 불가능하면 도입기관이 자체 책임으로 안전성을 확인하도록 한다.",
    "steps": [
      "신청자가 모듈의 보안 수준을 정하고 제출물을 준비해 시험기관에 신청한다",
      "시험기관이 신청서와 제출물을 검토하고 시험계약을 체결한 뒤 검증기준에 따라 시험한다",
      "시험기관이 시험 결과를 검증기관에 보고하고 검증기관이 기준 부합 여부를 확인한다",
      "검증위원회(정부·학계·업계 전문가)가 심의한다",
      "검증기관이 시험기관에 결과를 통보한다",
      "승인된 모듈이 검증필 암호모듈 목록에 등재되어 공개된다",
      "유효기간 만료 또는 모듈 구성 변경 시 재검증 절차를 밟는다"
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "시험신청서 및 설계 문서",
        "detail": "기본·상세 설계 문서, 형상관리 문서, 시험서, 담당자 연락처, 모듈의 사용 용도(KISA 절차 페이지의 시험 신청 항목)",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "시험 접수 제출물",
        "detail": "공문, 시험 신청서, 암호모듈, 소스코드, 설계 문서, 형상관리 문서, 시험서, 알고리즘 구현 적합성 자동시험 결과, 해당 시 엔트로피 평가 보고서(KISA 절차 페이지). KOIST 페이지는 시험 프로그램도 함께 나열한다",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "시험 환경",
        "detail": "시험평가 시 모듈을 구동할 시험 환경(KISA 절차 페이지의 시험 평가 항목)",
        "kind": "official"
      },
      {
        "id": "document-4",
        "name": "모듈 경계·보안 수준 정의 자료",
        "detail": "Trust Gateway에서 암호 기능이 어느 구성요소에 있는지, 어떤 보안 수준으로 신청할지 정리한 내부 자료(공식 목록에는 없는 준비 항목)",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "검증기관 명칭이 페이지마다 다르다: KISA 안내(kisa.or.kr/1040209)는 국가사이버안보센터, seed.kisa.or.kr 절차 페이지는 국가정보원으로 적는다. 신청 전 최신 지침으로 확인할 것.",
      "KISA 2025-10-13 보도자료는 구현 가이드 개정, 보안 강도 요구 112비트에서 128비트 상향, 양자내성암호 혼합(하이브리드) 검증 도입, AES 검증 대상 알고리즘 확대를 언급한다. 신청 시점 기준을 확인해야 한다.",
      "시험기관은 KISA, NSR 외에 민간 3곳(KOSYAS, KOIST, TTA)이 seed.kisa.or.kr에 표기되어 있다. KTL은 이번 확인 범위의 공식 자료에서 시험기관으로 확인되지 않았다.",
      "수수료·소요 기간·접수 시기는 어떤 공식 페이지에서도 확인되지 않았으므로 복수 시험기관에 견적과 일정을 문의해야 한다.",
      "KOIST 페이지의 15개월·35% 단축 문구는 CC 평가 관련 문구로 보이며 KCMVP 소요 기간으로 쓰면 안 된다."
    ],
    "sources": [
      {
        "title": "KISA 암호모듈 검증 안내",
        "url": "https://www.kisa.or.kr/1040209"
      },
      {
        "title": "암호이용활성화 누리집 - 검증필 암호모듈 개요(KCMVP)",
        "url": "https://seed.kisa.or.kr/kisa/kcmvp/EgovSummary.do"
      },
      {
        "title": "암호이용활성화 누리집 - 시험·검증절차",
        "url": "https://seed.kisa.or.kr/kisa/kcmvp/EgovProcedure.do"
      },
      {
        "title": "KISA 보도 - 2025 암호모듈 검증 전문 교육 심화과정",
        "url": "https://www.kisa.or.kr/402/form?postSeq=2545"
      },
      {
        "title": "KOIST 암호모듈 시험 신청방법",
        "url": "https://koist.ai.kr/services/kcmvp/apply"
      },
      {
        "title": "KOIST 암호모듈 시험 개요",
        "url": "https://koist.ai.kr/services/kcmvp/overview"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "접수 시기 미공표 · 시험기관 문의",
      "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "validity": "공식 숫자 미표기 · 만료 전 재검증"
    }
  },
  {
    "id": "fips-cmvp",
    "name": "FIPS 140-3 암호모듈 검증(NIST CMVP)",
    "scope": "product",
    "category": "overseas",
    "issuer": "NIST와 캐나다 사이버보안센터(CCCS) 공동 운영 CMVP, 시험은 NVLAP 인정 CST 시험소",
    "summary": "미국·캐나다 정부가 공동 운영하는 암호모듈 검증 제도다. CST 시험소가 FIPS 140-3(ISO/IEC 19790 기반) 기준으로 시험하고 CMVP가 보고서를 검토해 인증서 번호를 발급한다.",
    "relevance": "미국·캐나다 연방기관 등 해외 공공 시장에서 암호 기능을 쓰는 제품은 검증된 암호모듈 사용이 요구될 수 있다. 또한 FedRAMP 플레이북은 FIPS 140 검증 암호모듈 미보유를 인증 작업량을 키우는 흔한 장벽으로 든다. Trust Gateway가 해외 공공 시장을 겨냥할 때만 검토 대상이며, 국내 KCMVP와는 별도 제도다. 취득했거나 적격이라는 의미가 아니다.",
    "intake": "시험소와 계약 후 시험소가 Web Cryptik으로 CMVP에 제출한다. 제출 마감 차수는 확인되지 않았고 CMVP는 선착순 대기열로 처리한다고 안내한다(최초 검증 FS와 30% 미만 변경 UPDT를 함께 선착순 처리).",
    "application": "벤더가 NVLAP 인정 CST 시험소와 계약하고 문서와 모듈을 시험소에 전달한다. 시험소가 CMVP에 제출하며 벤더가 NIST에 직접 신청하지 않는다. NIST 시험소 목록은 csrc.nist.gov 시험소 페이지에서 확인한다. 신규 진행 현황은 Modules In Process 목록(2026-12-08 갱신)에서 볼 수 있다.",
    "fee": "NIST 비용회수(CR) 수수료(2026-01-01 시행, CMVP 검토 비용만 해당): FIPS 140-3 최초 검증(FS) 보안수준1 $16,000, 수준2 $17,000, 수준3 $17,500, 수준4 $19,000. 확장 비용회수(ECR) 수수료는 수준1 $3,000, 수준2~4 $4,000. 갱신 시나리오는 UPDT $5,500(ECR $1,500), 알고리즘 추가·운영환경 확장 등 일부 시나리오 $2,500(ECR $1,000), VUP·VAOE $0(ECR $1,000). 엔트로피 검증(ESV 최초) $5,500(ECR $1,500). 시험소 시험 비용은 NIST가 공표하지 않음: 공식 자료에서 확인되지 않음 · 기관 견적 필요.",
    "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요 (일반적 소요 기간이나 대기 시간은 NIST가 공표하지 않는다. 매뉴얼은 대기열 순서와 Review 상태 진입 후 24개월 내 완료 상한을 정할 뿐이다. 특정 모듈 일정은 시험소·벤더에 문의하라고 MIP 페이지가 안내한다.)",
    "validity": "FIPS 140-3 검증은 Active 목록에 5년 유지되고 임시(interim) 검증은 2년이다. 임시 검증은 정식 전환 제출로 5년으로 바꿀 수 있다. 소프트웨어·펌웨어·하드웨어 변경 시 변경 규모에 따라 재검증(UPDT, 알고리즘 추가 등) 시나리오가 있다. FIPS 140-2 인증서는 2026-09-21까지 연방기관이 계속 수용했고 이후 Historical 목록으로 이동해 기존 시스템에만 쓸 수 있다고 NIST가 안내한다.",
    "steps": [
      "NVLAP 인정 CST 시험소를 선정해 계약한다",
      "벤더가 문서를 시험소에 전달하고 모듈을 시험소에 제공하거나 벤더 시설에서 시험 준비를 한다",
      "(선택) 시험소가 IUT(Implementation Under Test) 목록 등재를 CMVP에 알린다. 등재는 18개월 후 제거된다",
      "시험소가 ISO/IEC 24759:2017과 SP 800-140 시리즈, IG에 따라 시험하고 Web Cryptik으로 제출한다",
      "CMVP 초기 검사 후 NIST 비용회수 수수료가 납부되면 Pending Review에서 Review로 진행한다",
      "CMVP 검토와 Coordination(코멘트 해소)을 반복하고 시험소는 90일 안에 응답한다",
      "Finalization 후 CMVP 웹사이트에 검증이 게시되고 인증서 번호가 발급된다"
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "시험소 제출 패키지(Web Cryptik)",
        "detail": "시험소가 시험 요구사항별 응답을 Web Cryptik으로 작성해 CMVP에 제출한다. 필요한 요약표는 Web Cryptik 사용자 가이드에 있다고 매뉴얼이 안내한다",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "벤더 모듈 문서·모듈",
        "detail": "계약 후 벤더가 시험소에 전달하는 문서와 암호모듈(매뉴얼 4.1.1절)",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "알고리즘(CAVP) 및 엔트로피(ESV) 검증 결과",
        "detail": "관련 모듈은 FIPS 140-3 시험과 CAVP/ESV 검증이 선행 완료되어야 한다고 매뉴얼이 언급한다. 필요 여부는 시험소와 확인",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "NIST 비용회수 수수료는 CMVP 검토 비용이다. 시험소 계약 비용은 별도이며 공표되지 않았다.",
      "수수료는 실제 운영 비용에 맞춰 바뀔 수 있다고 NIST가 명시한다. 신청 시점 표를 다시 확인해야 한다.",
      "모듈이 Review 상태 진입 후 24개월 안에 끝내지 못하면 폐기되어 처음부터 다시 해야 할 수 있다.",
      "NIST 페이지는 FIPS 140-2 신규 인증서 중단 시점을 표와 본문에서 다르게 적는다. 이 문서에서는 사용하지 않았다.",
      "CMVP는 검증된 모듈 특정 버전을 검증하므로 도입자는 구매 버전이 검증 버전과 같은지 확인해야 한다(매뉴얼 내용)."
    ],
    "sources": [
      {
        "title": "NIST CSRC - Cryptographic Module Validation Program",
        "url": "https://csrc.nist.gov/projects/cryptographic-module-validation-program"
      },
      {
        "title": "NIST CSRC - NIST Cost Recovery Fees (CMVP)",
        "url": "https://csrc.nist.gov/projects/cryptographic-module-validation-program/nist-cost-recovery-fees"
      },
      {
        "title": "FIPS 140-3 CMVP Management Manual v2.8 (2026-11-20)",
        "url": "https://csrc.nist.gov/CSRC/media/Projects/cryptographic-module-validation-program/documents/fips%20140-3/FIPS-140-3-CMVP%20Management%20Manual.pdf"
      },
      {
        "title": "NIST CSRC - Modules In Process List",
        "url": "https://csrc.nist.gov/projects/cryptographic-module-validation-program/modules-in-process/modules-in-process-list"
      },
      {
        "title": "NIST CSRC - Testing Laboratories (CST)",
        "url": "https://csrc.nist.gov/projects/testing-laboratories"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "CST 시험소 계약 후 시험소가 제출",
      "fee": "NIST CR $16,000~19,000 + 시험소비 별도",
      "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "validity": "5년(임시 2년), 변경 시 재검증"
    }
  },
  {
    "id": "overseas-cc",
    "name": "국제 CC(CCRA) 상호인정",
    "scope": "product",
    "category": "overseas",
    "issuer": "한국: 국가보안기술연구소 IT보안인증사무국(인증기관), 과학기술정보통신부(정책기관). 협정 운영: CCRA 참가국",
    "summary": "CCRA는 참가국이 다른 인증서 발행국(Certificate Authorising Participant)이 발급한 CC 인증서를 서로 인정하기로 한 협정이다. 한국은 2006년 5월 승인된 인증서 발행국이며, 협정문상 인정 범위는 cPP 또는 EAL1~2와 ALC_FLR.2다.",
    "relevance": "Trust Gateway를 해외 정부·공공 시장에 공급할 때 한국에서 받은 CC 인증서가 상대국에서 인정되는 범위를 정하는 제도다. 일반(비 cPP) 인증은 EAL2까지만 상호인정되므로 한국의 EAL2 초과 인증서는 CCRA 인정 범위 밖일 수 있다. 제품군에 맞는 cPP가 있는지 여부는 이번에 확인하지 못했다. 국내 공공 도입에서는 CC 인증 또는 국정원 보안기능 확인서를 선택할 수 있다고 IT보안인증사무국이 안내한다. 취득했거나 적격이라는 의미가 아니다.",
    "intake": "공식 자료에서 확인되지 않음 · 기관 견적 필요 (IT보안인증사무국 소개 페이지에 접수 절차가 없고, 상세는 정보보호제품 평가·인증 수행규정(2026-04-07 개정)에 있다고 안내됨)",
    "application": "국내 평가기관에 CC 평가를 신청하고 IT보안인증사무국이 평가 결과를 승인해 인증서를 발급한다. 평가기관은 KISA, 한국시스템보증, KSEL, TTA, KOIST, KTC, KTR 7곳이다(itscc.kr 안내). 세부 접수 방법은 수행규정과 공지사항, 이메일 문의 양식으로 확인한다.",
    "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요 (IT보안인증사무국 페이지에 수수료 표기 없음)",
    "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요 (참고: KOIST 홈페이지에 '약 15개월'과 '35% 단축' 문구가 있으나 CC 평가 관련 문구로 보이며 조건이 확인되지 않아 근거로 쓰지 않음)",
    "validity": "공식 자료에서 확인되지 않음 · 기관 견적 필요 (IT보안인증사무국 소개 페이지에 유효기간 미표기. 인증서효력정지·효력만료 제품 목록이 별도로 있음)",
    "steps": [
      "평가 대상 제품과 보안목표명세서(ST)·보호프로파일(PP) 적용 방향을 정한다. 국내용(EAL2~4)과 CCRA 인정 범위를 구분해 목표를 정한다",
      "국내 CC 평가기관에 평가를 신청하고 평가를 받는다",
      "IT보안인증사무국이 평가 결과를 승인하고 인증서를 발급한다",
      "EAL2 초과 구성요소를 포함한 인증서는 CCRA 인정 범위 문구가 달라진다(협정문)",
      "해외 제출 시 상대국이 인정 여부를 판단한다. 협정문은 각국 법령에 따라 인정을 거부할 수 있는 경우를 둔다"
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "정보보호제품 평가·인증 수행규정 및 고시",
        "detail": "접수·절차·제출물의 근거 문서. IT보안인증사무국 관련규정 게시판에서 확인한다",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "공통평가기준(CC/CEM 2022)",
        "detail": "자료실에 게시. 2024-07-01부터 국제 최초 평가에 CC:2022·CEM:2022 적용(itscc.kr)",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "보안목표명세서(ST) 등 평가 제출물",
        "detail": "제품 설명·보안 기능·개발 증적 등 평가기관이 요구하는 자료. 구체 목록은 평가기관·수행규정 확인 필요",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "협정문 Annex K: cPP 인증서는 cPP에 정의된 보증 요구사항만 포괄하며 cPP 보증 활동은 EAL4까지 확장될 수 있다. 일반 인증은 EAL1~2와 ALC_FLR.2까지만 대상이다. 일본 IPA 요약 페이지는 cPP EAL4, 그 외 EAL2로 쓰고 있으며 협정문 본문과 함께 읽어야 한다.",
      "협정문은 EAL2 초과 구성요소가 있는 인증서에 'CCRA recognition for components up to EAL 2 and ALC_FLR only' 문구를 로고에 붙이도록 정한다.",
      "IT보안인증사무국 로고 페이지는 인증서 소지자가 CC 마크와 CCRA 서비스 마크를 인증기관 동의 없이 쓰면 안 된다고 안내한다.",
      "IT보안인증사무국 사이트에서 CCRA 상호인정 범위를 설명하는 페이지는 확인되지 않았고, commoncriteriaportal.org 본 페이지는 접근이 거부되어 협정문 PDF로 확인했다.",
      "2022-01 필수 CC 인증 제품군 제도가 폐지되었고 공공기관은 CC 인증 또는 보안기능 확인서가 있는 제품을 도입할 수 있다(itscc.kr). 해외 진출 목적이 아니면 CC가 필수는 아니다."
    ],
    "sources": [
      {
        "title": "IT보안인증사무국 - 정보보호제품 평가·인증제도",
        "url": "https://www.itscc.kr/svc/svc/openPageB.do"
      },
      {
        "title": "IT보안인증사무국 - 로고 및 트레이드마크",
        "url": "https://www.itscc.kr/svc/svc/openPageC.do"
      },
      {
        "title": "IT보안인증사무국 - 메인",
        "url": "https://www.itscc.kr/main.do"
      },
      {
        "title": "CCRA 협정문 (2014-07-02, 2014-09-08 비준)",
        "url": "https://www.commoncriteriaportal.org/files/CCRA%20-%20July%202,%202014%20-%20Ratified%20September%208%202014.pdf"
      },
      {
        "title": "IPA(일본) - 국제 상호인정 협정(CCRA) 개요",
        "url": "https://www.ipa.go.jp/security/jisec/about/ccra.html"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "수행규정 확인 · 평가기관에 신청",
      "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "validity": "공식 자료에서 확인되지 않음 · 기관 견적 필요"
    }
  },
  {
    "id": "soc2-fedramp",
    "name": "SOC 2(AICPA)와 FedRAMP",
    "scope": "organization",
    "category": "overseas",
    "issuer": "SOC 2: AICPA 기준에 따라 독립 CPA(회계법인)가 보고서 발행 / FedRAMP: 미국 GSA(FedRAMP 프로그램 운영)",
    "summary": "SOC 2는 서비스 조직의 정보시스템 통제(보안, 가용성, 처리 무결성, 기밀성, 개인정보)를 독립 CPA가 AICPA 인증업무 기준으로 검사하는 보고서다. FedRAMP는 미국 연방 정부가 쓰는 클라우드 서비스에 대한 보안 인증 프로그램이다.",
    "relevance": "두 제도 모두 설치형 소프트웨어 제품 자체를 인증하는 제도가 아니라 서비스 조직(SOC 2) 또는 클라우드 서비스 제공(FedRAMP)을 대상으로 한다. FedRAMP 플레이북은 범위를 연방 정보를 생성·수집·처리·저장·유지하는 IaaS/PaaS/SaaS 같은 클라우드 제품·서비스로 설명하고, 해당 여부는 최초 승인 기관이 판단한다고 한다. Trust Gateway를 설치형으로만 공급하면 해당이 없을 수 있고, 클라우드 형태(관리형 서비스)로 해외 고객에게 제공할 때 검토 대상이 된다. 취득했거나 적격이라는 의미가 아니다.",
    "intake": "SOC 2: AICPA가 접수하는 제도가 아니며 CPA 법인과 개별 계약한다(공식 자료에서 확인되지 않음 · 기관 견적 필요). FedRAMP: 2026 통합 규칙에서 20x 초기 인증은 2026-07-04부터, Rev5 초기 인증은 2027-01-01부터 시작하며 Rev5 기관 경로는 기관 ATO가 있어야 한다. Rev5 Ready 단계는 Moderate·High에서만 가능하고 지정은 지정일로부터 1년 유효하다.",
    "application": "SOC 2: 독립 CPA 법인과 계약. FedRAMP: 사업자가 직접 신청해야 하며 제3자 대행은 불가하다. 먼저 FedRAMP 마켓플레이스에 등재되어 있어야 하고 FedRAMP Certification Application Form을 제출한다. Rev5 기관 경로는 In Process Request 서한과 WBS를 intake@fedramp.gov로 보내 기관과 협력 관계를 공식화한다.",
    "fee": "SOC 2: 공식 자료에서 확인되지 않음 · 기관 견적 필요 (AICPA 페이지는 감사 보수를 공표하지 않고 출판물 가격만 표기). FedRAMP: 공식 자료에서 확인되지 않음 · 기관 견적 필요 (플레이북은 시스템 복잡도·보안 상태에 따라 작업량과 비용이 달라지며 컨설팅과 3PAO 평가 비용이 포함된다고만 적고 금액은 없음)",
    "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요 (SOC 2·FedRAMP 모두 공식 일반 소요 기간 표기를 확인하지 못함. 2026 통합 규칙은 인증 패키지가 최근 7일 안에 검증된 상태여야 하고, 독립 평가는 최근 3개월 이내 완료분이어야 한다는 신선도 요건을 둔다)",
    "validity": "SOC 2: 공식 자료에서 확인되지 않음 · 기관 견적 필요 (AICPA 페이지에서 유효기간 확인되지 않음. AICPA는 2027 신뢰서비스기준(TSC) 개정안을 2027-01-15까지 의견 수렴 중이며 승인 시 2027-12-31 이후 시작 업무에 적용). FedRAMP: 2026 통합 규칙 기준 지속 인증(Ongoing)이 2027-01-01 시작하며 구체 갱신 주기는 이번 확인에서 읽지 못했다.",
    "steps": [
      "SOC 2: 독립 CPA 법인과 계약해 신뢰서비스기준(보안, 가용성, 처리 무결성, 기밀성, 개인정보) 중 대상 기준을 정하고 검사를 받는다",
      "FedRAMP: 클라우드 서비스 제공 여부와 연방 정보 취급 범위를 확인한다(최초 승인 기관이 판단)",
      "FedRAMP: 20x 또는 Rev5 중 하나를 고른다(같은 서비스에서 둘을 동시에 추진 불가)",
      "FedRAMP Rev5 기관 경로: 기관 파트너십, IPR 서한·WBS 제출, 킥오프, 마켓플레이스 In Process 등재",
      "FedRAMP 인정 독립 평가 서비스(3PAO)의 평가를 받는다",
      "FedRAMP Certification Application Form 제출 후 인증과 지속 모니터링"
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "FedRAMP CSP Information Form",
        "detail": "FedRAMP ID 부여, Rev5 기관 경로 사전 인가(Pre-Authorization) 요건으로 안내됨",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "IPR 서한과 WBS",
        "detail": "Rev5 기관 경로에서 intake@fedramp.gov로 제출",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "FIPS 199 데이터 분류 자료",
        "detail": "FIPS 199 템플릿과 NIST SP 800-60 Vol.2 Rev.1 기준 분류(FedRAMP Rev5 사전 인가 요건)",
        "kind": "official"
      },
      {
        "id": "document-4",
        "name": "FedRAMP Certification Application Form",
        "detail": "2026 통합 규칙의 인증 신청서",
        "kind": "official"
      },
      {
        "id": "document-5",
        "name": "SOC 2 범위·시스템 설명 자료",
        "detail": "CPA와 협의할 서비스 시스템 설명과 통제 증적 자료. 공식 필수 목록은 확인되지 않아 내부 준비 항목",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "FedRAMP 2026 통합 규칙에서 20x Class A는 최근 12개월 내 완료한 대체 프레임워크(FedRAMP Rev5 Ready 포함, SOC 2 Type II, GovRAMP)가 있어야 신청할 수 있다고 안내되어, SOC 2 Type II가 그 선행 자료로 쓰일 수 있다.",
      "FedRAMP 플레이북은 FIPS 140 검증 암호모듈 미보유를 흔한 장벽으로 든다. FIPS 140-3 가이드와 함께 보는 것이 좋다.",
      "Rev5 프로세스는 FY27 말에 종료될 것으로 예상되며 20x로 전환 중이라는 FedRAMP 안내가 있다. 신청 시점 규칙 확인이 필요하다.",
      "FedRAMP 마켓플레이스 인증 서비스는 2026-12 기준 570건, 이 중 20x 44건으로 표시된다. 시장 크기 판단 근거로는 쓰지 않았다.",
      "SOC 2는 AICPA가 인증서를 발급하는 제도가 아니다. AICPA 페이지는 CPA가 보고서를 제공한다고 설명한다.",
      "SOC 2 Type 1과 Type 2 구분은 AICPA 보조 설명에서만 확인했고, AICPA 원문 페이지에서 직접 확인하지 못해 계약 전 CPA에게 확인해야 한다."
    ],
    "sources": [
      {
        "title": "AICPA - SOC for Service Organizations (SOC 2)",
        "url": "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2"
      },
      {
        "title": "AICPA - SOC 2 신뢰서비스기준 개정 제안(2027)",
        "url": "https://www.aicpa-cima.com/news/article/aicpa-proposes-update-of-soc-2-r-trust-services-criteria-to-enhance-the-relevance-usability-and-value-of-cpas-reports"
      },
      {
        "title": "FedRAMP - 메인(GSA 운영, 마켓플레이스)",
        "url": "https://www.fedramp.gov/"
      },
      {
        "title": "FedRAMP - Rev5 Agency Authorization",
        "url": "https://www.fedramp.gov/rev5/agency-authorization/"
      },
      {
        "title": "FedRAMP - Certification (Consolidated Rules for 2026)",
        "url": "https://www.fedramp.gov/2026/reference/fedramp-certification/"
      },
      {
        "title": "FedRAMP CSP Authorization Playbook (2025-11-17)",
        "url": "https://www.fedramp.gov/resources/documents/CSP_Authorization_Playbook.pdf"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "SOC2 CPA 계약 · FedRAMP 마켓 등재 후",
      "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "validity": "SOC2·FedRAMP 공식 기간 미확인"
    }
  },
  {
    "id": "iso27001",
    "name": "ISO/IEC 27001 정보보안경영시스템 인증",
    "scope": "organization",
    "category": "security",
    "issuer": "KAB(한국인정지원센터)가 인정한 인증기관(예: 한국정보통신진흥협회 정보통신인증센터, 에이써티, 한국표준협회 등)이 발급",
    "summary": "조직의 정보보안경영시스템이 ISO/IEC 27001 요구사항에 맞게 운영되는지 인정받은 민간 인증기관이 심사하는 국제표준 인증이다. 최초 심사는 1단계(문서)와 2단계(현장)로 진행되고 인증서는 3년 유효, 그동안 매년 사후심사를 받는다.",
    "relevance": "Trust Gateway를 공공기관·기업에 공급할 때 정보보호 관리 수준의 근거로 제시할 수 있는 임의 인증이다. 법정 의무로 확인된 것은 없으며, 취득 여부와 적격 여부는 확인되지 않았다. 범위(조직 전체인지 특정 서비스인지)는 인증기관과 협의해 정해야 한다.",
    "intake": "인증기관에 신청서를 제출하면서 시작한다. KAIT 안내 페이지에는 접수 기간 제한이 명시되어 있지 않다. 인증기관마다 다를 수 있어 개별 확인이 필요하다.",
    "application": "KAB 인정 인증기관에 직접 신청한다. KAIT(정보통신인증센터)는 신청서(KAIT-CB-F-09-01)를 이메일(iso@kait.or.kr)로 제출하며, 회사 정보, 인증 범위와 제외 범위, 1·2단계 희망 일정, 컨설팅·기존 인증 여부, 인원, IT 환경, 다중 사이트 정보를 적는다. 인증기관 목록은 KAB 홈페이지(인증기관 CAB 메뉴)에서 검색한다.",
    "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "validity": "인증서 유효기간은 인증 등록 후 3년이다. 첫 사후심사는 인증결정일 기준 12개월 이내에 하며, 인증 후 1·2차년도에 연 1회 사후관리심사를 받는다. 3년차에 만료 전 갱신심사를 받는다(KAIT 기준).",
    "steps": [
      "KAB 인정 인증기관을 선정하고 신청서를 제출한다",
      "인증기관과 계약을 체결한다",
      "1단계 심사(문서심사)를 받고, 우려사항이 있으면 해결한다",
      "2단계 심사(현장심사)를 받고, 우려사항이 있으면 해결한다",
      "시정조치를 확인받는다",
      "인증 심의 후 인증서를 발급받는다",
      "매년 사후심사를 받고, 만료 전 갱신심사를 받는다"
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "인증심사 신청서(KAIT-CB-F-09-01)",
        "detail": "KAIT 페이지에 명시된 신청서 양식이다. 회사 정보, 인증 범위와 제외 범위, 희망 일정, 인원, IT 환경, 다중 사이트 정보를 기재한다. 다른 인증기관은 자체 양식을 쓴다.",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "타 인증기관 인증서 사본과 최근 심사보고서",
        "detail": "KAIT 페이지에 따르면 다른 인증기관에서 이관할 때만 필요하다. 최초 신청에는 해당되지 않는다.",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "정보보안 정책·절차 문서와 위험평가 자료",
        "detail": "인증기관이 제시한 서류 목록은 확인되지 않았다. 1단계 심사 전에 정보보안 정책, 적용 범위 정의, 위험평가 결과 등을 정리해 두는 내부 준비 항목이다.",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "심사 비용과 소요 기간은 확인한 공식 페이지(KAIT, KSA, BSI Korea)에 게시되어 있지 않았다. BSI Korea는 비용이 ISMS의 규모와 복잡성에 따라 달라진다고만 안내한다.",
      "ISMS-P 심사의 일부 생략에 ISO/IEC 27001 인증이 인정되는지는 KISA ISMS-P 안내 페이지(2026-05-14 수정)에 기재가 없어 확인하지 못했다. 고시 본문(시행 2024.7.24.)은 열람하지 못했으므로 KISA ISMS인증팀에 확인이 필요하다.",
      "ISO/IEC 27701(개인정보보호경영시스템) 인정 인증기관은 KAB 페이지에서 확인했다(에이써티 KAB-PI-01, KAIT KAB-PI-04). ISO/IEC 27017·27018 확장 인증은 이번 조사에서 공식 자료를 확인하지 못했다.",
      "KAB 페이지에서 인증기관별 인정 범위가 일부 누락되어 표시된다. 신청 전 해당 기관의 인정 상태와 범위를 KAB에서 다시 확인한다.",
      "ISO/IEC 27001은 국제표준이며 ISMS-P와 별개의 제도다. 어느 한쪽이 다른 쪽을 자동으로 충족한다는 공식 안내는 확인되지 않았다."
    ],
    "sources": [
      {
        "title": "KAIT 정보통신인증센터 신청·인증 절차",
        "url": "https://iso.kait.or.kr/user/ca/02.do"
      },
      {
        "title": "KAIT 인증심사 신청",
        "url": "https://iso.kait.or.kr/user/introduce/contents/03_09.do"
      },
      {
        "title": "KAB 인증기관 상세 - 에이써티(ACT)",
        "url": "https://www.kab.or.kr/kor/kcn/kcn/view.do?orgIdx=221&menuNo=400049"
      },
      {
        "title": "KAB 인증기관 상세 - 한국정보통신진흥협회",
        "url": "https://www.kab.or.kr/kor/kcn/kcn/view.do?orgIdx=1280&menuNo=400010"
      },
      {
        "title": "KAB 한국인정지원센터 메인",
        "url": "https://www.kab.or.kr"
      },
      {
        "title": "한국표준협회 ISO/IEC27001(정보보호)",
        "url": "https://ksa.or.kr/ksa_kr/7011/subview.do"
      },
      {
        "title": "BSI Korea ISO 27001",
        "url": "https://www.bsigroup.com/ko-KR/iso27001"
      },
      {
        "title": "KISA 정보보호 및 개인정보보호 관리체계 인증(ISMS-P)",
        "url": "https://www.kisa.or.kr/1050602"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "인증기관에 신청서 제출 시 시작",
      "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "validity": "3년, 매년 사후심사 후 갱신"
    }
  },
  {
    "id": "infosec-readiness",
    "name": "정보보호 공시·사전점검",
    "scope": "organization",
    "category": "security",
    "issuer": "과학기술정보통신부, KISA(정보보호 공시 종합 포털), 정보보호산업법·정보통신망법 근거",
    "summary": "정보보호 공시는 기업의 정보보호 투자·인력·인증·활동 현황을 매년 6월 30일까지 KISA 포털에 제출하는 제도로, 의무 대상과 자율 참여 기업이 있다. 사전점검은 공시 내용을 회계법인 등이 확인해 주는 선택 절차다. 준비도 평가와 관리등급은 이번 조사에서 현재 운영 여부를 확인하지 못했다.",
    "relevance": "Trust Gateway 회사가 공시 의무대상인지는 업종, 상장 여부, 이용자 수, 클라우드 서비스 제공 여부 등에 달려 있으며 이번 조사에서 판단하지 않았다. 의무대상이 아니면 자율공시로 참여할 수 있고, 자율공시 시 ISMS·ISMS-P 심사수수료 30% 할인과 일부 KISA 입찰 가점이 안내되어 있다(공시 후 1년간).",
    "intake": "정보보호 현황은 매년 6월 30일까지 제출한다(의무·자율 모두 해당). 2026-11-11 공지 기준 공시 포털(isds.kisa.or.kr)은 보안점검으로 임시 중단 중이며 재개일은 별도 안내 예정이다. 사전점검 신청 시기는 공식 페이지에 없다.",
    "application": "공시는 정보보호 공시 종합 포털(isds.kisa.or.kr)에 서류를 업로드해 제출한다. 사전점검을 받은 경우 공시 양식, 사전점검확인서(공시용), 사전점검확인서(조서용)를 제출하고, 받지 않은 경우 공시 내용 양식과 사후검증 동의서를 제출한다. 사전점검은 공인회계사법상 회계법인 또는 전자정부법상 정보시스템 감리법인에 의뢰한다. 문의: KISA 정보보호 공시팀 061-820-3218, 공시 사무국 02-2632-1384, isds@kisa.or.kr.",
    "fee": "공시 제출 비용은 공식 페이지에 기재가 없다(공식 자료에서 확인되지 않음 · 기관 견적 필요). 사전점검 수수료도 수행기관별 견적이며 공식 자료에서 확인되지 않음 · 기관 견적 필요. 준비도 평가·관리등급 비용도 공식 자료에서 확인되지 않음 · 기관 견적 필요.",
    "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "validity": "공시 현황은 매년 갱신 제출한다. 자율공시에 따른 수수료 할인과 입찰 가점은 공시 후 1년간 유효하다. 준비도 평가·관리등급의 유효기간은 공식 자료에서 확인되지 않음 · 기관 견적 필요.",
    "steps": [
      "공시 의무대상 여부를 시행령 기준으로 확인한다",
      "필요하면 회계법인 또는 정보시스템 감리법인에 사전점검을 의뢰하고 사전점검확인서를 받는다",
      "공시 양식을 작성한다",
      "정보보호 공시 종합 포털에 6월 30일까지 제출한다",
      "KISA의 공시 내용 검증(사전점검확인서 제출 시 대상에서 제외될 수 있음)에 대응한다"
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "정보보호 공시 양식(공시 내용)",
        "detail": "사전점검 여부와 관계없이 제출하는 서류로 KISA 안내 페이지에 명시되어 있다.",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "사전점검확인서(공시용)와 사전점검확인서(조서용)",
        "detail": "사전점검을 받은 경우 제출한다. 공시용은 공시 내용과 함께 공개되고, 조서용은 비공개 내부 검토용이다.",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "사후검증 동의서",
        "detail": "KISA 안내 페이지에 따르면 사전점검을 받지 않은 경우 공시 내용 양식과 함께 제출한다.",
        "kind": "official"
      },
      {
        "id": "document-4",
        "name": "정보보호 투자·인력·인증 현황 내부 자료",
        "detail": "공시 양식에 적을 투자액, 전담 인력, 보유 인증, 활동 현황을 정리한 내부 자료다. 공식 서류 목록에는 없는 준비 항목이다.",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "의무대상 기준이 두 곳의 KISA 안내에서 다르게 표시된다. 구 안내(www.kisa.or.kr/1040801)는 의무를 ISP·IDC·상급종합병원·클라우드 서비스 제공자, CISO 지정 신고 상장법인 중 매출 3,000억원 이상, 일일 평균 이용자 100만명 이상으로 적고 공공기관·소기업·금융회사 등을 제외한다. 신 안내(safe.kisa.or.kr)는 코스피·코스닥 상장법인과 ISMS 의무 인증 대상을 포함하고 소기업은 2029년 1월부터 대상으로 적는다.",
      "과기정통부 2026-11-26 보도자료는 2027-01-01부터 상장법인 전체, ISMS 의무 인증 기업을 포함하고 공공기관 등의 일괄 제외를 없앤다고 안내한다. 소기업은 2029-01-01부터 대상이다. 최종 확정 여부는 해당 페이지에 명시되지 않아 시행령 공포본 확인이 필요하다.",
      "의무 대상이 공시를 이행하지 않으면 1천만원 이하 과태료가 부과될 수 있다.",
      "사전점검은 의무가 아니다. 사전점검확인서를 내도 허위·불성실 공시의 법적 책임은 면제되지 않는다.",
      "정보보호 준비도 평가는 공시 포털의 ‘정보보호 투자 우수기업’ 기준에 ‘ISMS 인증 또는 준비도 평가 AA 등급 이상’으로 현재도 언급된다. 그러나 평가기관 등록·평가 신청이 지금 가능한지는 열람한 공식 페이지에서 확인하지 못했다.",
      "정보보호 관리등급은 KISA 법령 목록에 ‘정보보호 관리등급 부여에 관한 고시’가 게시되어 있다. 현재 운영·신청 가능 여부와 신청 조건은 KISA ISMS 사이트(isms.kisa.or.kr)가 접속되지 않아 확인하지 못했다.",
      "정보보호 공시 포털(isds.kisa.or.kr)과 ISMS-P 누리집은 2026-11 임시 중단 공지 상태다. 공시 포털 임시 대체 열람은 KISA 공지의 첨부 엑셀로만 제공된다."
    ],
    "sources": [
      {
        "title": "KISA 정보보호 공시 종합 포털 제도안내",
        "url": "https://safe.kisa.or.kr/kr/subPage.do?menuNo=204924"
      },
      {
        "title": "KISA 정보보호 공시 사전점검",
        "url": "https://safe.kisa.or.kr/kr/subPage.do?menuNo=204979"
      },
      {
        "title": "KISA 정보보호 공시제도(구 안내)",
        "url": "https://www.kisa.or.kr/1040801"
      },
      {
        "title": "KISA 정보보호 공시포털 서비스 임시 중단 및 공시정보 열람 안내(2026-11-11)",
        "url": "https://www.kisa.or.kr/401/form?postSeq=3796"
      },
      {
        "title": "KISA 정보보호 공시 종합 포털 공시현황(투자 우수기업 기준)",
        "url": "https://isds.kisa.or.kr/kr/publish/list.do?pageIndex=19"
      },
      {
        "title": "정책브리핑 2027년부터 달라지는 정보보호 공시(2026-11-26)",
        "url": "https://www.korea.kr/multi/visualNewsView.do?newsId=148976536"
      },
      {
        "title": "정책브리핑 정보보호 공시 의무 확대 입법예고(2026-01-09)",
        "url": "https://www.korea.kr/news/policyNewsView.do?newsId=148957777"
      },
      {
        "title": "KISA 법령·고시 목록",
        "url": "https://www.kisa.or.kr/20601"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "공시는 매년 6월 30일까지 제출",
      "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "validity": "공시는 매년 갱신, 할인·가점 1년"
    }
  },
  {
    "id": "zero-trust-korea",
    "name": "한국 제로트러스트 제도·정부 도입 사업(시범사업 공급기업 참여)",
    "scope": "organization",
    "category": "security",
    "issuer": "과학기술정보통신부 · 한국인터넷진흥원(KISA)",
    "summary": "과기정통부와 KISA는 제로트러스트 가이드라인 1.0(2023년 7월)과 2.0(2024년 12월 전후 발표)을 내고, 2024년부터 매년 도입 시범사업을 공모해 왔다. 확인한 공식 자료에서 제로트러스트 제품 자체에 대한 별도 인증·확인 제도는 확인되지 않았다.",
    "relevance": "제로트러스트 제품 전용 인증은 별도 인증 없음으로 확인되므로, 공공·민간 도입 시 가이드라인 2.0 성숙도 모델과 시범사업 실증 이력이 참조 근거가 된다. Trust Gateway가 시범사업 공모 요건(컨소시엄, 수요처 확보)에 맞는지는 공고별 심사 사항이며 적격 여부는 단정할 수 없다.",
    "intake": "시범사업 공모는 2024년 4월 9일~5월 8일, 2025년 3월 7일~4월 3일, 2026년 2월 6일~3월 10일(14시 마감)로 매년 상반기에 열렸다. 2026-12-09 기준 접수 중인 제로트러스트 공급기업 공고는 확인되지 않았고 2027년 일정도 공식 자료에서 확인되지 않음.",
    "application": "KISA 전자계약시스템(cont.kisa.or.kr)의 공고현황에서 온라인 접수. 문의는 KISA zt@kisa.or.kr, 061-820-3239(2026 공고 기준). 별도의 상시 공급기업 풀 등록 공고는 확인된 바 없음.",
    "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요 (참가비는 공고에 명시 없음. 참고로 정부지원금은 2024년 총 45억 원(과제당 최대 11.25억 원), 2025년 과제당 최대 7억 원이었고 2026년 공고 본문에는 금액이 명시되지 않음)",
    "timing": "2026년 시범사업은 협약 체결일부터 2026년 12월 11일까지 약 9개월.",
    "validity": "해당 없음. 인증이 아니라 과제 단위 지원 사업이며 유효기간·갱신 개념은 공고에서 확인되지 않음.",
    "steps": [
      "가이드라인 2.0과 성숙도 모델 해설서(KISA 자료실, 2025-12-18 등록)로 도입 모델의 기준과 자가 진단 체크리스트를 확인한다.",
      "KISA 공지사항·전자계약시스템에서 해당 연도 공모 공고와 공모안내서를 확인한다.",
      "주관기업과 참여기업으로 컨소시엄을 구성하고 수요처(수요기업)를 확보한다. 2026년은 3~5개사, 최소 참여율 10%, 2025년은 2~5개사였다.",
      "공모안내서 서식으로 신청서를 작성하고 수요처 참여 확약서를 받아 마감 시각 전에 전자계약시스템으로 제출한다.",
      "선정 시 협약을 체결하고 실제 시스템에 모델을 적용·운영한다. 2025년·2026년 선정 결과는 KISA 보도자료로 공표됨."
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "공모안내서 및 신청서식",
        "detail": "공고 게시글 첨부 서식. 본문에 서류 목록이 없고 첨부 서식을 따른다고 명시됨(2026 공고).",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "수요처 참여 확약서·참여의사 확인서",
        "detail": "2026년 공고는 별첨서식14, 2025년 공고는 별첨서식12로 안내됨. 수요기업은 정부지원금을 받지 않음.",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "부정당제재·재무요건 확인 자료",
        "detail": "2026년 공고는 부채비율 1,000% 이상, 완전자본잠식, 국세·지방세 체납처분 기업을 지원 제외로 명시. 확인용 자료 준비 필요(실제 제출 서류는 안내서 확인).",
        "kind": "preparation"
      },
      {
        "id": "document-4",
        "name": "컨소시엄 구성안·역할 분담 정리",
        "detail": "주관·참여기업 구성과 참여율 10% 이상 기준을 맞추기 위한 내부 정리 자료.",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "제로트러스트 제품 전용 인증·확인 제도는 별도 인증 없음. 가이드라인 2.0 해설서에도 성숙도 체크리스트는 자체 평가 도구이며 공식 인증으로 설명되지 않는다.",
      "대신 요구되는 근거는 가이드라인 2.0의 성숙도 모델(초기·기존·향상·최적화 4단계 보도 기준)과 시범사업 핵심 요소(인증 체계 강화, 마이크로 세그멘테이션, 소프트웨어 정의 경계) 반영 여부다.",
      "2026년 시범사업은 5개 과제가 선정되어 이미 마감·진행 중이다. 2027년 공고는 공식 자료에서 확인되지 않음.",
      "KISA의 제로트러스트 도입·전환 컨설팅은 민간 수요기업용(2025년 기업당 최대 1억 원, 8개사 / 2026년 10개 기관, 직접 지원 금액 없음)이며 공급기업 모집이 아니다.",
      "국가 망 보안체계(N2SF) 도입 지원사업(공고 제2026-0334호, 총 45억 원, 7.5억 원 x 6개 과제)은 별개 공고이며 공고 본문에서 제로트러스트를 직접 언급하지 않는다.",
      "동일·유사 과제로 정부 지원을 받았거나 받고 있는 기업은 지원이 제한된다(2026 공고).",
      "제로트러스트 제품이 신속확인제도 대상인지는 이번 조사에서 확인하지 못했다."
    ],
    "sources": [
      {
        "title": "MSIT Announces Zero Trust Guideline 2.0",
        "url": "https://www.msit.go.kr/eng/bbs/view.do?sCode=eng&mId=4&bbsSeqNo=42&nttSeqNo=1059"
      },
      {
        "title": "KISA 제로트러스트 성숙도 모델 해설서(2025-12-18)",
        "url": "https://www.kisa.or.kr/2060204/form?postSeq=21&page=1"
      },
      {
        "title": "2026년 제로트러스트 도입 시범사업 공모(공고 제2026-0123호)",
        "url": "https://www.kisa.or.kr/401/form?page=1&postSeq=3601"
      },
      {
        "title": "2025년 제로트러스트 도입 시범사업 공모(공고 제2025-0287호)",
        "url": "https://www.kisa.or.kr/403/form?postSeq=10022"
      },
      {
        "title": "2024년 제로트러스트 도입 시범사업 공모(공고 제2024-0406호)",
        "url": "https://www.kisa.or.kr/403/form?postSeq=9627"
      },
      {
        "title": "KISA 보도자료: 2026 정보보호 신기술 지원사업 선정(2026-05-08)",
        "url": "https://www.kisa.or.kr/402/form?postSeq=2590"
      },
      {
        "title": "KISA 보도자료: 2025 시범사업 6개 과제 선정(2025-05-09)",
        "url": "https://www.kisa.or.kr/402/form?postSeq=2500"
      },
      {
        "title": "2026년 제로트러스트 도입·전환 컨설팅 수요처 모집",
        "url": "https://www.kisa.or.kr/401/form?postSeq=3619"
      },
      {
        "title": "2025년 제로트러스트 도입·전환 컨설팅 수요기업 모집",
        "url": "https://www.kisa.or.kr/401/form?postSeq=3452"
      },
      {
        "title": "2026년 국가 망 보안체계(N2SF) 도입 지원사업 모집 공고",
        "url": "https://www.kisa.or.kr/401/form?postSeq=3626"
      },
      {
        "title": "KISA 보도자료: N2SF 도입 지원 6개 연합체 선정(2026-06-17)",
        "url": "https://www.kisa.or.kr/402/form?postSeq=2600"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "연 1회 상반기 공모 · 2026 마감",
      "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "timing": "협약 후 12/11까지 약 9개월(2026)",
      "validity": "인증 아님 · 과제 단위 지원"
    }
  },
  {
    "id": "performance-eval",
    "name": "KISA 정보보호제품 성능평가(성능평가 지원 사업 포함)",
    "scope": "product",
    "category": "quality",
    "issuer": "과학기술정보통신부(정책) · 한국인터넷진흥원(결과확인서) · 성능평가기관",
    "summary": "정보보호제품이 운영환경에서 정상·유해 트래픽에 적절히 대응하는지 정해진 기준과 절차로 평가하는 제도다. 근거는 정보보호산업의 진흥에 관한 법률 제17조이며, 2026년에는 평가·컨설팅 비용을 일부 지원하는 공모가 세 차례 열렸다.",
    "relevance": "대상 17개 제품군에 VPN(IPSec/SSL) 등은 있으나 접근제어·제로트러스트 접근 게이트웨이 전용 제품군은 확인한 목록에 없다. Trust Gateway가 어느 제품군으로 평가받을 수 있는지는 KISA 확인이 필요하며 대상 여부를 단정할 수 없다.",
    "intake": "자체 신청 접수 시기는 공식 자료에서 확인되지 않음. 지원 공모는 2026년에 1차 4월 15일~5월 14일(연장), 2차 7월 20일~8월 14일, 3차 8월 26일~10월 8일(18시 마감)로 열렸고 2026-12-09 기준 모두 마감됨.",
    "application": "지원 공모는 성능평가기관 중 한 곳을 골라 계약한 뒤 그 기관에 서류를 이메일로 제출(2·3차 공고 기준, 5개 기관). 1차는 신청서·설문지를 kosyas 담당 이메일로 제출. 문의 KISA 02-405-5013, itsc@kisa.or.kr.",
    "fee": "제품별 약 1,000만~2,500만 원 내외(KISA 안내, 제품군·평가기관별 상이). 지원 공모 시 2·3차는 평가·컨설팅 비용의 최대 75%(VAT 제외), 제품당 500만~1,000만 원 지원이며 나머지는 신청기업 부담. 1차는 선정 시 무료 지원.",
    "timing": "신청부터 확인서 교부까지 최대 25~50 근무일(보완조치 대응 기간 제외, 제품군·기관별 상이).",
    "validity": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "steps": [
      "성능평가 신청",
      "제출물 검토 및 계약",
      "수행계획서 제출",
      "수행계획서 검토",
      "성능평가 수행",
      "성능평가 결과보고서 제출",
      "결과 심의·의결 요청(기술심의위원회)",
      "의결 결과 통보",
      "성능평가 결과 확인서 발급"
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "신청서·계약서·설문지·서약서",
        "detail": "2026년 3차 공고 기재 서류. 계약서에는 수수료를 명시해야 함.",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "법인등기부·중소기업 확인서",
        "detail": "2026년 3차 공고 기재 서류.",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "제품 매뉴얼·사용자 매뉴얼",
        "detail": "2026년 3차 공고 기재 서류.",
        "kind": "official"
      },
      {
        "id": "document-4",
        "name": "제품군 해당 여부 사전 정리",
        "detail": "17개 제품군 중 어디에 해당하는지 기능 설명으로 정리해 KISA에 문의하기 위한 내부 자료.",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "신속확인제와의 차이: 성능평가는 평가 기준이 있는 17개 제품군을 대상으로 처리·탐지 성능을 평가하고, 신속확인제는 기준이 없는 신기술·융복합 제품을 취약점 점검·기능시험으로 확인하며 기준 마련 시 종료되는 한시 제도(확인서 유효 2년)다. 이 가이드는 성능평가만 다룬다.",
      "대상 제품군 중 DDoS 대응장비, 소스코드 보안약점 분석도구, 안티바이러스(Windows·Linux·Mobile) 5종은 모든 국가·공공기관(가·나·다 그룹)에, 나머지는 일부 기관(나·다 그룹)에 도입 가능하다고 KISA가 안내한다.",
      "평가기관은 KISA 안내 페이지에 6곳(KOIST, KSEL, KOSYAS, ETRI, KTC, 한국화학융합시험연구원)이 나오며, 2026년 지원 공고는 5개 기관 중 선택하는 방식이었다.",
      "2·3차 지원 공모는 기술심의를 거쳐 인증서를 받은 제품에 한해 평가기관에 비용을 지급하며, 기술심의는 2026년 12월 4일까지 완료해야 했다.",
      "2차 공고는 최대 2개 제품, 3차 공고는 기업당 1개 제품 지원으로 안내되어 공고마다 조건이 다르다.",
      "2026년 지원 공모는 모두 마감됐고 2027년 일정은 공식 자료에서 확인되지 않음.",
      "KISA 벤처나라 추천 공고(2026년 10차)는 창업·벤처·청년·사회적기업 요건을 갖추고 성능평가 확인을 받은 제품이 추천 대상 중 하나였으며 추천 효력은 추천일부터 6개월이다."
    ],
    "sources": [
      {
        "title": "KISA 정보보호제품 성능평가 제도 안내",
        "url": "https://www.kisa.or.kr/1041501"
      },
      {
        "title": "[2차모집] 2026년 정보보호제품 성능평가 지원 공모 사업",
        "url": "https://www.kisa.or.kr/401/form?page=7&postSeq=3721"
      },
      {
        "title": "[3차모집] 2026년 정보보호제품 성능평가 지원 공모 사업(~10/8)",
        "url": "https://www.kisa.or.kr/401/form?page=4&postSeq=3749"
      },
      {
        "title": "2026년 정보보호제품 성능평가 및 컨설팅 지원 신청 안내(1차)",
        "url": "https://www.kisa.or.kr/401/form?page=1&postSeq=3633"
      },
      {
        "title": "[기간연장] 2026년 성능평가 및 컨설팅 지원 신청 안내(~5/14)",
        "url": "https://www.kisa.or.kr/401/form?postSeq=3658"
      },
      {
        "title": "신기술 및 융·복합 정보보호제품 신속확인 제도(차이 비교용)",
        "url": "https://www.kisa.or.kr/1041502"
      },
      {
        "title": "2026년 10차 정보보호 인증제품 조달청 벤처나라 추천 희망기업 모집",
        "url": "https://www.kisa.or.kr/401/form?postSeq=3776"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "2026 지원공모 3차 모두 마감",
      "fee": "제품별 약 1,000만~2,500만원(제품군·기관별)",
      "timing": "25~50 근무일(보완 대응 제외)",
      "validity": "공식 자료에서 확인되지 않음 · 기관 견적 필요"
    }
  },
  {
    "id": "national-it-security-list",
    "name": "공공 도입용 보안 요구·검증 목록(국가용 보안요구사항·보호프로파일·인증제품 목록·검증필 암호모듈)",
    "scope": "product",
    "category": "security",
    "issuer": "국가정보원(국가사이버안보센터) · 국가보안기술연구소 IT보안인증사무국 · 한국인터넷진흥원",
    "summary": "국가·공공기관이 보안기능 제품을 도입할 때 기준이 되는 문서(국가용 보안요구사항·국가용 보호프로파일)와 확인 목록(IT보안인증사무국 인증제품 목록, 검증필 암호모듈)을 정리했다. 국내용 CC와 도입기관 보안적합성 검증 자체의 설명은 기존 가이드에 맡기고 여기서는 기준 문서와 목록의 위치, 추가 요건만 다룬다.",
    "relevance": "NIS 보안요구사항 게시판에 국가용 네트워크 접근통제 PP(개발자용 보조문서, 2019-08-30 등록)가 있어 접근통제 계열 제품의 기준 문서일 수 있다. Trust Gateway에 어떤 PP·요구사항이 적용되는지, 검증필 암호모듈이 필요한지는 이번 조사에서 확인하지 못했고 도입기관·NIS 확인이 필요하다.",
    "intake": "공식 자료에서 확인되지 않음",
    "application": "인증제품 목록·보호프로파일은 itscc.kr의 제품목록 메뉴, 국가용 보안요구사항·PP는 nis.go.kr 보안적합성 검증 > 보안요구사항 게시판, 검증필 암호모듈 안내는 KISA 암호모듈검증(seed.kisa.or.kr)에서 열람. 신청 접수처는 제도별로 다르며 이 가이드 범위 밖.",
    "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "timing": "공식 자료에서 확인되지 않음",
    "validity": "보안기능 확인서는 국가용 보안요구사항 적용 시 5년, 일반 보안요구사항 5년, 신청기관 구현 명세서 적용 2년(KTR 안내). 국내용 CC 인증서와 암호모듈 검증 효력의 기간은 열람한 공식 페이지에서 확인되지 않음.",
    "steps": [
      "nis.go.kr 보안요구사항 게시판에서 제품군에 해당하는 국가용 보안요구사항 V3.0 문서와 국가용 PP(예: 네트워크 접근통제 PP)를 확인한다.",
      "itscc.kr 제품목록에서 인증제품, 효력정지·효력만료 제품, 보호프로파일 목록과 비교해 경쟁·유사 제품의 인증 상태를 확인한다.",
      "국내용 평가는 2023년 4월 2일부터 국가용 보안요구사항 V3.0을 필수 적용하고, 2022년 1월부터는 CC 인증과 보안기능 확인서 중 선택이 가능하다는 IT보안인증사무국 안내를 기준으로 도입기관 요구와 대조한다.",
      "암호 기능이 포함되면 KCMVP 검증필 암호모듈 목록과 대상 제품 범위를 KISA 안내에서 확인한다.",
      "도입기관(그룹 가·나·다)에 따라 보안적합성 검증 필요 여부가 달라지므로 기관에 직접 확인한다."
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "국가용 보안요구사항 V3.0 해설 및 공통보안요구사항(1, 2편)",
        "detail": "NIS 게시, 2021-04-02 등록, 최신 배포판 2023-08-21.",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "국가용 네트워크 접근통제 PP 개발자용 보조문서 V1.0",
        "detail": "NIS 게시판 2019-08-30 등록. 본문 PP 문서는 열람하지 못함.",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "국가용 보안요구사항 V3.0 기반 국내용 보안목표명세서 작성 가이드(3종)",
        "detail": "IT보안인증사무국 자료실 게시.",
        "kind": "official"
      },
      {
        "id": "document-4",
        "name": "제품 기능·암호 사용 현황 정리표",
        "detail": "어떤 보안기능과 암호 기능이 있는지 기관 질의에 답하기 위한 내부 정리 자료.",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "국가사이버안보센터(ncsc.go.kr) 보안적합성 검증 개요, 안전성 검증필 제품목록, 사전인증 필수 제품 표 페이지는 조사 시점에 본문이 열리지 않아 내용을 확인하지 못했다. 제품 유형별 필수 인증 표는 이 가이드에서 단정하지 않는다.",
      "NIS 보안요구사항 게시판은 7쪽 중 1쪽만 확인했고, 네트워크 접근통제 PP 본문과 망간자료전송·VPN·통합보안관리 문서의 유무는 확인하지 못했다.",
      "KCMVP 검증필 암호모듈 도입 필수 대상으로 KISA 안내에 적힌 정보보호시스템은 DB암호화, SSO, 문서 암호화, VPN, 소프트웨어 기반 보안USB, 호스트 자료유출방지다. 접근제어·접근 게이트웨이는 목록에 명시되지 않았다.",
      "KCMVP 시험기관은 국가보안기술연구소·KISA(공공), KOSYAS·KOIST·TTA(민간)로 안내된다. 수수료와 검증 유효기간은 해당 페이지에 없었다.",
      "인증 관련 수행규정은 2026년 4월 7일 개정된 것으로 IT보안인증사무국에 표기되어 있어 이전 자료와 차이가 있을 수 있다.",
      "신속확인서 제품은 '나'·'다' 그룹 기관에 보안적합성 검증 없이 도입 가능하고 '가' 그룹은 국가정보원 검증이 필요하다고 KISA가 안내한다(세부는 기존 신속확인제 가이드 참조).",
      "인증·목록 등재 사실은 회사가 이미 보유한다는 뜻이 아니며 취득·적격 여부는 각 기관 심사 사항이다."
    ],
    "sources": [
      {
        "title": "IT보안인증사무국 사이트(제품목록·자료실 구성)",
        "url": "https://www.itscc.kr"
      },
      {
        "title": "IT보안인증사무국 정보보호제품 평가·인증제도 안내",
        "url": "https://www.itscc.kr/svc/svc/openPageB.do"
      },
      {
        "title": "NIS 보안적합성 검증 > 보안요구사항 게시판",
        "url": "https://www.nis.go.kr/AF/1_7_2_4/list.do"
      },
      {
        "title": "NIS 국가용 보안요구사항 V3.0 해설 및 공통보안요구사항",
        "url": "https://www.nis.go.kr/AF/1_7_2_4/view.do?seq=98"
      },
      {
        "title": "NIS 국가용 네트워크 접근통제 PP(개발자용 보조문서)",
        "url": "https://www.nis.go.kr/AF/1_7_2_4/view.do?seq=97"
      },
      {
        "title": "KTR 보안기능확인서(보안기능 시험제도) 안내",
        "url": "https://ktr.or.kr/test-evaluation/cybersecurity/contentsid/2074/index.do"
      },
      {
        "title": "KISA 암호모듈검증제도(KCMVP) 개요",
        "url": "https://seed.kisa.or.kr/kisa/kcmvp/EgovSummary.do"
      },
      {
        "title": "KISA 정보보호제품 성능평가 제도 안내",
        "url": "https://www.kisa.or.kr/1041501"
      },
      {
        "title": "KISA 신기술 및 융·복합 정보보호제품 신속확인 제도",
        "url": "https://www.kisa.or.kr/1041502"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "공식 자료에서 확인되지 않음",
      "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "timing": "공식 자료에서 확인되지 않음",
      "validity": "보안기능확인서 5년 · CC는 미확인"
    }
  },
  {
    "id": "excellent-procurement",
    "name": "우수조달물품 지정(우수제품 지정)",
    "scope": "product",
    "category": "procurement",
    "issuer": "조달청 우수제품구매과(우수제품과)",
    "summary": "중소기업·초기 중견기업이 생산한 기술·품질 우수 제품(물품 및 소프트웨어)을 조달청이 심사해 지정하는 제도로, 지정 제품은 국가계약법령에 따라 수의계약이 가능하다. 소프트웨어는 저작권 등록된 GS 인증 제품이 적용기술 중 하나로 규정되어 있다.",
    "relevance": "지정 대상에 소프트웨어가 포함되고 적용기술에 GS 인증 소프트웨어가 규정되어 있어 제도상 검토할 수 있는 경로다. 다만 신청인 자격(중소기업 또는 초기 중견기업 확인, 신용평가 '부적합' 아님, 입찰참가자격 제한 중 아님), 제조물품 등록·물품식별번호, 직접생산 제조공정표와 실태조사가 소프트웨어 제품에 어떻게 적용되는지는 개별 확인이 필요하며, 지정 가능 여부를 단정할 수 없다.",
    "intake": "신청기간은 매년 말 조달청·나라장터 홈페이지 등에 '우수제품 지정계획 공고'로 알린다. 조달청 안내 페이지에 2027년 지정계획 공고 파일이 게시되어 있다고 표시되나 본문에 구체적 날짜는 없고, 이번 조사에서 그 공고 원문은 열람하지 못했다. 참고로 2024년 계획은 연 4회(1월 2~19일, 4월 1~19일, 7월 1~19일, 9월 30일~10월 18일)였으며 2027년 일정과 같다고 볼 수 없다. 규정은 2027년 1회차 심사부터 새 심사서 서식을 적용한다고 정한다.",
    "application": "조달청 홈페이지의 우수제품 지정신청 온라인 시스템으로만 접수하며 신청기간 마감일까지 최종 접수된 건만 인정된다. 서류는 조달청 홈페이지 서식자료에서 서식을 내려받아 작성한 뒤 PDF로 제출한다. 문의는 조달청 우수제품과(지정 관련 042-724-7223 등, 조달청 안내 페이지 기준).",
    "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "validity": "지정효력 발생일부터 3년이며 최대 3년 범위에서 연장할 수 있다(연장 사유·기간은 규정 별표 6, 여러 사유는 합산해 최대 3년, 같은 사유로 다시 연장 불가). 신규 지정일은 계약심사협의회가 정한 날 또는 그날부터 60·90·120·150·180일 중 지정받은 기업이 원하는 날로 정한다.",
    "steps": [
      "연간 우수제품 지정계획 공고에서 접수 회차·기간·심사분야를 확인한다.",
      "신청 전 요건을 확인한다: 중소기업 또는 초기 중견기업, 경쟁입찰참가자격등록증(제조물품 등록), 신용평가등급, 입찰참가자격 제한 여부. 물품식별번호는 2차 심사 전까지 발급받아야 한다.",
      "적용기술을 정한다. 소프트웨어는 저작권 등록된 GS 인증 제품이 적용기술에 해당한다. 신청 시 심사분야(정보통신, AI기술 등)를 선택한다.",
      "온라인 시스템에 별표 1의 신청서류를 PDF로 제출한다. 서류 미비 시 보완 요구 또는 반려될 수 있다.",
      "조달청 기술서비스업무심의회를 거쳐 1차 심사(우수제품 지정기술심의회의 기술·품질 평가와 신인도 평가)를 받는다. 심사 전 제품 규격서가 홈페이지에 공개되어 이해관계인 의견을 받을 수 있다.",
      "1차 심사 통과 후 수정 규격서를 제출하고, 직접생산 제조공정표에 따른 조달품질원의 실태조사를 받는다.",
      "계약심사협의회의 2차 심사(조달품목 적합성, 지정요건 부합, 계약·제품관리 역량)를 받는다.",
      "최종 결과가 신청인에게 통보되고 홈페이지에 게시되며, 지정증서가 교부된다.",
      "지정 후 제3자단가계약(나라장터 종합쇼핑몰 등록) 또는 총액계약으로 수요기관에 공급한다."
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "기업 자격 확인서류",
        "detail": "중소기업 확인서(공공기관 입찰 확인용) 또는 중견기업 확인서(신청일 기준 1개월 이내). 경쟁입찰참가자격등록증과 신용평가등급확인서는 별표 1에서 시스템 확인 항목으로 표시되어 있다.",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "GS 인증 적용 기술소명자료",
        "detail": "GS 인증서, 시험결과서, 저작권 등록증(구 프로그램등록증), 저작권등록 SW 프로그램 등록부(접수마감일 기준 최근 3개월 이내). GS 적용 제품은 품질소명자료 제출을 생략할 수 있다(규정 제6조 제2항).",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "제품 서류",
        "detail": "신청모델(규격)내역, 제품설명서, 구성대비표 또는 신청제품 특허적용확인서, 제품규격서(별지 제1호의 7), 기술·성능 비교표, 약정서·기술적용확인표, 제출서류 자가점검표 등. 필수 제출과 해당 시 제출의 구분은 별표 1 원문에서 확인한다.",
        "kind": "official"
      },
      {
        "id": "document-4",
        "name": "외국산 부품·직접생산 관련 서류",
        "detail": "외국산 부품 사용 관련 확약서(별지 제1호의 14), 직접생산확약서, 우수제품 직접생산 제조공정표(별지 제1호의 17). 외국산 부품의 직접재료비 비율이 50%를 초과하면 신청대상에서 제외되며, 예외 신청 절차가 별도로 있다.",
        "kind": "official"
      },
      {
        "id": "document-5",
        "name": "해당 시 제출 서류",
        "detail": "신인도 심사서 증빙, 해외 진출실적 증빙, 인공지능 제품·서비스 확인서(AI기술 분야로 신청하는 경우), 관련 법령상 의무 인증·등록 서류와 자가확인서, 기술이력서.",
        "kind": "official"
      },
      {
        "id": "document-6",
        "name": "GS 인증 취득 선행",
        "detail": "GS 인증과 저작권 등록이 신청 전에 유효해야 한다. GS 인증 절차는 별도 가이드를 따른다.",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "신청 수수료와 심사 소요 기간은 확인한 조달청 안내 페이지와 규정 본문에 기재가 없다. GS 인증 등 선행 인증 비용은 각 인증기관 기준이다.",
      "신청할 수 없는 경우가 규정에 있다: 신용평가 경영상태 '부적합', 입찰참가자격 제한 중, 동일 세부품명번호(10자리)에서 기존 우수제품 기술이 적용된 제품, 1차 심사에서 5회 탈락한 기술이 적용된 제품 등.",
      "신청대상은 경쟁입찰참가자격등록증에 제조물품으로 등록된 제품이며 물품식별번호가 필요하다(규정 제4조). 소프트웨어 제품에 이 요건과 직접생산 확인이 실제로 어떻게 적용되는지는 공식 자료에서 확인되지 않음 · 조달청 우수제품과 문의 필요.",
      "소프트웨어와 하드웨어로 구성된 물품인데 하드웨어 품질소명자료를 내지 않으면 반려된다(별표 1 비고).",
      "GS 인증 적용기술의 1차 심사는 심사위원 2/3 이상이 '적합'으로 평가해야 통과한다(일반 제품은 70점 이상).",
      "심사위원 사전접촉이 확인되면 지정되지 않을 수 있다(규정 제15조).",
      "내용은 조달청고시 제2026-49호(2026년 10월 일부개정) 규정과 조달청 안내 페이지 기준이다. 연도별 지정계획 공고가 우선 적용되므로 신청 전 해당 공고를 확인해야 한다."
    ],
    "sources": [
      {
        "title": "조달청 우수제품 지정제도 안내",
        "url": "https://pps.go.kr/kor/content.do?key=00297"
      },
      {
        "title": "우수조달물품 지정·관리 규정 전문 PDF (조달청고시 제2026-49호, 국가법령정보센터)",
        "url": "https://www.law.go.kr/LSW/flDownload.do?flSeq=170625367"
      },
      {
        "title": "우수조달물품 지정·관리 규정 (국가법령정보센터 행정규칙)",
        "url": "https://law.go.kr/%ED%96%89%EC%A0%95%EA%B7%9C%EC%B9%99/%EC%9A%B0%EC%88%98%EC%A1%B0%EB%8B%AC%EB%AC%BC%ED%92%88%EC%A7%80%EC%A0%95%EA%B4%80%EB%A6%AC%EA%B7%9C%EC%A0%95"
      },
      {
        "title": "2024년 우수조달물품 지정계획 공고 (참고용 과거 공고)",
        "url": "https://www.pps.go.kr/kor/bbs/view.do;jsessionid=E8gycoVhPjY4UN_NViQVaWMphyIyE6zpm5fBED-6q6njw7-5_YVD!-72238390?key=00634&bbsSn=2401190018"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "매년 말 공고 · 연 4회 내외",
      "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "validity": "지정일부터 3년 · 최대 3년 연장"
    }
  },
  {
    "id": "performance-cert",
    "name": "성능인증(EPC, 중소기업 기술개발제품 성능인증)",
    "scope": "product",
    "category": "procurement",
    "issuer": "중소벤처기업부(전문기관: 한국중소벤처기업유통원 성능인증팀, 신청은 공공구매종합정보망 SMPP)",
    "summary": "중소기업이 개발한 기술개발제품의 성능을 확인해 중소벤처기업부가 인증서를 발급하는 제도로, 인증 제품은 판로지원법에 따른 우선구매와 공공기관 수의계약 지원을 받는다. 신청대상은 특허·NEP·GS 1등급 등 13개 제품 유형으로 정해져 있다.",
    "relevance": "먼저 소프트웨어 대상 여부: 확인한 SMPP 안내와 유통원 페이지에는 소프트웨어를 제외한다는 문구가 없고, 신청대상 13개 유형 중 하나가 소프트웨어 진흥법에 따른 품질인증제품(GS) 1등급이다. 따라서 GS 1등급 등 해당 유형의 근거를 갖춘 중소기업의 소프트웨어는 제도상 신청 대상 유형에 들 수 있다. 다만 시험성적서(KOLAS)·공장심사·성능검사가 소프트웨어에 어떻게 적용되는지는 공식 자료에서 확인되지 않음 · 유통원 성능인증팀 문의 필요하며, 인증 가능 여부를 단정할 수 없다. 참고로 NEP·NET(국가기술표준원) 안내 페이지에는 소프트웨어 포함 여부가 명시되어 있지 않다.",
    "intake": "공고 차수제로 접수한다. 2026년 1차는 3월 16~27일, 2차는 5월 18~29일(bizinfo 공고 기준)이었다. 3차 공고(중소벤처기업부 공고 제2026-435호, 2026.07.13 등록)와 1차 공고(제2026-83호, 2026.03.13 등록)는 중소벤처기업부 게시 페이지에서 신청기간 항목이 비어 있어 이번 조사에서 확인하지 못했고, 4차 공고와 2027년 일정도 확인하지 못했다.",
    "application": "공공구매종합정보망(www.smpp.go.kr)에 중소기업 회원으로 가입한 뒤 나의업무 > 성능인증 > 성능인증 신청에서 정보를 등록하고 서류를 제출한다. 문의는 SMPP 1533-0092(내선 2번), 한국중소벤처기업유통원 성능인증팀 02-6678-9181~6.",
    "fee": "기본 수수료 770,000원(부가세 포함): 1차 539,000원 + 2차 231,000원(2차는 공장심사 대상 기업만 납부). 일반기업 세부 심사비는 적합성심사 539,000원, 공장심사 115,500원, 성능검사 115,500원이다. 창업기업이면서 소기업 또는 소상공인이면 20% 할인(431,200원, 92,400원, 92,400원), 동일 공장에서 생산하는 2개 이상 제품을 동시 신청하면 20% 감면된다.",
    "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "validity": "발급일로부터 4년이며 1회에 한해 최대 4년까지 연장할 수 있다. 연장 신청은 인증 만료 120일 전부터 60일 전까지 가능하다.",
    "steps": [
      "접수 공고(차수별)를 확인하고 SMPP에 중소기업 회원으로 가입한다.",
      "온라인 신청과 요건 검토(보완기한 5일).",
      "1차 수수료를 납부한다.",
      "공개검증(14일간 공개 후 이해관계자 의견 수렴).",
      "적합성심사(위원 7인 이내, 평균 70점 이상 시 적합).",
      "공공기관 규격확인(최대 3개 기관 문의, 최대 2회).",
      "공장심사 대상 기업은 2차 수수료를 납부하고 공장심사(65점 이상 적합)와 성능검사를 받는다.",
      "인증서를 발급받는다."
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "제품 설명서",
        "detail": "SMPP 온라인 신청 시 등록하는 필수 서류.",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "시험성적서",
        "detail": "KOLAS 마크가 있는 성적서로 최초 발급일 기준 3년 이내인 것이 필수 서류로 안내되어 있다. 소프트웨어 제품에 적용되는 방식은 공식 자료에서 확인되지 않음.",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "신청근거서류",
        "detail": "13개 신청대상 유형 중 해당 유형을 증명하는 서류(예: GS 1등급 인증서). 경우에 따라 법인등기부등본, 사업자등록증 등 추가 서류가 필요하다.",
        "kind": "official"
      },
      {
        "id": "document-4",
        "name": "중소기업 해당 여부 확인",
        "detail": "신청자격은 중소기업기본법 제2조에 따른 중소기업이다. 확인서류 종류는 공고 원문을 확인한다.",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "신청자격은 중소기업기본법상 중소기업으로 한정된다. 중견기업은 해당하지 않는다.",
      "신청대상 13개 유형: 국가연구개발사업 완료 판정 기술 적용 제품, 특허·실용신안 사업화 제품, 우수재활용(GR), 품질인증제품(GS) 1등급, 조달청장 지정 우수조달제품, 환경표지, 신제품(NEP), 신기술(NET) 이용 제품, 녹색기술인증 적용 제품, 공공기관 개발선정품, 성과공유 기술개발과제 성공 제품, 국방부 선정 우수상용품, 상생협력제품.",
      "이미 발급된 성능인증서와 같은 적용 기술·규격·호칭을 쓰는 제품 등은 신청할 수 없다.",
      "수수료 금액은 SMPP 성능인증 안내 페이지 기준이며 부가세 포함이다. 시험성적서 발급 비용이 이 수수료에 포함되는지는 공식 자료에서 확인되지 않음 · 기관 견적 필요.",
      "한국기술시험원(KTC) 안내에는 유효기간 3년으로 적힌 오래된 자료가 있으나, SMPP 공식 안내는 4년(1회 최대 4년 연장)이다.",
      "우수조달물품 신청에서 GS 적용 제품은 품질소명자료 제출을 생략할 수 있으므로(규정 제6조), 우수조달 경로만을 위해 성능인증이 필요한지는 공식 자료에서 확인되지 않음.",
      "공고 본문(별첨 '성능인증 신청 시 필수 확인사항')은 첨부파일에 있어 이번 조사에서 열람하지 못했다. 신청 전 해당 차수 첨부파일을 확인해야 한다."
    ],
    "sources": [
      {
        "title": "공공구매종합정보망 성능인증 제도 안내",
        "url": "https://www.smpp.go.kr/cst/smppInf/SelectMpeD.do"
      },
      {
        "title": "2026년 1차 성능인증(EPC) 신규신청 접수 공고 (bizinfo)",
        "url": "https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000119492"
      },
      {
        "title": "2026년 2차 성능인증(EPC) 신규신청 접수 공고 (bizinfo)",
        "url": "https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000122106"
      },
      {
        "title": "2026년 성능인증(EPC) 신규신청 접수 공고(제3차) 중소벤처기업부",
        "url": "https://mss.go.kr/site/smba/ex/bbs/View.do?cbIdx=310&bcIdx=1069756"
      },
      {
        "title": "2026년 성능인증(EPC) 신규신청 접수 공고(제1차) 중소벤처기업부",
        "url": "https://www.mss.go.kr/site/smba/ex/bbs/View.do?cbIdx=310&bcIdx=1066234"
      },
      {
        "title": "한국중소벤처기업유통원 성능인증 안내",
        "url": "https://kodma.or.kr/content.do?key=2410020021"
      },
      {
        "title": "국가기술표준원 신제품(NEP) 인증 안내",
        "url": "https://www.kats.go.kr/content.do?cmsid=67"
      },
      {
        "title": "국가기술표준원 신기술(NET) 인증 안내",
        "url": "https://www.kats.go.kr/content.do?cmsid=68"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "연 수회 차수 공고(2026년 1·2차 확인)",
      "fee": "기본 770,000원(부가세 포함·SMPP 안내)",
      "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "validity": "발급일부터 4년 · 1회 연장 가능"
    }
  },
  {
    "id": "innovation-product",
    "name": "혁신제품 지정(조달청 혁신시제품·혁신장터)",
    "scope": "product",
    "category": "procurement",
    "issuer": "조달청(혁신공공구매과), 공공혁신조달플랫폼(혁신장터)",
    "summary": "상용화 이전 단계의 혁신 제품·서비스를 조달청이 평가해 혁신시제품(혁신제품 유형 2)으로 지정하고, 지정 후 공공기관이 혁신장터에서 수의계약 등으로 구매·시범사용할 수 있게 하는 제도다. 공급자제안형, 수요자제안형, 스카우터 추천제품, 공공수요 숙성지원 경로가 있다.",
    "relevance": "지정 대상은 핵심기술이 기술개발단계(TRL) 7~9에 이른 상용화 이전 단계의 솔루션이며, 최대 1년의 시범사용 기간 내 기술혁신 성능을 확인할 수 있어야 한다고 안내되어 있다. 이미 판매 중인 제품이 이 요건에 해당하는지, 소프트웨어 분야가 각 차수 공고에서 지정분야에 드는지는 공고 원문과 조달청 문의로 확인해야 하며, 지정 가능 여부를 단정할 수 없다.",
    "intake": "혁신장터에 차수별 공고가 올라온다. 2026-12-09 기준 혁신장터 공고 목록에서 '2027년도 혁신시제품 지정 공고(공급자제안형 1차)'가 2026-12-02~2026-12-18 진행 중으로 표시된다. 같은 목록에 '2026년 혁신제품 스카우터 추천제품 지정신청 공고(추가)'(2026-12-01~12-31)와 수요자제안형(기관·국민) 6차(2026-11-02~12-31)도 진행 중이다. 2026년 공급자제안형 4차는 2026-08-31~09-18로 마감되었다. 신청 마감일 오후 6시 이후에는 등록할 수 없다.",
    "application": "공공혁신조달플랫폼(혁신장터, ppi.g2b.go.kr)에서 온라인으로만 신청한다. 사전에 나라장터 입찰참가자격 등록과 목록정보시스템 세부물품 제조등록(통합 세부품명)을 해두어야 하며, 물품식별번호 등록이 원칙이다. 문의는 조달청 혁신공공구매과(042-724-7530, 검색 결과 기준).",
    "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "validity": "지정일로부터 3년이다. 지정 제품에 적용된 특허의 실시 기간이나 규제특례 기간이 정해져 있으면 그 기간까지가 지정기간이다. 지정 후 3년간 수의계약이 가능하다.",
    "steps": [
      "혁신장터 공고에서 해당 차수의 지정분야·신청 방식(공급자제안형, 수요자제안형 등)을 확인한다.",
      "나라장터 입찰참가자격 등록, 목록정보시스템 세부물품 제조등록, 물품식별번호 등록을 마친다.",
      "공급자제안형은 마감일 전에 혁신장터에서 온라인으로 신청한다.",
      "사전 서류 검토를 받는다.",
      "혁신성평가(공공성·혁신성)를 받는다(일부 면제 경우 있음).",
      "추가 서류를 제출한다.",
      "계약심사협의회 검토 후 조달정책심의위원회 또는 공공수요 발굴위원회에서 지정을 결정한다.",
      "지정 후 혁신장터에 등록되며, 수요기관의 직접구매 또는 조달청 시범구매사업 신청으로 이어진다."
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "나라장터 입찰참가자격 등록",
        "detail": "신청 전 준비 사항으로 안내되어 있다.",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "목록정보시스템 세부물품 제조등록 및 물품식별번호",
        "detail": "여러 품목으로 구성된 제품은 하나의 통합 세부품명으로 등록한다. 미등록 업체도 신청은 가능하나 평가 이후 절차 진행이 어렵다고 안내되어 있다.",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "인허가·등록·법정 의무인증 서류",
        "detail": "관련 법령상 필요한 경우 충족 증빙이 요구된다고 안내되어 있다.",
        "kind": "official"
      },
      {
        "id": "document-4",
        "name": "신청서·제안서·추가서류 양식",
        "detail": "차수별 공고에 첨부된다. 양식 목록은 공식 자료에서 확인되지 않음(공고 첨부파일 미열람).",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "신청 수수료·지정 비용은 확인한 조달청·혁신장터 안내 페이지에 기재가 없다. 시범구매의 구매비용은 조달청 예산이며 수요기관은 구매비용을 부담하지 않는다고 안내되어 있다.",
      "2027년도 공급자제안형 1차 공고의 원문(신청자격, 지정분야, 서식)은 이번 조사에서 열람하지 못했다. 마감이 2026-12-18이므로 공고 원문을 직접 확인해야 한다.",
      "지정 대상은 상용화 이전 단계(TRL 7~9)이며 시범사용 기간 내 성능 확인이 가능해야 한다. 공고가 정한 분야와 맞는지 확인이 필요하다.",
      "시범구매에서 성공 판정을 받은 혁신제품은 우수조달물품 신청 자격과 심사 특례(조달청 안내 페이지: 평가위원 2/3 찬성 시 합격)가 부여된다. 우수조달물품 규정도 판정일로부터 3년이 지나지 않은 혁신제품을 신청대상으로 정한다.",
      "혁신제품(유형 1)은 각 부처가 R&D 결과물 등에서 선정하는 별도 경로이며, 조달청 혁신시제품(유형 2)과 구분된다.",
      "혁신장터 접속 시 인코딩 문제로 메인 페이지는 읽지 못했다. 공고 목록과 안내 페이지 기준으로 정리했다."
    ],
    "sources": [
      {
        "title": "조달청 혁신제품 지정 안내",
        "url": "https://pps.go.kr/kor/content.do?key=00648"
      },
      {
        "title": "공공혁신조달플랫폼(혁신제품 지정 안내·공고 목록은 사이트 메뉴에서 확인)",
        "url": "https://ppi.g2b.go.kr/"
      },
      {
        "title": "우수조달물품 지정·관리 규정 PDF (혁신제품 연계 조항 확인용)",
        "url": "https://www.law.go.kr/LSW/flDownload.do?flSeq=170625367"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "공급자제안형 1차 12/2~12/18 접수 중",
      "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "validity": "지정일부터 3년 · 3년간 수의계약"
    }
  },
  {
    "id": "sw-dev-security",
    "name": "소프트웨어 개발보안(시큐어코딩)·보안약점 진단 및 SW 공급망 보안(SBOM) 요구사항 (인증 아님)",
    "scope": "service",
    "category": "procurement",
    "issuer": "행정안전부(개발보안·보안약점 진단), 한국인터넷진흥원 KISA(가이드 게시), 과학기술정보통신부·국가정보원(SW 공급망 보안 가이드라인·로드맵)",
    "summary": "인증이나 등록 제도가 아니라, 공공 정보시스템 구축 사업에서 소프트웨어에 보안약점이 없도록 개발하고 진단하도록 하는 가이드·지침 기반 요구사항이다. SW 공급망 보안(SBOM)은 2024년 가이드라인 1.0과 2026년 6월 로드맵이 발표된 단계이며, 확인한 정부 발표문에서는 공공 정보시스템 SBOM 제출을 의무로 정했다는 문장을 찾지 못했다.",
    "relevance": "공공기관 구축·납품 사업의 제안요청서에서 개발보안(보안약점 진단)이나 SBOM 관련 요구가 붙을 수 있는 영역이다. 발주 사업별 조건이므로 Trust Gateway가 어떤 요구에 해당하는지는 사업마다 제안요청서로 확인해야 하며, 충족 여부를 단정할 수 없다.",
    "intake": "접수 절차 없음. 공공기관 발주 사업의 제안요청서·계약조건에 따라 진단·제출 시점이 정해진다.",
    "application": "신청처 없음(인증 아님). 참고 가이드는 KISA 누리집 가이드라인 게시판(소프트웨어 개발 보안 가이드, 소프트웨어 보안약점 진단가이드, SW 공급망 보안 강화 로드맵)과 행정안전부 누리집에서 내려받는다.",
    "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
    "validity": "인증서 유효기간 없음(인증 아님). 가이드는 개정판 기준으로 적용된다: KISA 게시 개발보안 가이드는 2021.12.29판, 보안약점 진단가이드는 2021년판이다.",
    "steps": [
      "대상 공공 사업의 제안요청서에서 개발보안·보안약점 진단·SBOM 관련 요구 여부와 시점을 확인한다.",
      "행정안전부·KISA의 소프트웨어 개발 보안 가이드와 보안약점 진단가이드의 진단 항목을 확인한다.",
      "발주기관이 요구하는 보안약점 진단 방식(감리·진단원 수행 등)과 진단도구 요건을 확인한다. 조문 원문은 확인하지 못했으므로 사업별로 확인한다.",
      "SBOM 관련 요구가 있으면 SW 공급망 보안 가이드라인 1.0(SBOM 유효성 검증, 구성요소 관리)을 기준으로 대응 범위를 정한다.",
      "2026년 6월 로드맵의 후속 시행 계획이 공식 문서로 공개되는지 확인한다."
    ],
    "documents": [
      {
        "id": "document-1",
        "name": "소프트웨어 개발 보안 가이드",
        "detail": "KISA 가이드라인 게시판, 2021-11-29 게시(파일 2021.12.29판, 공공누리 출처표시 조건).",
        "kind": "official"
      },
      {
        "id": "document-2",
        "name": "소프트웨어 보안약점 진단가이드",
        "detail": "KISA 게시 2021-11-30(2021판). 행정안전부는 2019.6. 개정판 안내에서 개발 생명주기 각 단계의 보안활동 점검용이라고 설명한다.",
        "kind": "official"
      },
      {
        "id": "document-3",
        "name": "SW 공급망 보안 가이드라인 1.0",
        "detail": "2024.05.13 과기정통부·국가정보원·디지털플랫폼정부위원회 발표. SBOM 유효성 검증, 구성요소 관리, SBOM 기반 공급망 보안 관리 방안을 담는다.",
        "kind": "official"
      },
      {
        "id": "document-4",
        "name": "SW 공급망 보안 강화 로드맵(2026.06.)",
        "detail": "KISA 게시 2026-06-24, 첨부 PDF. 이번 조사에서 PDF 본문은 열람하지 못했다.",
        "kind": "official"
      },
      {
        "id": "document-5",
        "name": "자체 점검 결과·구성요소 목록 정리",
        "detail": "발주기관이 요구할 경우를 대비해 보안약점 점검 결과와 오픈소스·라이브러리 구성요소 목록을 정리해 두는 내부 준비 항목이다. 공식 서식이 아니다.",
        "kind": "preparation"
      }
    ],
    "cautions": [
      "인증이 아니다. 인증서나 지정서가 발급되지 않으며, 요구 여부와 범위는 발주 사업의 제안요청서에 따른다.",
      "행정안전부 정보시스템 구축·운영 지침에 개발보안 원칙과 보안약점 진단 근거가 있다는 점은 검색 결과 요약으로만 확인했고, 조문 원문(적용 대상 사업 규모, 진단 방식)은 열람하지 못했다. 국가법령정보센터 본문 확인이 필요하다. 확인된 것은 2019년 지침 개정 안내에서 개발보안 이행점검·업무 위탁 근거를 명시했다는 내용과 국가법령정보센터의 지침 표시(행정안전부고시 제2025-1호, 2025.1.2. 시행)다.",
      "2024년 가이드라인 1.0 발표 당시 정부는 공공 SBOM을 디지털플랫폼정부 주요 시스템 구축에 시범 적용하고 제도화는 점진적으로 준비한다고 밝혔다. 의무화 발표는 아니다.",
      "2026년 6월 24일 정책뉴스(과기정통부·국가정보원)는 로드맵의 3대 전략으로 SBOM 활용 관리 모델 확산, 공공납품 정보통신제품의 안보위해 여부 검증, 보안적합성 제도 대상 제품 확대를 소개한다. 공공 정보시스템 SBOM 제출 의무와 시행 시기는 이 정책뉴스에 없다.",
      "언론 보도(뉴시스, 2026-06-24)는 로드맵에 따라 2027년 공공 정보화사업 보안 요구사항에 SBOM 제출과 취약점 대응 절차를 넣는다고 전했다. 이는 공식 로드맵 PDF 원문으로 확인하지 못한 2차 자료이므로 사실로 단정하지 말고 로드맵 PDF 원문을 확인해야 한다.",
      "KISA의 개발보안·진단 가이드는 2021년판이 게시되어 있다. 더 최신 개정판이 있는지는 확인하지 못했다."
    ],
    "sources": [
      {
        "title": "KISA 소프트웨어 개발 보안 가이드",
        "url": "https://www.kisa.or.kr/2060204/form?postSeq=5&page=1"
      },
      {
        "title": "KISA 소프트웨어 보안약점 진단가이드",
        "url": "https://www.kisa.or.kr/2060204/form?postSeq=9&page=1"
      },
      {
        "title": "행정안전부 소프트웨어 보안약점 진단 가이드(2019.6. 개정)",
        "url": "https://www.mois.go.kr/frt/bbs/type001/commonSelectBoardArticle.do?bbsId=BBSMSTR_000000000012&nttId=73813"
      },
      {
        "title": "행정안전부 정보시스템 구축·운영 지침 일부 개정 안내(2019.08.22)",
        "url": "https://www.mois.go.kr/frt/bbs/type001/commonSelectBoardArticle.do?bbsId=BBSMSTR_000000000045&nttId=72530"
      },
      {
        "title": "행정기관 및 공공기관 정보시스템 구축·운영 지침 (국가법령정보센터, 본문 미열람)",
        "url": "https://www.law.go.kr/%ED%96%89%EC%A0%95%EA%B7%9C%EC%B9%99/%ED%96%89%EC%A0%95%EA%B8%B0%EA%B4%80%EB%B0%8F%EA%B3%B5%EA%B3%B5%EA%B8%B0%EA%B4%80%EC%A0%95%EB%B3%B4%EC%8B%9C%EC%8A%A4%ED%85%9C%EA%B5%AC%EC%B6%95%C2%B7%EC%9A%B4%EC%98%81%EC%A7%80%EC%B9%A8"
      },
      {
        "title": "정책브리핑: SW 공급망 보안 강화 가이드라인 1.0 발표 (2024.05.13)",
        "url": "https://www.korea.kr/news/policyNewsView.do?newsId=148929111"
      },
      {
        "title": "정책브리핑: 소프트웨어 공급망 보안 로드맵 마련 (2026.06.24)",
        "url": "https://www.korea.kr/news/policyNewsView.do?newsId=148967046"
      },
      {
        "title": "KISA SW 공급망 보안 강화 로드맵 발표(2026.06.) 게시글",
        "url": "https://www.kisa.or.kr/2060204/form?postSeq=24&page=1"
      },
      {
        "title": "참고용 언론 보도(공식 자료 아님): 뉴시스 2026-06-24",
        "url": "https://www.newsis.com/view/NISX20260624_0003682005"
      }
    ],
    "checkedAt": "2026-12-09",
    "brief": {
      "intake": "접수 없음 · 사업별 요구사항",
      "fee": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "timing": "공식 자료에서 확인되지 않음 · 기관 견적 필요",
      "validity": "인증 아님 · 유효기간 없음"
    }
  },
];

export const certificationSupports = [
  {
    id: "kisa-fasttrack-fee-new-2026",
    title: "2026년 정보보호제품 신속확인제 수수료 지원",
    url: "https://www.kisa.or.kr/401/form?lang_type=KO&page=12&postSeq=3614",
    deadline: "2026-12-10",
    deadlineText: "신청 및 신속확인 심의 완료 2026-12-10, 예산 소진 시 종료",
    support: "보안점검 수수료75%, 제품당 최대1000만원, VAT제외",
    conditions:
      "국내 중소기업의 국산 신규 제품, 기간 내 신속확인서 발급 또는 심의 통과 · 기간 내 심의 통과 후 신속확인 완료 제품에 선착순 선정·지원금 지급, 계약상 보안점검 수수료 산정",
    caution:
      "집계 사이트12/4와 공식 본문12/10 상충: 공식 본문 우선. 단순히 마감 전에 신규 신청서를 제출하는 것만으로 지원되는 사업은 아닙니다.",
    status: "conditional",
    checkedAt: "2026-12-09",
  },
  {
    id: "kisa-iot-test-fee-2026",
    title: "2026년 IoT 보안인증 인증시험 수수료 지원",
    url: "https://www.kisa.or.kr/401/form?lang_type=KO&page=2&postSeq=3594",
    deadline: null,
    deadlineText:
      "신청11월말까지·심의/발급12월초까지, 예산 소진 시 조기종료 및 연장 가능 문구",
    support:
      "시험수수료80% 지원, 라이트480만원·베이직1040만원·스탠다드1600만원 안내",
    conditions:
      "중소기업의 최초시험 IoT 제품 및 연동 모바일 앱, 인증 발급 제품 · 인증 발급 제품에 시험대행기관을 통해 지원",
    caution: "당사 적격·추가 연장·잔여예산은 미확인입니다.",
    status: "past",
    checkedAt: "2026-12-09",
  },
  {
    id: "kisa-performance-test-third-2026",
    title: "2026년 정보보호제품 성능평가 지원 3차 추가연장",
    url: "https://www.kisa.kr/401/form?lang_type=KO&page=&postSeq=3749",
    deadline: "2026-10-08",
    deadlineText: "10/8 18시 신청·12/4 이전 심의 완료",
    support: "성능평가·컨설팅75%, 제품당 최대1000만원",
    conditions:
      "국내 본사 정보보호제품 개발기업, 대상17종 제품군·선정/발급 조건 · 심의 통과·확인서 발급 후 평가기관 수수료 지급",
    caution: "당사 적격·추가 연장·잔여예산은 미확인입니다.",
    status: "past",
    checkedAt: "2026-12-09",
  },
  {
    id: "pipc-simple-isms-p-2024",
    title: "중소기업 ISMS-P·ISMS 간편인증 수수료 인하",
    url: "https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&mCode=C020010000&nttId=10379",
    deadline: null,
    deadlineText: "상시 제도(2024-07-24 시행) · 2026~2027년 적용 여부는 심사기관 확인",
    support: "인증 수수료 인하: ISMS-P 1,000~1,800만원에서 600~1,100만원(약 40% 절감), ISMS 800~1,400만원에서 400~700만원",
    conditions: "ICT서비스 매출 300억원 미만 중소기업, 또는 300억원 이상이나 주요 정보통신설비를 보유하지 않고 웹호스팅·클라우드를 이용하는 중기업. 대형 정보서비스 제공자, 데이터센터 사업자, 금융회사, 가상자산사업자 등은 제외. 보조금 신청이 아닌 인증 기준·수수료 특례.",
    caution: "당사 적격·현재 적용 금액은 미확인입니다. 2027년 ISMS-P 개편안과 함께 바뀔 수 있습니다.",
    status: "conditional",
    checkedAt: "2026-12-09",
  },
] as const;
