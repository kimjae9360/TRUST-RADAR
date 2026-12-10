"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  ArrowUpRight,
  ExternalLink,
  Files,
  LayoutGrid,
  List,
} from "lucide-react";
import type { Company } from "@/lib/domain";
import { companyFacts } from "@/lib/company-facts";
import type { PublicDocument } from "@/lib/intelligence-index";
import references from "@/lib/company-references.json";
import { companyLogos } from "@/lib/company-logos";
import { useLocale } from "./context";

// The chosen view stays on this browser. Cards unless the visitor picked the list.
const VIEW_KEY = "radar-company-view";
const VIEW_EVENT = "radar-company-view";
function watchView(changed: () => void) {
  window.addEventListener(VIEW_EVENT, changed);
  window.addEventListener("storage", changed);
  return () => {
    window.removeEventListener(VIEW_EVENT, changed);
    window.removeEventListener("storage", changed);
  };
}
function chooseView(view: "card" | "list") {
  localStorage.setItem(VIEW_KEY, view);
  window.dispatchEvent(new Event(VIEW_EVENT));
}

/** What both views show about one company. */
function summary(c: Company) {
  const facts = companyFacts[c.id] ?? [];
  return {
    established: facts.find((f) => f.label === "설립"),
    launch: facts.find((f) =>
      /ZTNA 공개|ZT 제품 출시|ZPA 공개|Access 공개|ZTNA 제품 이력|제로트러스트|접근통제 제품|접근보안 제품/.test(
        f.label,
      ),
    ),
    products: references
      .find((r) => r.companyId === c.id)
      ?.products.slice(0, 2)
      .map((p) => p.title)
      .join(" / "),
    productFact: facts.find((f) => /^(주요 제품|제품군|플랫폼)$/.test(f.label)),
    host: new URL(c.url).hostname.replace(/^www\./, ""),
    detail: `/competitors?company=${encodeURIComponent(c.id)}`,
  };
}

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
  const view = useSyncExternalStore(
    watchView,
    () => localStorage.getItem(VIEW_KEY) ?? "card",
    () => "card",
  );
  const fact = (
    f: { value: string; source: string; note?: string },
    text = f.value,
  ) => (
    <a
      href={f.source}
      target="_blank"
      rel="noopener noreferrer"
      title={f.note ?? f.value}
    >
      {text}
      <ExternalLink size={10} />
    </a>
  );
  const established = (s: ReturnType<typeof summary>) =>
    s.established ? (
      fact(s.established, s.established.value.split(" · ")[0])
    ) : (
      <span className="muted">{t("확인 필요", "Unverified")}</span>
    );
  const launch = (s: ReturnType<typeof summary>) =>
    s.launch ? (
      fact(s.launch)
    ) : (
      <span className="muted">
        {t("공식 근거 확인 필요", "Official evidence pending")}
      </span>
    );
  const products = (s: ReturnType<typeof summary>) =>
    s.products ||
    (s.productFact
      ? fact(s.productFact)
      : t("제품 자료 확인 필요", "Product evidence pending"));
  const documentsLink = (c: Company) => (
    <Link
      className="company-directory-docs"
      href={`/documents?company=${encodeURIComponent(c.id)}`}
    >
      <Files size={13} />
      {documents.filter((d) => d.companyId === c.id).length}
      <span>{t("개", "")}</span>
    </Link>
  );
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
        <div
          className="company-view-switch"
          role="group"
          aria-label={t("보기 방식", "View")}
        >
          <button
            type="button"
            aria-pressed={view !== "list"}
            onClick={() => chooseView("card")}
          >
            <LayoutGrid size={14} />
            {t("카드형", "Cards")}
          </button>
          <button
            type="button"
            aria-pressed={view === "list"}
            onClick={() => chooseView("list")}
          >
            <List size={14} />
            {t("리스트형", "List")}
          </button>
        </div>
      </div>
      {view !== "list" && (
        <ul className="company-cards">
          {companies.map((c) => {
            const s = summary(c);
            return (
              <li key={c.id}>
                <Link
                  className="company-card-logo"
                  href={s.detail}
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  <span>{c.name.slice(0, 1)}</span>
                  {companyLogos[c.id] && (
                    // Linked from the company's own site, not copied.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={companyLogos[c.id]}
                      alt=""
                      referrerPolicy="no-referrer"
                      onLoad={(e) =>
                        e.currentTarget.parentElement?.classList.add("has-logo")
                      }
                      onError={(e) => e.currentTarget.remove()}
                    />
                  )}
                </Link>
                <Link className="company-card-name" href={s.detail}>
                  <strong>{c.name}</strong>
                  <small>{s.host}</small>
                </Link>
                <dl>
                  <dt>{t("설립", "Established")}</dt>
                  <dd>{established(s)}</dd>
                  <dt>{t("접근보안 이력", "Access milestone")}</dt>
                  <dd>{launch(s)}</dd>
                  <dt>{t("주요 제품", "Products")}</dt>
                  <dd>{products(s)}</dd>
                </dl>
                <footer>
                  {documentsLink(c)}
                  <Link
                    href={s.detail}
                    aria-label={`${c.name} ${t("기업 상세", "company details")}`}
                  >
                    {t("상세 보기", "Details")}
                    <ArrowUpRight size={14} />
                  </Link>
                </footer>
              </li>
            );
          })}
        </ul>
      )}
      {view === "list" && (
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
                const s = summary(c);
                return (
                  <tr key={c.id}>
                    <td>
                      <Link className="company-directory-name" href={s.detail}>
                        <span>{c.name.slice(0, 1)}</span>
                        <div>
                          <strong>{c.name}</strong>
                          <small>{s.host}</small>
                        </div>
                      </Link>
                    </td>
                    <td>{established(s)}</td>
                    <td>{launch(s)}</td>
                    <td>
                      <span className="company-directory-products">
                        {products(s)}
                      </span>
                    </td>
                    <td>{documentsLink(c)}</td>
                    <td>
                      <Link
                        className="company-directory-open"
                        href={s.detail}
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
      )}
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
