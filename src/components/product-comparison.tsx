"use client";
import { useState } from "react";
import { ExternalLink, PencilLine } from "lucide-react";
import type { Workspace } from "@/lib/domain";
import { comparisonFeatures, publicFeatureEvidence } from "@/lib/company-facts";
import { formatDate, safePublicUrl } from "@/lib/domain";
import { useLocale } from "./context";
import { Button } from "./ui/button";
export function ProductComparison({
  state,
  companyId,
  action,
  canAdmin,
}: {
  state: Workspace;
  companyId: string;
  action: (v: Record<string, unknown>) => void;
  canAdmin: boolean;
}) {
  const { t, lang } = useLocale();
  const [peer, setPeer] = useState(companyId);
  const [editing, setEditing] = useState<string | null>(null);
  const entries = [...publicFeatureEvidence, ...(state.productEvidence ?? [])];
  const evidence = (id: string, key: string) =>
    entries.filter((e) => e.companyId === id && e.feature === key).at(-1);
  return (
    <section className="product-comparison">
      <div className="comparison-heading">
        <div>
          <h3>{t("제품 기능·근거 비교", "Product evidence comparison")}</h3>
          <p>
            {t(
              "제조사 공개 설명과 내부 확인 자료를 제품 단위로 비교합니다.",
              "Compare manufacturer disclosures and internal evidence by product.",
            )}
          </p>
        </div>
        <select
          aria-label={t("비교 기업", "Compare company")}
          value={peer}
          onChange={(e) => {
            setPeer(e.target.value);
            setEditing(null);
          }}
        >
          {state.companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="table-scroll">
        <table className="comparison-table">
          <thead>
            <tr>
              <th>{t("비교 항목", "Capability")}</th>
              <th>
                SYINNOVATION<small>Trust Gateway</small>
              </th>
              <th>
                {state.companies.find((c) => c.id === peer)?.name}
                <small>
                  {entries.find((e) => e.companyId === peer)?.product ??
                    t("제품·근거 확인 필요", "Product evidence pending")}
                </small>
              </th>
            </tr>
          </thead>
          <tbody>
            {comparisonFeatures.map(([key, ko, en]) => (
              <tr key={key}>
                <th>{t(ko, en)}</th>
                {["syinnovation", peer].map((id) => {
                  const e = evidence(id, key);
                  return (
                    <td key={id}>
                      <span
                        className={`evidence-state ${e?.status ?? "unknown"}`}
                      >
                        {e?.status === "confirmed"
                          ? id === "syinnovation"
                            ? t("내부 문서 근거", "Internal document evidence")
                            : t("공개 근거", "Public evidence")
                          : e?.status === "planned"
                            ? t("계획", "Planned")
                            : t("확인 필요", "Unverified")}
                      </span>
                      <p>
                        {e?.value ||
                          t("검증 자료 미등록", "Evidence not registered")}
                      </p>
                      {e?.source && (
                        <div className="feature-source">
                          {safePublicUrl(e.source) || /^\/api\/documents\?id=[a-f0-9-]+(?:&inline=1)?(?:#page=\d+)?$/i.test(e.source) ? (
                            <a
                              href={e.source}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {t("근거 원문", "Source")}
                              <ExternalLink size={11} />
                            </a>
                          ) : (
                            <span>{e.source}</span>
                          )}
                          <small>{formatDate(e.checkedAt, lang)}</small>
                        </div>
                      )}
                      {id === "syinnovation" && canAdmin && (
                        <button
                          className="edit-feature"
                          onClick={() =>
                            setEditing(editing === key ? null : key)
                          }
                        >
                          <PencilLine size={11} />
                          {t("근거 입력", "Edit evidence")}
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <form
          className="feature-evidence-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            action({
              action: "product-evidence",
              companyId: "syinnovation",
              feature: editing,
              product: "Trust Gateway",
              ...Object.fromEntries(f.entries()),
            });
            setEditing(null);
          }}
        >
          <h4>
            {
              comparisonFeatures.find((f) => f[0] === editing)?.[
                lang === "ko" ? 1 : 2
              ]
            }
          </h4>
          <label>
            {t("확인 상태", "Status")}
            <select
              name="status"
              defaultValue={
                evidence("syinnovation", editing)?.status ?? "unknown"
              }
            >
              <option value="unknown">{t("확인 필요", "Unverified")}</option>
              <option value="confirmed">{t("내부 확인", "Confirmed")}</option>
              <option value="planned">{t("개발 계획", "Planned")}</option>
            </select>
          </label>
          <label>
            {t("기능·제약 조건", "Capability and limitations")}
            <textarea
              name="value"
              maxLength={700}
              defaultValue={evidence("syinnovation", editing)?.value ?? ""}
            />
          </label>
          <label>
            {t("근거 문서·검증 기록", "Evidence record")}
            <input
              name="source"
              maxLength={1000}
              defaultValue={evidence("syinnovation", editing)?.source ?? ""}
            />
          </label>
          <Button variant="default" type="submit">
            {t("비교 근거 저장", "Save evidence")}
          </Button>
        </form>
      )}
      <p className="library-note">
        {t(
          "자료 미등록은 미지원을 뜻하지 않습니다. 제조사 설명은 독립 시험 결과와 구분하며 버전·구성·라이선스를 확인해야 합니다.",
          "Missing evidence does not mean unsupported. Check versions, configuration and licensing; manufacturer disclosures are not independent tests.",
        )}
      </p>
    </section>
  );
}
