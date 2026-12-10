"use client";
import Link from "next/link";
import { groupOf, sectionTabs } from "@/lib/navigation";
import { useLocale } from "./context";

/** Tabs for screens that share one sidebar entry (library: documents + reports + IR decks, settings). */
export function SectionTabs({ view, showIr }: { view: string; showIr: boolean }) {
  const { t } = useLocale();
  const group = groupOf(view);
  const tabs = group ? sectionTabs[group.id] : undefined;
  if (!tabs) return null;
  return (
    <nav className="section-tabs" aria-label={t(group!.ko, group!.en)}>
      {tabs.filter(([id]) => showIr || id !== "decks").map(([id, ko, en]) => (
        <Link
          key={id}
          href={`/${id}`}
          className={id === view ? "selected" : ""}
          aria-current={id === view ? "page" : undefined}
        >
          {t(ko, en)}
        </Link>
      ))}
    </nav>
  );
}
