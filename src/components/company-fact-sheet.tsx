"use client";
import { ExternalLink } from "lucide-react";
import { companyFacts } from "@/lib/company-facts";
import { useLocale } from "./context";
export function CompanyFactSheet({
  companyId,
  compact = false,
}: {
  companyId: string;
  compact?: boolean;
}) {
  const { t } = useLocale();
  const facts = companyFacts[companyId] ?? [];
  if (compact) {
    const fields = [
      {
        label: t("회사 설립", "Established"),
        fact: facts.find((f) => f.label === "설립"),
      },
      {
        label: t("제로트러스트·접근보안 이력", "Zero-trust / access milestone"),
        fact: facts.find((f) =>
          /ZTNA 공개|ZT 제품 출시|ZPA 공개|Access 공개|ZTNA 제품 이력|제로트러스트|접근통제 제품|접근보안 제품/.test(
            f.label,
          ),
        ),
      },
      {
        label: t("상장·시장", "Listing"),
        fact: facts.find((f) => f.label === "상장"),
      },
    ];
    return (
      <div className="company-fact-summary">
        {fields.map(({ label, fact }) => (
          <div key={label}>
            <span>{label}</span>
            <strong>
              {fact?.value ?? t("근거 확인 필요", "Evidence pending")}
            </strong>
            {fact && (
              <a href={fact.source} target="_blank" rel="noopener noreferrer">
                {t("근거", "Source")}
                <ExternalLink size={10} />
              </a>
            )}
          </div>
        ))}
      </div>
    );
  }
  return (
    <section className="company-fact-sheet">
      <div className="section-title-row">
        <h3>
          {t("회사·제로트러스트 사업 이력", "Company & zero-trust history")}
        </h3>
        <small>{t("항목별 출처 기준", "Sourced per fact")}</small>
      </div>
      <div className="company-fact-table">
        {facts.map((f, i) => (
          <div key={f.label + i}>
            <span>{f.label}</span>
            <div>
              <strong>{f.value}</strong>
              {f.note && <p>{f.note}</p>}
            </div>
            <a href={f.source} target="_blank" rel="noopener noreferrer">
              {t("출처", "Source")}
              <ExternalLink size={12} />
            </a>
          </div>
        ))}
      </div>
      {!facts.length && (
        <p className="inline-empty">
          {t(
            "설립·사업 시작일의 공식 근거를 아직 확보하지 못했습니다.",
            "Official establishment and business milestone evidence is pending.",
          )}
        </p>
      )}
      <h3 className="timeline-title">
        {t("확인된 사업 연혁", "Verified milestones")}
      </h3>
      <div className="company-timeline">
        {facts
          .filter((f) => f.date)
          .sort((a, b) => a.date!.localeCompare(b.date!))
          .map((f, i) => (
            <a
              href={f.source}
              target="_blank"
              rel="noopener noreferrer"
              key={f.label + i}
            >
              <time>{f.date}</time>
              <div>
                <strong>{f.value}</strong>
                <small>
                  {f.note ?? t("공식 자료 기준", "Official source")}
                </small>
              </div>
              <ExternalLink size={12} />
            </a>
          ))}
      </div>
      <p className="library-note">
        {t(
          "제품 공개·출시와 연구개발·사업 시작은 구분합니다. 확인되지 않은 최초 시작일은 추정하지 않습니다.",
          "Product announcements, releases and the start of research or business are distinct milestones.",
        )}
      </p>
    </section>
  );
}
