import fs from "node:fs/promises";
import { createHash } from "node:crypto";
const base = "http://127.0.0.1:3000";
const read = async () => {
  const r = await fetch(base + "/api/workspace");
  if (!r.ok) throw new Error("Workspace " + r.status);
  const value = await r.json();
  if (!value.actor?.local || value.actor.role !== "admin")
    throw new Error("Loopback admin required");
  return value.state;
};
const post = async (data) => {
  const r = await fetch(base + "/api/workspace", {
    method: "POST",
    headers: { Origin: base, "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(60000),
  });
  if (!r.ok)
    throw new Error(
      "Update " + r.status + " " + (await r.text()).slice(0, 300),
    );
  await r.arrayBuffer();
};
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const before = await read();
await fs.writeFile(
  "data/research/2026-12-04-finance-workspace-before.json",
  JSON.stringify({ capturedAt: new Date().toISOString(), state: before }),
);
const schedule = (
  date,
  kind,
  label,
  sourceUrl,
  time,
  certainty = "confirmed",
) => ({ date, kind, label, sourceUrl, certainty, ...(time ? { time } : {}) });
const originalKdb =
  "https://www.kdbnextone.kr/file/download/apply/s14/20261116103520549_detail.pdf/(%EB%B6%99%EC%9E%842)%20KDB%20NextONE%2014%EA%B8%B0%20%EC%8A%A4%ED%83%80%ED%8A%B8%EC%97%85%20%EB%AA%A8%EC%A7%91%EA%B3%B5%EA%B3%A0%EB%AC%B8.pdf";
const woori = "https://www.woorifg.com/kor/pr/announcement/view.do?seq=183";
const wooriFile =
  "https://www.woorifg.com/cmm/fms/FileDown.do?fileId=FILE_000000000004724&fileSeq=0&saveFileNm=202611130450065750.hwp";
const drafts = [
  {
    title:
      "우리 디노랩 2027 서울센터 · 사무공간·협업 지원 · 12월 6일 신청 기한",
    url: woori,
    agency: "우리금융그룹",
    category: "opportunity",
    country: "KR",
    publishedAt: null,
    deadline: "2026-12-06",
    summary:
      "12월 4일 우리금융 공식 통합 모집 HWP 원본을 내려받아 확인했다. 2026년 11월 13일~12월 6일 접수, 서울·부산·경남 각 7개사 내외. 서울은 본사 서울·경기 소재 및 마감일 기준 법인 업력 7년 이내 등 조건이다. 서울 공간은 강남 패스트파이브 삼성2호점으로 2027년 1~12월 희망기업에 제공하며 비용·관리비 및 기존 입주지원 중복 제한은 추가 확인 필요. 그룹사 사업협력·IR 기회는 투자 확약이 아니다. 원문 신청 경로 https://bit.ly/4zls2tF 에서 서울 분야를 선택한다. 마감 시각은 원문 미표기로 임의 23:59를 쓰지 않는다. 서류결과 12월 15일, 서울 PT 12월 21일은 변경 가능한 일정안. 최종 12월 말은 정확한 날짜가 없어 달력에 배치하지 않았다.",
    eligibility:
      "서울·경기 본사, 법인 창업 7년 이내(개인사업자 제외). 당사 마포 주소는 지역 조건과 관련 있으나 법인설립등기·제외요건·중복 공간지원·구비서류 미확인으로 적격 확정 아님. 정확한 마감 시각과 양식은 신청 원문 확인.",
    documents: [
      {
        title: "2027 디노랩 서울·부산·경남 공식 통합 모집 HWP",
        url: wooriFile,
      },
    ],
    schedule: [
      schedule("2026-11-13", "application-open", "접수 시작", wooriFile),
      schedule("2026-12-06", "deadline", "디노랩 신청 마감", wooriFile),
      schedule(
        "2026-12-15",
        "result",
        "서류 결과",
        wooriFile,
        undefined,
        "tentative",
      ),
      schedule(
        "2026-12-21",
        "event",
        "서울 PT 심사",
        wooriFile,
        undefined,
        "tentative",
      ),
    ],
  },
  {
    title: "모집 마감 · 2026 KB스타터스 국내 프로그램 · 차기 모집 추적",
    url: "https://www.kbfg.com/kbinnovationhub/starters/apply/apply_main",
    agency: "KB금융그룹 / KB Innovation HUB",
    category: "opportunity",
    country: "KR",
    publishedAt: null,
    deadline: null,
    summary:
      "12월 4일 KB 공식 모집 화면의 국내·글로벌·오픈이노베이션 프로그램 모두 2026년 모집 마감 표시를 확인했다. 당사는 국내 후속 회차와 사업협력 경로를 추적한다. 다음 모집일·공간·비용·업력 및 제출서류는 차기 공고 확인 전 미확인이다. 12월 11일 성과공유회 참관과 신규 KB스타터스 선발은 다른 절차이며 이 화면을 현재 접수 가능한 공고로 추천하지 않는다.",
  },
];
const kdb = before.records.find((r) => r.url.includes("/notice/131926"));
if (!kdb) throw new Error("Existing KDB record missing");
drafts.push({
  ...kdb,
  title: "KDB NextONE 14기 · 마포 입주·보육 · 12월 18일 18시 신청 기한",
  summary:
    "12월 4일 산업은행 공식 15쪽 모집 PDF로 세부 요건을 추가 확인했다. 마감 12월 18일 18시, 법인 설립등기일 7년 이내 및 혁신성장산업 대상. 사이버보안은 국가전략기술 우대 분야에 포함되나 당사 우대·선정 확정은 아니다. 희망 기업은 마포 Front1 무상 입주가 가능하지만 관리비는 부담한다. 같은 기간 IBK창공·신보 Start-up NEST 동시 선정 시 택1, 타 NextONE 기수 중복지원 불가. IR PDF 20쪽 내외·사업자등록증·1개월 이내 법인등기·2023~2025 표준재무제표(업력 예외 별도)·국세/지방세 완납 등 p6 제출목록 확인. 기존 공간지원 병행·법인 실제 업력·재무제한은 별도 대조 필요. 구술 2027년 1월 21일은 일정안이며 신청·투자 확정 아님.",
  eligibility:
    "법인 7년 이내·혁신성장산업·재무/납세 등 제외 요건 확인. 동시 선정 시 IBK창공·Start-up NEST와 택1. 사용자는 IBK창공 마포 미선정으로 확인했으나 다른 중복 조건도 확인. 무상 입주와 관리비 부담을 구분.",
  documents: [
    {
      title: "KDB NextONE 14기 공식 공고·제출서류 PDF · 15쪽",
      url: originalKdb,
    },
  ],
  schedule: [
    schedule("2026-12-18", "deadline", "KDB 신청 마감", originalKdb, "18:00"),
    schedule(
      "2027-01-21",
      "event",
      "구술 심사",
      originalKdb,
      undefined,
      "tentative",
    ),
  ],
});
const ibk = before.records.find((r) => r.url.includes("PBLN_000000000127358"));
if (ibk) {
  if (ibk.stage !== "closed" || !ibk.notes.includes("미선정"))
    throw new Error("User IBK outcome not present");
  drafts.push({
    ...ibk,
    title: "IBK창공 2027 상반기 마포 · 미선정 (사용자 확인)",
    summary:
      "2026년 12월 4일 사용자가 2027년 상반기 IBK창공 마포 미선정을 알려줬다. 이에 지원 이력을 종료 처리하고 기존 관심·담당자·메모를 보존했다. 공식 계정이나 개별 통보를 대신 조회한 결과는 아니다. 이 회차를 결과 대기로 되돌리지 않고 다음 회차 모집 공고는 별도로 추적한다. 기존 정규 모집 접수는 2026년 11월 13일 종료된 공고다.",
  });
}
for (const [fragment, date, time, label] of [
  ["bsNo=767", "2026-12-04", "13:00", "신한 데모데이"],
  ["bsNo=768", "2026-12-11", "15:00", "KB 성과공유회"],
  ["postSeq=3813", "2026-12-09", "10:00", "PQC 성과공유회"],
  ["postSeq=3810", "2026-12-09", "10:00", "침해사고 세미나"],
]) {
  const r = before.records.find((r) => r.url.includes(fragment));
  if (r)
    drafts.push({
      ...r,
      schedule: [schedule(date, "event", label, r.url, time)],
    });
}
const kfe = before.records.find((r) =>
  r.url.includes("bidPbancNo=R26BK01866753"),
);
if (kfe)
  drafts.push({
    ...kfe,
    schedule: [
      schedule("2026-12-07", "event", "참가자격 등록 기한", kfe.url, "18:00"),
      schedule(
        "2026-12-08",
        "deadline",
        "KFE 제안·입찰 마감",
        kfe.url,
        "14:00",
      ),
    ],
  });
const outcomes = [];
for (const draft of drafts) {
  const {
    title,
    url,
    agency,
    category,
    country,
    publishedAt,
    deadline,
    summary,
    eligibility,
    documents,
    schedule,
  } = draft;
  const current = before.records.find((r) => r.url === url);
  await post({
    action: "research-register",
    title,
    url,
    agency,
    category,
    country,
    publishedAt,
    deadline,
    summary,
    eligibility,
    documents,
    schedule,
  });
  outcomes.push({ title, url, new: !current });
}
const bytes = await fs.readFile("data/research/2026-12-04-finance-kdb-pdf.pdf");
if (!bytes.subarray(0, 5).equals(Buffer.from("%PDF-")))
  throw new Error("KDB original signature mismatch");
const hash = sha(bytes.toString("base64"));
let doc = (await read()).documents.find((d) => d.hash === hash);
if (!doc) {
  const form = new FormData();
  for (const [k, v] of Object.entries({
    classification: "Application",
    visibility: "team",
    publisher: "한국산업은행",
    sourceGroup: "institution",
    originUrl: originalKdb,
    originObservedAt: "2026-12-04",
  }))
    form.set(k, v);
  form.set(
    "file",
    new Blob([bytes], { type: "application/pdf" }),
    "KDB_NextONE_14기_공고_제출서류_20261116.pdf",
  );
  const r = await fetch(base + "/api/documents", {
    method: "POST",
    headers: { Origin: base },
    body: form,
  });
  if (!r.ok) throw new Error("PDF upload " + r.status);
  doc = await r.json();
}
const stored = await fetch(base + `/api/documents?id=${doc.id}&inline=1`);
if (!stored.ok || sha(Buffer.from(await stored.arrayBuffer())) !== sha(bytes))
  throw new Error("KDB PDF readback mismatch");
const after = await read();
for (const old of before.records) {
  const next = after.records.find((r) => r.id === old.id);
  if (!next) throw new Error("Existing record missing");
  for (const field of ["saved", "stage", "owner", "notes", "participation"])
    if (JSON.stringify(next[field]) !== JSON.stringify(old[field]))
      throw new Error("User workflow changed: " + field);
}
for (const draft of drafts) {
  const r = after.records.find((r) => r.url === draft.url);
  if (
    !r ||
    r.title !== draft.title ||
    (draft.schedule &&
      (!r.schedule ||
        draft.schedule.length !== r.schedule.length ||
        draft.schedule.some((event, i) =>
          Object.entries(event).some(([k, v]) => r.schedule[i][k] !== v),
        )))
  )
    throw new Error("Research persistence mismatch");
}
const reportFile='data/reports/2026-12-04.md';
let body=(await fs.readFile(reportFile,'utf8')).split('\n## 10. 오후 추가 확인')[0];
body=body.replace('이번 분석에서 우선 검토할 국내 육성·조달 후보는 **KDB NextONE과 KFE 입찰 2건**이다.','오전 우선 후보였던 KDB NextONE·KFE 입찰에 오후 디노랩 서울센터 공고를 추가했다(10절).');
body=body.replace(/### 2\.5 IBK창공 마포 —[^\n]*[\s\S]*?(?=\n\n제목에 제로트러스트가 들어가는)/,'### 2.5 IBK창공 마포 — 사용자 확인 미선정\n\n12월 4일 오후 사용자가 **2027년 상반기 마포 미선정**을 알려줬다. 오전의 결과 미확인 안내를 정정하며 지원 상태는 종료로 기록했다. 공식 계정 결과를 대신 조회한 것은 아니며 기존 관심·담당자·메모는 유지했다. 이 회차를 결과 대기 대상으로 되돌리지 않는다. 다음 IBK 모집은 별도 공고 확인 대상으로 추적한다. [기존 모집 공고](https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000127358)');
body+=`\n\n## 10. 오후 추가 확인 — 금융권 모집과 지원 결과 정정\n\n**우리 디노랩 2027 서울센터:** 공식 통합 HWP 원문을 Windows 기본 인증서 검증을 유지한 채 내려받아 로컬에서 확인했다. 서울·부산·경남 모집은 11월 13일~12월 6일이며 마감 시각은 미표기다. 서울은 본사 서울·경기 및 법인 업력 7년 이내 등 요건으로 당사 법인 등기와 대조해야 한다. 희망 기업에 2027년 1~12월 서울 패스트파이브 삼성2호점 공간을 제공하나 관리비·기존 공간지원 중복은 추가 확인 대상이다. 투자·사업협력 기회는 확약이 아니다. 12월 15일 서류 결과와 서울 12월 21일 PT는 변경 가능한 일정안으로 달력에 표시하고 ‘12월 말’ 최종 결과에는 임의 날짜를 만들지 않았다. [우리금융 공식 공고](${woori}), [통합 HWP 원문](${wooriFile})\n\n**KDB NextONE 추가 공고문 검증:** 확보한 공식 PDF 15쪽의 p2는 법인 설립등기일 기준 업력·동시 선정 제한, p4는 희망 기업 Front1 무상 입주와 관리비 부담, p6는 IR PDF 20쪽 내외·사업자등록·최근 법인등기·재무제표·납세 등 제출목록을 명시한다. 동일 기간 IBK창공·신보 Start-up NEST와 동시 선정되면 택1 조건이다. 당사 IBK 미선정 확인으로 해당 회차 중복 선정은 발생하지 않았지만 다른 병행 조건은 별도로 확인한다. 사이버보안 우대 분야에 포함된다는 사실만으로 당사 우대·선정을 확정하지 않는다. [원본 PDF](${originalKdb}), [자료실 보유본](${base}/api/documents?id=${doc.id}&inline=1)\n\n**화면·수집:** 사업 기회는 월간 달력·날짜별 일정·기존 카드 보기로 탐색한다. 날짜 미확인과 미발표 다음 회차는 임의 배치하지 않는다. 은행권 프로그램 명칭을 관련성 기준과 기업마당 공개 공고 검색에 추가했고, 직접 기관 연결이 안 된 곳은 미연결·직접 확인으로 표시한다. 매일 조사 자동화도 금융권 입주·보육·IR 탐색과 사용자 확인 IBK 미선정 상태를 반영했다.\n`;
await fs.writeFile(reportFile,body);
const existingReport=after.reports.find(r=>r.date==='2026-12-04');
const recordIds=[...new Set([...(existingReport?.recordIds??[]),...drafts.map(d=>after.records.find(r=>r.url===d.url).id)])];
if(!existingReport||sha(existingReport.body)!==sha(body))await post({action:'report-publish',date:'2026-12-04',title:'2026.12.04 사업·경쟁 환경 분석 · 금융권 입주·육성·IBK 지원 결과',body,recordIds});
const published=(await read()).reports.find(r=>r.date==='2026-12-04');
if(!published||sha(published.body)!==sha(body)||!recordIds.every(id=>published.recordIds.includes(id)))throw new Error('Financial report readback mismatch');
await fs.writeFile(
  "data/research/2026-12-04-financial-publication.json",
  JSON.stringify(
    {
      finishedAt: new Date().toISOString(),
      outcomes,
      kdbDocument: { id: doc.id, sha256: sha(bytes) },
      ibkOutcome: "user-confirmed-unsuccessful",
      workflowPreserved: true,
      report:{id:published.id,version:published.version,sha256:sha(body)},
    },
    null,
    2,
  ),
);
console.log(
  JSON.stringify(
    {
      updated: drafts.length,
      new: outcomes.filter((o) => o.new).length,
      pdf: doc.id,
      ibk: "미선정 · 종료",
      workflowPreserved: true,
    },
    null,
    2,
  ),
);
