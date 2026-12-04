export const financialProgramPattern =
  /IBK\s*창공|KDB\s*Next\s*ONE|(?:우리\s*)?디노랩|신한\s*퓨처스랩|Shinhan\s*Future|KB\s*스타터스|KB\s*Starters|KB\s*오픈이노베이션|하나\s*원큐\s*애자일랩|NH\s*(?:디지털\s*(?:Challenge\+?|챌린지\+?)|오픈비즈니스허브)|(?:DGB|iM)\s*피움랩|Start.?up\s*NEST|스타트업\s*네스트/i;
export const financialSearchTerms = [
  "KDB NextONE",
  "디노랩",
  "퓨처스랩",
  "KB스타터스",
  "애자일랩",
  "NH오픈비즈니스허브",
  "피움랩",
];
export const startupSupportSearchTerms = [
  "서울창업허브",
  "서울창업센터",
  "디캠프",
  "프론트원",
];
export function namedStartupSupport(title: string) {
  return (
    /서울창업(?:허브|센터)|디캠프|d[.\s-]?camp|프론트원/i.test(title) &&
    /입주|배치|보육|IR|투자|데모데이|오픈이노베이션/i.test(title) &&
    !/운영사|운영기관|주관기관|파트너스|용역|시공|공사|식품|바이오|의료|뷰티|관광|농업|어업/.test(
      title,
    )
  );
}
type Program = {
  name: string;
  area: string;
  url: string;
  sourceId?: string;
  focus: string;
  benefits?: string[];
  caution?: string;
};
export const programDirectory: Program[] = [
  {
    name: "서울 스타트업플러스",
    area: "입주·보육·협업",
    url: "https://www.startup-plus.kr/project",
    sourceId: "startup-support-programs",
    focus:
      "서울창업허브·창업센터의 입주, 보육, 오픈이노베이션 공고를 확인합니다.",
    benefits: ["공간·보육", "협업·IR"],
    caution:
      "제2핀테크랩 입주와 중복수혜·주소 이전 조건을 공고별로 확인합니다. 직접 사이트 API 연결이 아니라 기업마당 공개 공고 탐색입니다.",
  },
  {
    name: "디캠프",
    area: "배치·투자·성장지원",
    url: "https://dcamp.kr/program/dday_2",
    sourceId: "startup-support-programs",
    focus:
      "공식 배치·성장지원 모집을 추적하고, 디데이 행사는 실제 모집 공고와 구분합니다.",
    benefits: ["성장지원", "투자·네트워크"],
    caution:
      "차기 일정·선정·투자를 보장하지 않습니다. 공식 공고 확인이 필요하며 기업마당에 게시된 자료만 자동 탐색합니다.",
  },
  {
    name: "한국핀테크지원센터",
    area: "핀테크·금융",
    url: "https://fintech.or.kr/web/board/boardContentsList.do?board_id=3&menu_id=6300",
    sourceId: "fintech-programs",
    focus: "금융기술 사업화, 보안·클라우드, 테스트베드, 핀테크 큐브",
  },
  {
    name: "기업마당",
    area: "정부 지원사업",
    url: "https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do",
    sourceId: "bizinfo-public",
    focus: "중앙부처·지자체 사업화, 보안, R&D, 실증, 입주",
  },
  {
    name: "K-Startup",
    area: "창업·사업화",
    url: "https://www.k-startup.go.kr/",
    sourceId: "k-startup",
    focus: "초기·도약 창업패키지, 초격차, 민관협력, 입주",
  },
  {
    name: "KISA",
    area: "보안·실증",
    url: "https://www.kisa.or.kr/401",
    sourceId: "kisa",
    focus: "정보보호 산업, 제로트러스트, 보안 실증·지원",
  },
  {
    name: "NIPA",
    area: "ICT·사업화",
    url: "https://www.nipa.kr/",
    sourceId: "nipa",
    focus: "ICT·SW 사업화, 디지털 전환·해외진출 지원",
  },
  {
    name: "IITP",
    area: "정보통신 R&D",
    url: "https://www.iitp.kr/",
    sourceId: "iitp",
    focus: "정보보호·ICT 연구개발과 기술사업화",
  },
  {
    name: "IRIS",
    area: "국가 R&D",
    url: "https://www.iris.go.kr/",
    sourceId: "iris",
    focus: "범부처 연구개발 사업 공고·접수",
  },
  {
    name: "서울핀테크랩",
    area: "핀테크·입주",
    url: "https://seoulfintechlab.kr/",
    sourceId: "seoul-fintech",
    focus: "입주, 금융규제 샌드박스 상담, IR·해외진출",
  },
  {
    name: "IBK창공",
    area: "육성·입주",
    url: "https://ibkchanggong.com/scr/appl/applRecrtVw001.do",
    sourceId: "ibk",
    focus: "혁신기업 육성, 금융·투자 연계, 사무공간",
  },
  {
    name: "KDB NextONE",
    area: "금융권·입주·IR",
    url: "https://www.kdbnextone.kr/apply",
    sourceId: "bank-programs",
    focus:
      "산업은행 스타트업 보육·IR·사업연계. 14기 공고는 12월 18일 18시까지.",
    benefits: ["마포 Front1 입주 기회", "보육·IR 연계"],
    caution:
      "희망 기업 무상 입주이나 관리비 부담. 법인 7년 이내·중복 보육 제한은 공고 확인.",
  },
  {
    name: "우리 디노랩",
    area: "금융권·입주·협업",
    url: "https://www.woorifg.com/kor/pr/announcement/view.do?seq=183",
    sourceId: "bank-programs",
    focus:
      "2027 서울·부산·경남 모집은 12월 6일까지. 서울은 서울·경기 본사, 법인 7년 이내 등 요건 확인.",
    benefits: ["사업협력", "IR·네트워킹", "희망 기업 공간 제공"],
    caution:
      "공식 HWP 원문 확인. 센터별 공간·지역 조건이 다르며 비용·중복 입주 제한은 추가 확인.",
  },
  {
    name: "신한퓨처스랩",
    area: "금융권·보육·협업",
    url: "https://www.futureslab.kr/",
    sourceId: "bank-programs",
    focus:
      "신한금융그룹 오픈이노베이션·스타트업 육성. 데모데이 참관과 신규 선발을 구분.",
    benefits: ["금융권 협업", "육성·IR"],
    caution:
      "차기 모집일·공간 제공 여부는 회차별 원문 확인. 현재 직접 사이트 인증서 오류.",
  },
  {
    name: "KB스타터스",
    area: "금융권·사업협력",
    url: "https://www.kbfg.com/kbinnovationhub/starters/apply/apply_main",
    sourceId: "bank-programs",
    focus:
      "KB금융그룹 국내 스타트업 및 오픈이노베이션 프로그램. 현재 공식 모집 화면은 2026 모집 마감으로 표시.",
    benefits: ["그룹사 협업", "성장지원"],
    caution:
      "다음 회차 미발표. 12월 성과공유회 참석을 스타터스 선정으로 해석하지 않음.",
  },
  {
    name: "하나원큐 애자일랩",
    area: "금융권·육성",
    url: "https://www.kebhana.com/1QLab/apply/index.jsp",
    sourceId: "bank-programs",
    focus: "하나은행 스타트업 협력 프로그램의 후속 모집·지원 경로 확인.",
    caution:
      "기존 공식 안내 URL은 현재 요청 오류. 상시 접수·무료 공간 제공을 확정하지 않음.",
  },
  {
    name: "NH오픈비즈니스허브",
    area: "금융권·오픈이노베이션",
    url: "https://www.nhfngroup.com/user/indexSub.do?boardId=4998475&boardSeq=5830020&command=view&siteId=nhfngroup",
    sourceId: "bank-programs",
    focus:
      "NH농협은행 혁신기업 협업 프로그램. 과거 NH디지털Challenge+ 회차와 현재 모집을 구분.",
    caution:
      "확인한 2026 회차는 3월 모집 이력. 차기 접수·공간·지원 조건 미확인.",
  },
  {
    name: "iM·DGB 피움랩",
    area: "금융권·육성·협업",
    url: "https://openapi.imfngroup.com/fium-news",
    sourceId: "bank-programs",
    focus:
      "금융그룹과 협업할 핀테크·디지털 기업의 인큐베이터·오픈이노베이션 트랙 감시.",
    caution:
      "공간·지역·기수별 요건은 새 공고 확인. 과거 7기 공고를 현재 모집으로 세지 않음.",
  },
  {
    name: "금융위원회",
    area: "금융정책·혁신",
    url: "https://www.fsc.go.kr/",
    sourceId: "fsc",
    focus: "금융혁신·핀테크 지원 정책과 신규 사업 발표",
  },
  {
    name: "금융규제 샌드박스",
    area: "금융 실증",
    url: "https://sandbox.fintech.or.kr/",
    focus: "혁신금융서비스, 지정대리인, 위탁테스트 등 제도 확인",
  },
  {
    name: "TIPS",
    area: "민간투자·R&D",
    url: "https://www.jointips.or.kr/",
    focus: "운영사 투자·추천 및 기술창업 지원사업",
  },
];
export const nextProgramWatch = [
  {
    name: "코리아 핀테크 위크 · 차기 전시·IR 모집",
    phase: "차기 일정·모집 공고 확인",
    focus:
      "2026 행사는 종료되었습니다. 차기 회차 날짜나 전시 참가 모집이 공식 발표되기 전에는 신청 가능한 공고로 집계하지 않습니다.",
    url: "https://fintech.or.kr/web/board/boardContentsList.do?board_id=3&menu_id=6300",
    confirmed: false,
  },
  {
    name: "IBK창공 다음 회차",
    phase: "차기 공고 확인",
    focus:
      "기존 지원 결과는 지원 현황에서 관리. 다음 회차 모집일은 미확인으로 별도 추적하며, 과거 선발 일정을 새 모집일로 사용하지 않음.",
    url: "https://ibkchanggong.com/scr/appl/applRecrtVw001.do",
    confirmed: false,
  },
  {
    name: "KISA 제로트러스트 도입 시범사업",
    phase: "다음 회차 공고 추적",
    focus:
      "2026 회차 접수는 3월 10일 종료. 2027 모집일 미확인. 3~5개사 컨소시엄과 수요처 확보 요건은 차기 공고에서 재확인.",
    url: "https://www.kisa.or.kr/401/form?lang_type=KO&page=&postSeq=3601",
    confirmed: false,
  },
  {
    name: "핀테크 큐브",
    phase: "다음 수시모집·잔여 공간 확인",
    focus:
      "확인된 2026 수시모집은 9월 14일 마감. 다음 공고와 청년기업 요건, 기존 입주 지원과의 중복 조건을 확인.",
    url: "https://seoulfintechlab.kr/sub/project03.html?bsNo=721&page=4&type=view",
    confirmed: false,
  },
  {
    name: "제2서울핀테크랩 2027 신규 입주·멤버십",
    phase: "접수 종료 · 차기·연장 절차 구분",
    focus:
      "2027 신규 모집은 2026년 11월 2일 마감. 기존 입주기업의 연장평가는 별도 공고이므로 신규 지원과 구분.",
    url: "https://www.seoulfintechlab.kr/sub/project03.html?bsNo=726&type=view",
    confirmed: true,
  },
  {
    name: "금융 테스트베드 · 위탁테스트",
    phase: "차기 공고·적용 자격 추적",
    focus:
      "보안 솔루션 공급기업이 직접 신청 가능한지, 금융회사 협업 및 실증 구조가 필요한지 확인.",
    url: "https://sandbox.fintech.or.kr/",
    confirmed: false,
  },
  {
    name: "FIN:NECT · 핀테크 데모데이",
    phase: "다음 IR·투자 연계 모집 추적",
    focus:
      "투자유치·금융기관 협업 프로그램별 모집 대상과 회차 공고를 확인. 2027 모집 일정 미확인.",
    url: "https://finnect.fintech.or.kr/board/notice/list",
    confirmed: false,
  },
  {
    name: "TIPS · 기술창업 투자 연계",
    phase: "운영사·추천 요건 확인",
    focus:
      "직접 일반 공모와 운영사 투자·추천 경로를 구분. 지분·투자 요건 및 업력 기준은 현재 공고에서 확인.",
    url: "https://www.jointips.or.kr/",
    confirmed: false,
  },
] as const;
