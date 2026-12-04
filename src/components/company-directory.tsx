"use client";
import Link from "next/link";
import { ArrowUpRight, ExternalLink, Files } from "lucide-react";
import type { Company } from "@/lib/domain";
import { companyFacts } from "@/lib/company-facts";
import type { PublicDocument } from "@/lib/intelligence-index";
import references from "@/lib/company-references.json";
import { useLocale } from "./context";

export function CompanyDirectory({
  companies,
  allCompanies,
  documents,
  region,
  onRegion,
}: {
  companies: Company[];
  allCompanies: Company[];
  documents: PublicDocument[];
  region: string;
  onRegion: (region: string) => void;
}) {
  const { t } = useLocale();
  return (
    <section
      className="company-directory"
      aria-label={t("기업 목록", "Company directory")}
    >
      <div className="company-directory-toolbar">
        <div role="tablist" aria-label={t("기업 지역", "Company region")}>
          {[
            ["KR", "국내 기업", "Korean companies"],
            ["GLOBAL", "해외 기업", "Global companies"],
          ].map(([id, ko, en]) => (
            <button
              key={id}
              role="tab"
              aria-selected={region === id}
              onClick={() => onRegion(id)}
            >
              {t(ko, en)}
              <span>
                {
                  allCompanies.filter((c) =>
                    id === "KR" ? c.country === "KR" : c.country !== "KR",
                  ).length
                }
              </span>
            </button>
          ))}
        </div>
        <span>
          {companies.length}
          {t("개 기업", " companies")}
        </span>
      </div>
      <div className="company-directory-scroll">
        <table>
          <caption className="sr-only">
            {t(
              "기업별 설립·제품 이력과 공개 문서 비교",
              "Compare company establishment, product history and documents",
            )}
          </caption>
          <thead>
            <tr>
              <th>{t("기업", "Company")}</th>
              <th>{t("설립", "Established")}</th>
              <th>
                {t(
                  "제로트러스트·접근보안 이력",
                  "Zero-trust / access milestones",
                )}
              </th>
              <th>{t("주요 제품", "Products")}</th>
              <th>{t("공개 문서", "Documents")}</th>
              <th>
                <span className="sr-only">
                  {t("기업 상세", "Company details")}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {companies.map((c) => {
              const facts = companyFacts[c.id] ?? [];
              const established = facts.find((f) => f.label === "설립");
              const launch = facts.find((f) =>
                /ZTNA 공개|ZT 제품 출시|ZPA 공개|Access 공개|ZTNA 제품 이력|제로트러스트|접근통제 제품|접근보안 제품/.test(
                  f.label,
                ),
              );
              const ref = references.find((r) => r.companyId === c.id);
              const productFact = facts.find((f) =>
                /^(주요 제품|제품군|플랫폼)$/.test(f.label),
              );
              const docs = documents.filter((d) => d.companyId === c.id);
              return (
                <tr key={c.id}>
                  <td>
                    <Link
                      className="company-directory-name"
                      href={`/competitors?company=${encodeURIComponent(c.id)}`}
                    >
                      <span>{c.name.slice(0, 1)}</span>
                      <div>
                        <strong>{c.name}</strong>
                        <small>
                          {new URL(c.url).hostname.replace(/^www\./, "")}
                        </small>
                      </div>
                    </Link>
                  </td>
                  <td>
                    {established ? (
                      <a
                        href={established.source}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={established.note ?? established.value}
                      >
                        {established.value.split(" · ")[0]}
                        <ExternalLink size={10} />
                      </a>
                    ) : (
                      <span className="muted">
                        {t("확인 필요", "Unverified")}
                      </span>
                    )}
                  </td>
                  <td>
                    {launch ? (
                      <a
                        href={launch.source}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={launch.note ?? launch.value}
                      >
                        {launch.value}
                        <ExternalLink size={10} />
                      </a>
                    ) : (
                      <span className="muted">
                        {t("공식 근거 확인 필요", "Official evidence pending")}
                      </span>
                    )}
                  </td>
                  <td>
                    <span className="company-directory-products">
                      {ref?.products
                        .slice(0, 2)
                        .map((p) => p.title)
                        .join(" / ") ||
                        (productFact ? (
                          <a
                            href={productFact.source}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {productFact.value}
                            <ExternalLink size={10} />
                          </a>
                        ) : (
                          t("제품 자료 확인 필요", "Product evidence pending")
                        ))}
                    </span>
                  </td>
                  <td>
                    <Link
                      className="company-directory-docs"
                      href={`/documents?company=${encodeURIComponent(c.id)}`}
                    >
                      <Files size={13} />
                      {docs.length}
                      <span>{t("개", "")}</span>
                    </Link>
                  </td>
                  <td>
                    <Link
                      className="company-directory-open"
                      href={`/competitors?company=${encodeURIComponent(c.id)}`}
                      aria-label={`${c.name} ${t("기업 상세", "company details")}`}
                    >
                      <ArrowUpRight size={16} />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!companies.length && (
        <p className="inline-empty">
          {t("검색된 기업이 없습니다.", "No matching companies.")}
        </p>
      )}
      <p className="company-directory-note">
        {t(
          "설립·제품 이력은 각각의 원문 기준입니다. 제품 공개일이 제로트러스트 사업 최초 시작일을 의미하지는 않습니다.",
          "Dates retain their individual sources. A product announcement does not establish when zero-trust work first began.",
        )}
      </p>
    </section>
  );
}
