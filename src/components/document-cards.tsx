"use client";
import Link from "next/link";
import { ExternalLink, FileText, ArrowUpRight } from "lucide-react";
import { documentKinds, type PublicDocument } from "@/lib/intelligence-index";
import { formatDate } from "@/lib/domain";
import { useLocale } from "./context";
export function DocumentCards({ documents }: { documents: PublicDocument[] }) {
  const { t, lang } = useLocale();
  return (
    <div className="document-card-grid">
      {documents.map((d) => {
        const label = documentKinds.find((k) => k[0] === d.kind)!;
        return (
          <article className="document-card" key={d.downloadUrl??d.url}>
            <div className="document-card-top">
              <span className="file-tile">
                <FileText size={19} />
                {d.format}
              </span>
              <span className="tag">{t(label[1], label[2])}</span>
              {d.year && <span className="document-year">{d.year}</span>}
            </div>
            <a
              className="document-open"
              href={d.downloadUrl??d.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <h3>{d.title}</h3>
              <ArrowUpRight size={16} />
            </a>
            <div className="document-card-publisher">
              {d.companyId ? (
                <Link
                  href={`/competitors?company=${encodeURIComponent(d.companyId)}`}
                >
                  {d.publisher}
                </Link>
              ) : (
                <span>{d.publisher}</span>
              )}
              <small>
                {t("확인", "Observed")} {formatDate(d.collectedAt, lang)}
              </small>
            </div>
            <footer>
              <span>{d.downloadUrl?t('보유본 · '+(d.textAvailable?'본문 검색 가능':d.extractionStatus==='failed'||d.extractionStatus==='unsupported'?'본문 확인 필요':'본문 추출 대기'),'Saved copy · '+(d.textAvailable?'searchable':d.extractionStatus==='failed'||d.extractionStatus==='unsupported'?'text review required':'pending extraction')):t("공개 원문", "Public source")}</span>
              <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer">
                {t("출처 자료실", "Source page")}
                <ExternalLink size={12} />
              </a>
            </footer>
          </article>
        );
      })}
    </div>
  );
}
