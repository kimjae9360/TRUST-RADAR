"use client";
import { useState } from "react";
import { ExternalLink, Building2 } from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { institutions, type Institution } from "@/lib/institutions";
import { useLocale } from "./context";
import { Button } from "./ui/button";
const types: Record<string, [string, string]> = {
  policy: ["정책 · 표준", "Policy & standards"],
  funding: ["사업 · 자금 지원", "Business support"],
  research: ["연구 · R&D", "Research & R&D"],
  incubation: ["육성 · 입주", "Incubation & offices"],
  industry: ["산업 · 협력", "Industry & partnerships"],
};
export function InstitutionsView({
  state,
  search,
  onSelect,
}: {
  state: Workspace;
  search: string;
  onSelect: (id: string) => void;
}) {
  const { t } = useLocale();
  const [type, setType] = useState("all");
  const [country, setCountry] = useState("all");
  const [selected, setSelected] = useState<Institution | null>(null);
  const list = institutions.filter(
    (i) =>
      (type === "all" || i.type === type) &&
      (country === "all" || i.country === country) &&
      `${i.name} ${i.role} ${i.action}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="section-toolbar">
        <div className="filters">
          <select
            aria-label={t("기관 유형", "Institution type")}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="all">{t("모든 기관", "All institutions")}</option>
            {Object.entries(types).map(([id, n]) => (
              <option value={id} key={id}>
                {t(...n)}
              </option>
            ))}
          </select>
          <select
            aria-label={t("기관 지역", "Institution region")}
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          >
            <option value="all">{t("모든 지역", "All regions")}</option>
            {["KR", "US", "EU"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <span className="muted">
          {t(
            "기관 기본정보 · 편집 등록",
            "Institution directory · curated reference",
          )}
        </span>
      </div>
      <div className="table-scroll">
        <table className="data-table institution-table">
          <thead>
            <tr>
              {[
                t("기관", "Institution"),
                t("분류", "Type"),
                t("역할", "Role"),
                t("관련 수집", "Related collection"),
              ].map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((i) => (
              <tr key={i.id}>
                <td>
                  <button
                    className="record-title"
                    onClick={() => setSelected(i)}
                  >
                    <Building2 size={17} />
                    <span>
                      <strong>{i.name}</strong>
                      <small>{i.country}</small>
                    </span>
                  </button>
                </td>
                <td>
                  <span className="tag">{t(...types[i.type])}</span>
                </td>
                <td className="institution-role">{i.role}</td>
                <td>
                  {state.sources.find((s) => s.id === i.sourceId)
                    ?.lastSuccess ? (
                    <span className="status success">
                      <i />
                      {t("수집 확인", "Collected")}
                    </span>
                  ) : (
                    <span className="status pending">
                      <i />
                      {t("미연결 · 확인 필요", "Pending review")}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <section className="institution-detail">
          <div className="section-toolbar">
            <h2>{selected.name}</h2>
            <Button onClick={() => setSelected(null)}>
              {t("닫기", "Close")}
            </Button>
          </div>
          <p>{selected.role}</p>
          <p className="muted">{selected.action}</p>
          <a
            className="text-link"
            target="_blank"
            rel="noopener noreferrer"
            href={selected.url}
          >
            {t("공식 홈페이지", "Official website")}
            <ExternalLink size={13} />
          </a>
          <h3>{t("수집된 관련 자료", "Collected related evidence")}</h3>
          {state.records
            .filter((r) => r.sourceId === selected.sourceId)
            .slice(0, 10)
            .map((r) => (
              <button
                className="institution-record"
                key={r.id}
                onClick={() => onSelect(r.id)}
              >
                {r.title}
              </button>
            ))}
          {!state.records.some((r) => r.sourceId === selected.sourceId) && (
            <p className="muted">
              {t(
                "아직 수집된 관련 자료가 없습니다.",
                "No related evidence has been collected yet.",
              )}
            </p>
          )}
        </section>
      )}
    </>
  );
}
