import { z } from "zod";
export const slideSchema = z.object({
  id: z.string().uuid(),
  layout: z.enum(["cover", "content", "split", "statement"]),
  title: z.string().max(180),
  body: z.string().max(3500),
  notes: z.string().max(3500),
  source: z.string().max(1500),
});
export const slidesSchema = z
  .array(slideSchema)
  .min(1)
  .max(40)
  .refine(
    (slides) => new Set(slides.map((s) => s.id)).size === slides.length,
    "슬라이드 ID 중복",
  );
export type DeckSlide = z.infer<typeof slideSchema>;
export type DeckTheme = "ink" | "teal";
export type DeckVersion = {
  number: number;
  createdAt: string;
  createdBy: string;
  title: string;
  theme: DeckTheme;
  slides: DeckSlide[];
  reason: string;
  sourceDocumentId?: string;
};
export type DeckSubmission = {
  id: string;
  version: number;
  program: string;
  recipient: string;
  date: string;
  result: "pending" | "selected" | "rejected" | "withdrawn";
  note: string;
  fileDocumentId?: string;
};
export type IRDeck = {
  id: string;
  title: string;
  status: "draft" | "review" | "ready" | "archived";
  visibility: "team" | "private";
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
  versions: DeckVersion[];
  submissions: DeckSubmission[];
  opportunityId?: string;
  organization?: string;
  purpose?: string;
  deletedAt?: string;
};
export function deckVisible(
  deck: Pick<IRDeck, "visibility" | "ownerId">,
  actor: { id: string; role: string; public?: boolean },
) {
  return (
    actor.public ||
    deck.visibility === "team" ||
    deck.ownerId === actor.id ||
    actor.role === "admin"
  );
}
export function editableSlide(title = ""): DeckSlide {
  return {
    id: crypto.randomUUID(),
    layout: "content",
    title,
    body: "",
    notes: "",
    source: "",
  };
}
export function deckVersion(deck: IRDeck, number?: number) {
  return number === undefined
    ? deck.versions.at(-1)
    : deck.versions.find((v) => v.number === number);
}
export const deckStatusNames = {
  draft: ["작성 중", "Draft"],
  review: ["검토 중", "In review"],
  ready: ["확정", "Ready"],
  archived: ["보관", "Archived"],
} as const;
export const deckLayoutNames = {
  cover: ["표지", "Cover"],
  content: ["제목과 본문", "Title and body"],
  split: ["두 단 구성", "Two columns"],
  statement: ["핵심 메시지", "Key message"],
} as const;
export type DeckTemplateId = "blank" | "accelerator-10" | "ir-18";
export const deckTemplateNames: Record<DeckTemplateId, [string, string]> = {
  blank: ["빈 프로젝트 (1장)", "Blank (1 slide)"],
  "accelerator-10": [
    "금융권 입주·육성 10장 구성",
    "Accelerator / office pitch (10 slides)",
  ],
  "ir-18": ["투자 심사 18장 구성", "Investor IR outline (18 slides)"],
};
const templateBlueprints: Record<
  Exclude<DeckTemplateId, "blank">,
  { layout: DeckSlide["layout"]; title: string; guide: string }[]
> = {
  "accelerator-10": [
    {
      layout: "cover",
      title: "",
      guide: "프로젝트명, 발표자, 날짜를 확인하세요.",
    },
    {
      layout: "content",
      title: "해결하려는 문제",
      guide: "기관·고객 현장의 접근보안 문제를 근거와 함께 정리하세요.",
    },
    {
      layout: "split",
      title: "솔루션 · Trust Gateway",
      guide: "핵심 구조와 적용 효과를 두 단으로 정리하세요.",
    },
    {
      layout: "content",
      title: "보안 구조 및 차별점",
      guide: "아키텍처, 인증/접근 통제 흐름을 사실 중심으로 작성하세요.",
    },
    {
      layout: "split",
      title: "국내외 경쟁 비교",
      guide: "기업 분석 비교표의 확인된 근거를 인용하세요.",
    },
    {
      layout: "content",
      title: "시장 및 도입 수요",
      guide: "국내 보안·금융 규제 및 도입 수요 출처를 명시하세요.",
    },
    {
      layout: "split",
      title: "사업 모델 및 수익 구조",
      guide: "과금 단위와 목표 고객군을 구분해 정리하세요.",
    },
    {
      layout: "content",
      title: "입주·실증 추진 계획",
      guide: "프로그램 기간 내 달성할 실증·협업 마일스톤을 적으세요.",
    },
    {
      layout: "content",
      title: "팀 역량",
      guide: "핵심 인력의 실제 경력·보유 역량만 기재하세요.",
    },
    {
      layout: "statement",
      title: "협업 및 지원 요청",
      guide: "해당 기관과의 구체적 협업·입주 활용 계획을 요약하세요.",
    },
  ],
  "ir-18": [
    {
      layout: "cover",
      title: "",
      guide: "회사명·제품명·발표 목적을 정리하세요.",
    },
    {
      layout: "content",
      title: "트렌드 · 마켓 현황",
      guide: "제로트러스트 정책·보안 시장의 공식 출처를 연결하세요.",
    },
    {
      layout: "content",
      title: "문제 정의",
      guide: "기존 네트워크·원격접속 보안의 구체적 한계를 정리하세요.",
    },
    {
      layout: "content",
      title: "기존 대체재의 한계",
      guide: "VPN/NAC 등 기존 방식의 운영·보안 공백을 대비하세요.",
    },
    {
      layout: "statement",
      title: "해결방안",
      guide: "당사 제품의 핵심 가치 제안을 한 문장으로 정리하세요.",
    },
    {
      layout: "split",
      title: "제품 · 아키텍처 (1)",
      guide: "Trust Gateway 구성 요소와 인증 흐름을 정리하세요.",
    },
    {
      layout: "split",
      title: "제품 · 보안 통제 (2)",
      guide: "단말·사용자·접근 정책 통제 기능을 정리하세요.",
    },
    {
      layout: "content",
      title: "진입장벽 · 기술 강점",
      guide: "특허·인증·구현 구조 등 확인된 기술 우위를 적으세요.",
    },
    {
      layout: "content",
      title: "시장 규모 · 타깃",
      guide: "출처가 확인된 시장 수치만 인용하고 산출 기준을 적으세요.",
    },
    {
      layout: "split",
      title: "수익 모델",
      guide: "도입 형태별(구축형/구독형 등) 가격·수익 구조를 정리하세요.",
    },
    {
      layout: "content",
      title: "실증 · 트랙션",
      guide: "검증 가능한 고객·PoC·수주·인증 실적만 기재하세요.",
    },
    {
      layout: "split",
      title: "경쟁 분석",
      guide: "국내외 주요 보안 벤더 대비 포지셔닝을 근거와 함께 비교하세요.",
    },
    {
      layout: "content",
      title: "시장 진출 전략",
      guide: "금융·공공·엔터프라이즈 GTM 단계를 정리하세요.",
    },
    {
      layout: "content",
      title: "마일스톤",
      guide: "분기별 제품·인증·사업 목표 일정을 정리하세요.",
    },
    {
      layout: "content",
      title: "재무 · 자금 활용 계획",
      guide: "확인된 내부 재무 계획과 자금 배분 항목을 적으세요.",
    },
    {
      layout: "content",
      title: "팀",
      guide: "핵심 구성원의 역할과 검증된 이력을 정리하세요.",
    },
    {
      layout: "content",
      title: "투자 · 협업 요청",
      guide: "목표 라운드 또는 지원 프로그램 연계 계획을 명시하세요.",
    },
    {
      layout: "statement",
      title: "비전",
      guide: "발표를 마무리하는 한 줄 비전과 연락처를 남기세요.",
    },
  ],
};
export function buildTemplateSlides(
  template: DeckTemplateId,
  deckTitle: string,
): DeckSlide[] {
  if (template === "blank") {
    return [{ ...editableSlide(deckTitle), layout: "cover" }];
  }
  return templateBlueprints[template].map((item, idx) => ({
    id: crypto.randomUUID(),
    layout: item.layout,
    title:
      idx === 0
        ? deckTitle
        : `${String(idx + 1).padStart(2, "0")} ${item.title}`,
    body: "",
    notes: item.guide,
    source: "",
  }));
}
export type SlideDiffItem = {
  status: "added" | "removed" | "changed" | "unchanged";
  index: number;
  title: string;
  prevTitle?: string;
  bodyChanged: boolean;
  notesChanged: boolean;
  sourceChanged: boolean;
  current?: DeckSlide;
  previous?: DeckSlide;
};
export function diffDeckVersions(
  current: DeckVersion,
  previous?: DeckVersion,
): SlideDiffItem[] {
  if (!previous) {
    return current.slides.map((s, index) => ({
      status: "added",
      index: index + 1,
      title: s.title,
      bodyChanged: Boolean(s.body),
      notesChanged: Boolean(s.notes),
      sourceChanged: Boolean(s.source),
      current: s,
    }));
  }
  const prevById = new Map(previous.slides.map((s) => [s.id, s]));
  const currIds = new Set(current.slides.map((s) => s.id));
  const items: SlideDiffItem[] = current.slides.map((s, index) => {
    const prev = prevById.get(s.id) ?? previous.slides[index];
    if (!prev) {
      return {
        status: "added",
        index: index + 1,
        title: s.title,
        bodyChanged: Boolean(s.body),
        notesChanged: Boolean(s.notes),
        sourceChanged: Boolean(s.source),
        current: s,
      };
    }
    const titleChanged = prev.title !== s.title || prev.layout !== s.layout;
    const bodyChanged = prev.body !== s.body;
    const notesChanged = prev.notes !== s.notes;
    const sourceChanged = prev.source !== s.source;
    const changed =
      titleChanged || bodyChanged || notesChanged || sourceChanged;
    return {
      status: changed ? "changed" : "unchanged",
      index: index + 1,
      title: s.title,
      prevTitle: prev.title !== s.title ? prev.title : undefined,
      bodyChanged,
      notesChanged,
      sourceChanged,
      current: s,
      previous: prev,
    };
  });
  previous.slides.forEach((p, index) => {
    if (!currIds.has(p.id) && index >= current.slides.length) {
      items.push({
        status: "removed",
        index: index + 1,
        title: p.title,
        bodyChanged: Boolean(p.body),
        notesChanged: Boolean(p.notes),
        sourceChanged: Boolean(p.source),
        previous: p,
      });
    }
  });
  return items;
}
