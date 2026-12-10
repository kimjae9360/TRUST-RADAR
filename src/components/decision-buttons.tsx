"use client";
import type { Intelligence } from "@/lib/domain";
import { fitNames, type fitVerdict } from "@/lib/intelligence-index";
import { useLocale } from "./context";

/** 지원함 / 안 함. Pressing the chosen one again clears it. */
export function DecisionButtons({
  record,
  onChange,
}: {
  record: Intelligence;
  onChange: (decision: NonNullable<Intelligence["decision"]>) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="decision-buttons" role="group" aria-label={t("지원 여부", "Decision")}>
      {([
        ["applied", "지원함", "Applied"],
        ["skipped", "안 함", "Skip"],
      ] as const).map(([value, ko, en]) => (
        <button
          key={value}
          type="button"
          aria-pressed={record.decision === value}
          onClick={() => onChange(record.decision === value ? "none" : value)}
        >
          {t(ko, en)}
        </button>
      ))}
    </div>
  );
}

/** Business age and region against the company profile. */
export function FitBadge({ verdict }: { verdict: ReturnType<typeof fitVerdict> }) {
  const { t } = useLocale();
  if (!verdict) return null;
  return <span className={`fit-badge ${verdict}`}>{t(fitNames[verdict][0], fitNames[verdict][1])}</span>;
}
