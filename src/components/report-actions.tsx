"use client";
import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { splitForKakao } from "@/lib/kakao";
import { useLocale } from "./context";
import { Button } from "./ui/button";

export function downloadFile(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Download button plus a KakaoTalk summary that is copied in 200-character parts. */
export function ReportActions({
  downloadLabel,
  onDownload,
  kakao,
}: {
  downloadLabel: string;
  onDownload: () => void | Promise<void>;
  kakao: string;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const parts = splitForKakao(kakao);
  const copy = async (index: number) => {
    await navigator.clipboard.writeText(index < 0 ? kakao : parts[index]);
    setCopied(index);
  };
  return (
    <div className="report-actions">
      <div className="report-actions-bar">
        <Button variant="default" onClick={() => void onDownload()}>
          <Download size={15} />
          {downloadLabel}
        </Button>
        <Button aria-expanded={open} onClick={() => setOpen(!open)}>
          <Copy size={15} />
          {t("카카오톡 요약", "KakaoTalk summary")}
        </Button>
      </div>
      {open && (
        <section className="kakao-panel" aria-label={t("카카오톡 요약", "KakaoTalk summary")}>
          <header>
            <p>
              {t(
                "자동 전송은 하지 않습니다. 복사해서 직접 보내세요.",
                "Nothing is sent automatically. Copy and send it yourself.",
              )}
            </p>
            <Button size="sm" onClick={() => void copy(-1)}>
              {copied === -1 ? <Check size={14} /> : <Copy size={14} />}
              {t("전체 복사", "Copy all")}
            </Button>
          </header>
          <ol>
            {parts.map((part, i) => (
              <li key={part}>
                <pre>{part}</pre>
                <Button size="sm" onClick={() => void copy(i)}>
                  {copied === i ? t("복사됨", "Copied") : t("복사", "Copy")}
                </Button>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
