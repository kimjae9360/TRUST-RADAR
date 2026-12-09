export type CertificationGuide = {
  id: string;
  name: string;
  scope: "registration" | "product" | "service" | "organization";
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
};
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
    scope: "product",
    issuer: "TTA · KTL 등 지정 시험인증기관",
    summary:
      "소프트웨어 품질 인증. 보안 인증·입찰참가 자격·공공 도입 검증과 각각 구분합니다.",
    relevance:
      "신청 검토 대상. 인증 보유·적격·취득을 확인한 것은 아님. 설치형 제품의 GS 요구·품질증빙 필요를 실제 공고에서 확인합니다.",
    intake: "개별 접수·시험 일정 협의 · 즉시 시험 착수·고정 완료일 보장 아님",
    application:
      "TTA 고객서비스포털 시험신청(기업 공인증서 회원가입 안내). KTL은 gs@ktl.re.kr 이메일/방문. TTA 마포 문의 sqsc@tta.or.kr · 02-2132-4040, KTL 02-860-1235.",
    fee: "제품별 견적·별도 비용. 중소기업 등 할인은 증빙·기관별 확인. 공통 비율·무료 보장 없음",
    timing:
      "TTA 평균 대기 10~15일은 총 인증기간이 아닙니다. KTL 배정 후 평가 약 3~5주 안내도 보완·대기·심의에 따라 달라집니다.",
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
    ],
    checkedAt: "2026-12-09",
  },
  {
    id: "security-function",
    name: "보안기능 확인서",
    scope: "product",
    issuer: "지정 시험·평가기관 / IT보안인증사무국 등",
    summary: "제품 · 공공 설치형 제품의 도입 경로 우선 검토",
    relevance:
      "Trust Gateway의 실제 보안기능·배포형태·제품 유형과 해당 국가용 요구사항을 시험기관에 먼저 확인한다. ZTNA라는 명칭만으로 적용 유형이나 취득 자격을 확정하지 않는다.",
    intake:
      "시험기관에 제품 범위 사전검토 후 시험 신청. 공개 페이지에 연간 모집 마감은 없으나 현재 상시 접수·시험 착수 가능 여부는 별도 확인 필요.",
    application:
      "공식 안내·양식 및 최신 접수 창구를 확인한 후 기관에 신청합니다. 제품 유형·요구사항 확인 필요",
    fee: "무료 인증으로 표시하지 않는다. 제품·기능·시험범위 견적 필요, 현재 확정 금액 미확인.",
    timing:
      "사전 검토·평가 범위·기관 배정·보완에 따라 협의합니다. 당사 확정 착수일·발급일은 미확인입니다.",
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
    ],
    checkedAt: "2026-12-09",
  },
  {
    id: "cc",
    name: "국내용 CC 평가·인증",
    scope: "product",
    issuer: "지정 시험·평가기관 / IT보안인증사무국 등",
    summary: "제품 · 발주 규격·도입 제품군이 요구할 때",
    relevance:
      "평가기관과 제품 유형·TOE 경계·보증등급·국가용 요구사항을 정한다. 국내용과 국제용을 구분하고 제로트러스트 제품 전반에 일괄 필수라고 하지 않는다.",
    intake:
      "지정 평가기관에 평가 신청·사전검토·계약 후 수행하며 인증기관은 IT보안인증사무국. 연간 모집 공모가 아닌 기관 평가 절차지만 현재 접수·착수일은 협의가 필요하다.",
    application:
      "공식 안내·양식 및 최신 접수 창구를 확인한 후 기관에 신청합니다. 도입군·보증등급 협의 필요",
    fee: "평가기관 계약·견적 대상. 등급·범위·공수·보완에 따라 달라지므로 임의의 총액·무료 여부를 표시하지 않는다.",
    timing:
      "사전 검토·평가 범위·기관 배정·보완에 따라 협의합니다. 당사 확정 착수일·발급일은 미확인입니다.",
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
    ],
    checkedAt: "2026-12-09",
  },
  {
    id: "csap",
    name: "클라우드서비스 보안인증(CSAP)",
    scope: "service",
    issuer: "KISA·지정 심사기관",
    summary: "클라우드 서비스 · 공공 대상 SaaS 등 서비스로 제공할 때 검토",
    relevance:
      "설치형 소프트웨어 제품 인증이 아니라 운영하는 클라우드서비스 범위의 평가다. 인증 IaaS 사용만으로 당사 SaaS도 인증됐다고 표시하지 않는다.",
    intake:
      "KISA 공식 안내는 신청서·관련서류 메일 접수를 안내한다. 최신 서식·창구는 ISMS-P 누리집 자료실에서 확인. 이번 조회에서 해당 포털 접근이 실패하여 현재 접수 가능·양식 개정 상태는 미확인.",
    application:
      "공식 안내·양식 및 최신 접수 창구를 확인한 후 기관에 신청합니다. 최신 접수창구·전환 규정 확인 필요",
    fee: "서비스 유형·자산·범위에 따라 산정 후 계약. 지원은 별도 연도 공고·예산·조건 확인이며 자동 무료가 아니다. 당사 확정 견적 미확인.",
    timing:
      "사전 검토·평가 범위·기관 배정·보완에 따라 협의합니다. 당사 확정 착수일·발급일은 미확인입니다.",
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
    ],
    checkedAt: "2026-12-09",
  },
  {
    id: "isms-p",
    name: "ISMS / ISMS-P",
    scope: "organization",
    issuer: "KISA·지정 심사기관",
    summary:
      "조직의 관리체계·정해진 서비스 범위 · 의무 요건 또는 고객·운영 범위에 맞춰 검토",
    relevance:
      "조직의 정보보호·개인정보보호 관리체계 인증이다. Trust Gateway 제품 자체의 보안기능 인증을 대신하지 않는다. 당사 의무대상 여부는 매출·이용자·업종 등 사실 확인 전 확정하지 않는다.",
    intake:
      "최신 공지 우선 확인. 2026-11말 임시 이메일 접수 전환·12월 신청서 v2.6 관련 이차 자료가 있으나 이번 공식 누리집 접근이 실패했다. 온라인 신청 활성 또는 특정 이메일로 지금 접수 가능하다고 확정하지 않는다.",
    application:
      "공식 안내·양식 및 최신 접수 창구를 확인한 후 기관에 신청합니다. 최신 접수 방식 재확인 필요",
    fee: "범위·심사인력·기간에 따른 산정과 계약. 할인·간편인증은 요건·증빙이 필요하며 당사 적용·총액은 미확인.",
    timing:
      "사전 검토·평가 범위·기관 배정·보완에 따라 협의합니다. 관리체계 운영증적 최소 2개월 등 심사기관 기준을 먼저 확인합니다.",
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
    ],
    checkedAt: "2026-12-09",
  },
  {
    id: "fast-track",
    name: "정보보호제품 신속확인",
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
  },
  {
    id: "adoption",
    name: "도입기관 보안적합성 검증",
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
  },
  {
    id: "g2b",
    name: "나라장터 입찰참가자격 등록",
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
  },
  {
    id: "sw-business",
    name: "SW사업자 일반현황 관리확인서",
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
  },
  {
    id: "sme",
    name: "중소기업 확인서",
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
  },
  {
    id: "direct-production",
    name: "직접생산 확인",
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
  },
  {
    scope: "registration",
    checkedAt: "2026-12-09",
    id: "bid-documents",
    name: "공고별 참가·제출 서류 점검",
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
    id: "procurement-channels",
    name: "벤처나라·디지털서비스몰 판로",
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
] as const;
