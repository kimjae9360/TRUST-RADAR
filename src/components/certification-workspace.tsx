"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ExternalLink, Search } from "lucide-react";
import {
  certificationCategories,
  certificationGuides,
  certificationStages,
  certificationSupports,
  type CertificationGuide,
  type CertificationPlan,
} from "@/lib/certifications";
import type { Workspace } from "@/lib/domain";
import { useLocale } from "./context";
import { Button } from "./ui/button";

const scopeNames = {
  registration: ["조달 등록·자격", "Registration"],
  product: ["제품 인증·검증", "Product"],
  service: ["클라우드 서비스", "Cloud service"],
  organization: ["조직·관리체계", "Organization"],
} as const;
const clip = (text: string, max = 44) =>
  text.length > max ? text.slice(0, max).trimEnd() + "…" : text;
const stageNames = {
  research: ["검토 중", "Research"],
  preparing: ["서류 준비", "Preparation"],
  consulting: ["기관 상담", "Consultation"],
  submitted: ["신청(사용자 기록)", "Submitted (user record)"],
  testing: ["시험·심사", "Assessment"],
  certified: ["취득(증빙 확인 필요)", "Obtained (verify evidence)"],
  hold: ["보류", "On hold"],
} as const;
function Preparation({
  guide,
  plan,
  action,
  canAdmin,
}: {
  guide: CertificationGuide;
  plan?: CertificationPlan;
  action: (v: Record<string, unknown>) => void;
  canAdmin: boolean;
}) {
  const { t } = useLocale();
  const [stage, setStage] = useState(plan?.stage ?? "research");
  const [checked, setChecked] = useState(plan?.checked ?? []);
  return (
    <section className="cert-preparation">
      <h3>{t("당사 준비 기록", "Our preparation")}</h3>
      <p className="cert-note">
        {t(
          "체크와 진행 단계는 사용자 기록입니다. 공고의 참가 자격 충족이나 공식 인증 취득을 판정하지 않습니다.",
          "User records do not establish bid eligibility or official certification.",
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          action({
            action: "certification-plan",
            id: guide.id,
            stage,
            owner: String(f.get("owner") ?? ""),
            targetDate: f.get("targetDate") || null,
            notes: String(f.get("notes") ?? ""),
            checked,
          });
        }}
      >
        <fieldset disabled={!canAdmin}>
          <legend>
            {t("서류·시험 준비 체크리스트", "Document and test preparation")}
          </legend>
          {guide.documents.map((d) => (
            <label key={d.id} className="cert-check">
              <input
                type="checkbox"
                checked={checked.includes(d.id)}
                onChange={(e) =>
                  setChecked(
                    e.target.checked
                      ? [...checked, d.id]
                      : checked.filter((id) => id !== d.id),
                  )
                }
              />
              <span>
                <strong>{d.name}</strong>
                <small>
                  {d.kind === "official"
                    ? t("기관 안내", "Official guidance")
                    : t("실무 준비 제안", "Preparation suggestion")}{" "}
                  · {d.detail}
                </small>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="cert-form-grid">
          <label>
            {t("진행 단계", "Stage")}
            <select
              value={stage}
              disabled={!canAdmin}
              onChange={(e) =>
                setStage(e.target.value as CertificationPlan["stage"])
              }
            >
              {certificationStages.map((s) => (
                <option key={s} value={s}>
                  {t(stageNames[s][0], stageNames[s][1])}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("담당", "Owner")}
            <input
              name="owner"
              maxLength={100}
              defaultValue={plan?.owner ?? ""}
              disabled={!canAdmin}
            />
          </label>
          <label>
            {t(
              "내부 목표일 · 접수 마감 아님",
              "Internal target · not an intake deadline",
            )}
            <input
              name="targetDate"
              type="date"
              defaultValue={plan?.targetDate ?? ""}
              disabled={!canAdmin}
            />
          </label>
        </div>
        <label>
          {t(
            "확인한 조건·문의할 내용·인증번호/버전",
            "Conditions, questions, certificate reference/version",
          )}
          <textarea
            name="notes"
            rows={4}
            maxLength={4000}
            defaultValue={plan?.notes ?? ""}
            disabled={!canAdmin}
          />
        </label>
        <Button type="submit" disabled={!canAdmin}>
          {t("준비 기록 저장", "Save preparation")}
        </Button>
        {!canAdmin && (
          <p className="cert-note">
            {t(
              "자료는 열람할 수 있습니다. 준비 기록은 관리자 환경에서 작성합니다.",
              "Guidance is readable here; preparation records require an administrator.",
            )}
          </p>
        )}
      </form>
    </section>
  );
}
export function CertificationWorkspace({
  state,
  search,
  action,
  canAdmin,
}: {
  state: Workspace;
  search: string;
  action: (v: Record<string, unknown>) => void;
  canAdmin: boolean;
}) {
  const { t } = useLocale();
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [view, setView] = useState<"guide" | "table">("guide");
  const guides = certificationGuides.filter((g) => {
    const text =
      `${g.name} ${g.issuer} ${g.summary} ${g.relevance} ${g.documents.map((d) => d.name).join(" ")}`.toLowerCase();
    return (
      (category === "all" || category === g.category) &&
      text.includes(query.toLowerCase()) &&
      text.includes(search.toLowerCase())
    );
  });
  const guide = guides.find((g) => g.id === params.get("guide")) ?? guides[0];
  const detailRef = useRef<HTMLElement>(null);
  const firstGuide = useRef(true);
  useEffect(() => {
    if (firstGuide.current) {
      firstGuide.current = false;
      return;
    }
    detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [guide?.id]);
  const plan = state.certificationPlans?.find((p) => p.id === guide?.id);
  const updates = state.records
    .filter(
      (r) =>
        r.country === "KR" &&
        ["opportunity", "policy"].includes(r.category) &&
        /GS\s*인증|CC\s*인증|보안기능\s*확인|신속확인|CSAP|ISMS-P|직접생산|입찰참가자격/.test(
          r.title,
        ),
    )
    .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt))
    .slice(0, 6);
  const scopeLabel = guide ? scopeNames[guide.scope] : null;
  const categoryLabel = guide
    ? certificationCategories.find(([id]) => id === guide.category)
    : null;
  const at = guide ? guides.findIndex((g) => g.id === guide.id) : -1;
  const prev = at > 0 ? guides[at - 1] : null;
  const next = at >= 0 && at < guides.length - 1 ? guides[at + 1] : null;
  const jump = (id: string) =>
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  const toc = [
    ["gb-fit", "해당 여부", "Fit"],
    ["gb-steps", "진행 순서", "Steps"],
    ["gb-docs", "준비 서류", "Documents"],
    ["gb-how", "신청·비용·기간", "Apply, cost, time"],
    ["gb-notes", "유의사항", "Notes"],
    ["gb-sources", "공식 자료", "Sources"],
    ["gb-mine", "우리 준비 기록", "Our record"],
  ] as const;
  return (
    <div className="cert-workspace">
      <p className="cert-intro">
        {t(
          "GS·보안기능확인서·CC·CSAP·ISMS-P 등 보안·품질 인증과 조달 등록을 가이드북으로 봅니다. 비용·기간은 공식 자료에 공표된 것만 적고, 공표되지 않은 항목은 기관 견적이 필요하다고 표시합니다.",
          "Security, quality and procurement routes as a guidebook. Fees and lead times are shown only where officially published.",
        )}
      </p>
      <div className="cert-filters">
        <div className="cert-categories" role="group" aria-label={t("인증 분류", "Certification category")}>
          {[["all", "전체", "All"] as const, ...certificationCategories].map(
            ([id, ko, en]) => (
              <button
                key={id}
                type="button"
                className={category === id ? "selected" : ""}
                aria-pressed={category === id}
                onClick={() => setCategory(id)}
              >
                {t(ko, en)}
                <span>
                  {id === "all"
                    ? certificationGuides.length
                    : certificationGuides.filter((g) => g.category === id).length}
                </span>
              </button>
            ),
          )}
        </div>
        <label>
          <Search size={16} />
          <input
            aria-label={t("인증·자격 검색", "Search certifications")}
            placeholder={t(
              "GS, CC, 나라장터, 제출서류…",
              "GS, CC, registration…",
            )}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="cert-view-switch" role="group" aria-label={t("보기 방식", "View")}>
          <button
            type="button"
            className={view === "guide" ? "selected" : ""}
            aria-pressed={view === "guide"}
            onClick={() => setView("guide")}
          >
            {t("가이드북", "Guidebook")}
          </button>
          <button
            type="button"
            className={view === "table" ? "selected" : ""}
            aria-pressed={view === "table"}
            onClick={() => setView("table")}
          >
            {t("비교표", "Compare")}
          </button>
        </div>
      </div>
      {view === "table" && guides.length > 0 && (
        <div className="cert-compare-wrap">
          <table className="cert-compare">
            <caption>
              {t("한눈에 비교", "Side-by-side comparison")}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t("인증·제도", "Certification")}</th>
                <th scope="col">{t("접수 시기", "When")}</th>
                <th scope="col">{t("비용", "Cost")}</th>
                <th scope="col">{t("소요 기간", "Lead time")}</th>
                <th scope="col">{t("유효기간", "Validity")}</th>
              </tr>
            </thead>
            <tbody>
              {guides.map((g) => (
                <tr key={g.id} className={guide?.id === g.id ? "selected" : ""}>
                  <th scope="row">
                    <Link
                      href={"/certifications?guide=" + g.id}
                      onClick={() => setView("guide")}
                    >
                      {g.name}
                    </Link>
                    <small>{clip(g.issuer, 48)}</small>
                  </th>
                  <td>{g.brief?.intake ?? clip(g.intake)}</td>
                  <td>{g.brief?.fee ?? clip(g.fee)}</td>
                  <td>{g.brief?.timing ?? clip(g.timing)}</td>
                  <td>{g.brief?.validity ?? clip(g.validity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {view === "guide" && (
        <div className="cert-layout">
          <aside
            className="cert-index"
            aria-label={t(
              "조달·인증 안내 목록",
              "Procurement and certification guides",
            )}
          >
            {certificationCategories.map(([cid, cko, cen]) => {
              const group = guides.filter((g) => g.category === cid);
              if (!group.length) return null;
              return (
                <div className="cert-index-group" key={cid}>
                  <h3>{t(cko, cen)}</h3>
                  {group.map((g) => (
                    <Link
                      key={g.id}
                      href={"/certifications?guide=" + g.id}
                      aria-current={guide?.id === g.id ? "page" : undefined}
                    >
                      <strong>{g.name}</strong>
                      <span>{clip(g.issuer, 30)}</span>
                    </Link>
                  ))}
                </div>
              );
            })}
            {!guides.length && (
              <p>{t("검색 결과가 없습니다.", "No matching guides.")}</p>
            )}
          </aside>
          {guide && (
            <article className="cert-detail guidebook" ref={detailRef}>
              <header className="gb-cover">
                <span className="tag">
                  {categoryLabel ? t(categoryLabel[1], categoryLabel[2]) : ""}
                  {scopeLabel ? " · " + t(scopeLabel[0], scopeLabel[1]) : ""}
                </span>
                <h2>{guide.name}</h2>
                <p>{guide.summary}</p>
                <small>
                  {guide.issuer} · {t("공식 자료 확인", "Official guidance checked")}{" "}
                  {guide.checkedAt}
                </small>
              </header>
              <dl className="gb-glance">
                {(
                  [
                    ["접수 시기", "When", guide.brief?.intake ?? clip(guide.intake)],
                    ["비용", "Cost", guide.brief?.fee ?? clip(guide.fee)],
                    ["소요 기간", "Lead time", guide.brief?.timing ?? clip(guide.timing)],
                    ["유효기간", "Validity", guide.brief?.validity ?? clip(guide.validity)],
                  ] as const
                ).map(([ko, en, value]) => (
                  <div key={ko}>
                    <dt>{t(ko, en)}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <nav className="gb-toc" aria-label={t("가이드 목차", "Guide contents")}>
                {toc.map(([id, ko, en]) => (
                  <button key={id} type="button" onClick={() => jump(id)}>
                    {t(ko, en)}
                  </button>
                ))}
              </nav>
              <section id="gb-fit" className="gb-section">
                <h3>
                  <b>1</b>
                  {t("우리 제품에 해당하나", "Does it apply to Trust Gateway")}
                </h3>
                <p className="gb-callout">{guide.relevance}</p>
              </section>
              <section id="gb-steps" className="gb-section">
                <h3>
                  <b>2</b>
                  {t("진행 순서", "Process")}
                </h3>
                <ol className="gb-steps">
                  {guide.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </section>
              <section id="gb-docs" className="gb-section">
                <h3>
                  <b>3</b>
                  {t("준비 서류", "Documents")}
                </h3>
                <ul className="gb-docs">
                  {guide.documents.map((d) => (
                    <li key={d.id}>
                      <strong>{d.name}</strong>
                      <span
                        className={
                          d.kind === "official" ? "gb-badge official" : "gb-badge"
                        }
                      >
                        {d.kind === "official"
                          ? t("기관 안내", "Official")
                          : t("준비 제안", "Suggestion")}
                      </span>
                      <small>{d.detail}</small>
                    </li>
                  ))}
                </ul>
              </section>
              <section id="gb-how" className="gb-section">
                <h3>
                  <b>4</b>
                  {t("신청 방법 · 비용 · 기간", "Apply, cost and lead time")}
                </h3>
                <dl className="cert-facts">
                  <div>
                    <dt>{t("언제 신청하나", "When to apply")}</dt>
                    <dd>{guide.intake}</dd>
                  </div>
                  <div>
                    <dt>{t("어디로 접수하나", "Application route")}</dt>
                    <dd>{guide.application}</dd>
                  </div>
                  <div>
                    <dt>{t("비용", "Cost")}</dt>
                    <dd>{guide.fee}</dd>
                  </div>
                  <div>
                    <dt>{t("소요 기간", "Lead time")}</dt>
                    <dd>{guide.timing}</dd>
                  </div>
                  <div>
                    <dt>{t("유효·변경 관리", "Validity and changes")}</dt>
                    <dd>{guide.validity}</dd>
                  </div>
                </dl>
              </section>
              <section id="gb-notes" className="gb-section">
                <h3>
                  <b>5</b>
                  {t("조건 · 유의사항", "Conditions and limitations")}
                </h3>
                <ul className="gb-notes">
                  {guide.cautions.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </section>
              <section id="gb-sources" className="gb-section cert-sources">
                <h3>
                  <b>6</b>
                  {t("공식 안내 · 신청 양식", "Official guidance and forms")}
                </h3>
                {guide.sources.map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {s.title}
                    <ExternalLink size={13} />
                  </a>
                ))}
              </section>
              <div id="gb-mine" className="gb-section">
                <Preparation
                  key={guide.id + ":" + (plan?.updatedAt ?? "")}
                  guide={guide}
                  plan={plan}
                  action={action}
                  canAdmin={canAdmin}
                />
              </div>
              <footer className="gb-pager">
                {prev ? (
                  <Link href={"/certifications?guide=" + prev.id}>
                    <small>← {t("이전", "Previous")}</small>
                    <strong>{prev.name}</strong>
                  </Link>
                ) : (
                  <span />
                )}
                {next ? (
                  <Link href={"/certifications?guide=" + next.id}>
                    <small>{t("다음", "Next")} →</small>
                    <strong>{next.name}</strong>
                  </Link>
                ) : (
                  <span />
                )}
              </footer>
            </article>
          )}
        </div>
      )}
      <section className="cert-updates">
        <h2>
          {t("비용 지원·제도 변경 확인", "Support and procedure updates")}
        </h2>
        <p className="cert-note">
          {t(
            "인증·시험 자체 비용과 별도 지원사업은 다릅니다. 접수 마감과 발급·심의 완료 기한, 잔여예산을 원문에서 함께 확인하세요.",
            "Certification fees and subsidies are separate. Check application and completion cutoffs and available funding.",
          )}
        </p>
        {certificationSupports.map((s) => (
          <article className="cert-support" key={s.id}>
            <span className="tag">{s.status === "past" ? t("기존 안내기한 경과 · 연장 미확인", "Previous window elapsed · extension unverified") : t("기한·심의·예산 조건 확인", "Check deadline, assessment and budget conditions")}</span>
            <strong>{s.title}</strong>
            <p>{s.deadlineText}</p>
            <p>{s.support}</p>
            <p>{s.conditions}</p>
            <small>{s.caution}</small>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {t("공식 공고 · 확인", "Official notice · checked")} {s.checkedAt}
              <ExternalLink size={13} />
            </a>
          </article>
        ))}
        {updates.length > 0 && (
          <h3>{t("등록된 추가 공지", "Additional registered notices")}</h3>
        )}
        {updates.map((r) => (
          <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer">
            <strong>{r.title}</strong>
            <span>
              {r.agency} ·{" "}
              {r.deadline ?? t("접수기간 원문 확인", "Check intake dates")}{" "}
              <ExternalLink size={13} />
            </span>
          </a>
        ))}
        <p className="cert-note">
          {t(
            "안내는 표시한 확인일 기준 수동 검토본입니다. 일간 조사에서 추가 공지·변경을 확인하며, 모든 기관의 자동 전수 수집이나 실시간 접수를 보장하지 않습니다.",
            "Guidance is manually reviewed as of its checked date; daily research monitors updates without guaranteeing complete or real-time coverage.",
          )}
        </p>
      </section>
    </div>
  );
}
