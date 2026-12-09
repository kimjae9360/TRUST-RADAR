"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, ExternalLink, Search } from "lucide-react";
import {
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
  const [scope, setScope] = useState("all");
  const guides = certificationGuides.filter((g) => {
    const text =
      `${g.name} ${g.issuer} ${g.summary} ${g.relevance} ${g.documents.map((d) => d.name).join(" ")}`.toLowerCase();
    return (
      (scope === "all" || scope === g.scope) &&
      text.includes(query.toLowerCase()) &&
      text.includes(search.toLowerCase())
    );
  });
  const guide = guides.find((g) => g.id === params.get("guide")) ?? guides[0];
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
  return (
    <div className="cert-workspace">
      <Link className="cert-back" href="/opportunities">
        ← {t("사업 기회", "Opportunities")}
      </Link>
      <p className="cert-intro">
        {t(
          "공고별 참가 자격부터 제품·서비스 인증까지 준비합니다. 모든 항목이 공통 필수는 아닙니다.",
          "Prepare bid eligibility and product/service assurance. Requirements vary by tender.",
        )}
      </p>
      <div className="cert-overview">
        <div>
          <strong>
            {t("1. 공고·공급 방식", "1. Tender and supply model")}
          </strong>
          <p>
            {t(
              "설치형 제품 / SaaS / 개발·유지보수 용역을 먼저 구분",
              "Distinguish installed products, SaaS and service contracts",
            )}
          </p>
        </div>
        <div>
          <strong>
            {t("2. 등록·제품 증빙", "2. Registration and evidence")}
          </strong>
          <p>
            {t(
              "업종·품명·인증 버전·도입기관 보안 요구를 대조",
              "Match business codes, product scope and buyer security requirements",
            )}
          </p>
        </div>
        <div>
          <strong>{t("3. 기한·원본 서류", "3. Dates and documents")}</strong>
          <p>
            {t(
              "공고 마감 전 등록·증명서 유효성과 제출 양식 확인",
              "Verify registration cutoffs, evidence validity and forms",
            )}
          </p>
        </div>
      </div>
      <div className="cert-filters">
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
        <select
          aria-label={t("인증 적용 범위", "Certification scope")}
          value={scope}
          onChange={(e) => setScope(e.target.value)}
        >
          <option value="all">{t("전체 범위", "All scopes")}</option>
          {Object.entries(scopeNames).map(([id, n]) => (
            <option key={id} value={id}>
              {t(n[0], n[1])}
            </option>
          ))}
        </select>
      </div>
      <div className="cert-layout">
        <aside
          className="cert-index"
          aria-label={t(
            "조달·인증 안내 목록",
            "Procurement and certification guides",
          )}
        >
          {guides.map((g) => (
            <Link
              key={g.id}
              href={"/certifications?guide=" + g.id}
              aria-current={guide?.id === g.id ? "page" : undefined}
            >
              <small>{t(scopeNames[g.scope][0], scopeNames[g.scope][1])}</small>
              <strong>{g.name}</strong>
              <span>{g.intake}</span>
              <ArrowUpRight size={14} />
            </Link>
          ))}
          {!guides.length && (
            <p>{t("검색 결과가 없습니다.", "No matching guides.")}</p>
          )}
        </aside>
        {guide && (
          <article className="cert-detail">
            <header>
              <span className="tag">
                {t(scopeNames[guide.scope][0], scopeNames[guide.scope][1])}
              </span>
              <h2>{guide.name}</h2>
              <p>{guide.summary}</p>
              <small>
                {guide.issuer} ·{" "}
                {t("공식 자료 확인", "Official guidance checked")}{" "}
                {guide.checkedAt}
              </small>
            </header>
            <section>
              <h3>
                {t("Trust Gateway 적용 판단", "Applicability to Trust Gateway")}
              </h3>
              <p>{guide.relevance}</p>
            </section>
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
            <section>
              <h3>{t("절차", "Process")}</h3>
              <ol>
                {guide.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </section>
            <section>
              <h3>{t("조건·유의사항", "Conditions and limitations")}</h3>
              <ul>
                {guide.cautions.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </section>
            <section className="cert-sources">
              <h3>{t("공식 안내·신청 양식", "Official guidance and forms")}</h3>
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
            <Preparation
              key={guide.id + ":" + (plan?.updatedAt ?? "")}
              guide={guide}
              plan={plan}
              action={action}
              canAdmin={canAdmin}
            />
          </article>
        )}
      </div>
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
