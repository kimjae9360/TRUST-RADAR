"use client";
import { useState } from "react";
import type { IRDeck } from "@/lib/decks";
import { Button } from "./ui/button";
export function IRDeckGenerator({
  providers,
  enabled,
  canWrite,
  onGenerated,
}: {
  providers: {
    id: string;
    label: string;
    model: string;
    configured: boolean;
  }[];
  enabled: boolean;
  canWrite: boolean;
  onGenerated: (deck: IRDeck) => void;
}) {
  const [provider, setProvider] = useState("openai"),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const active = providers.find((p) => p.id === provider);
  return (
    <section className="ir-generator">
      <header>
        <h2>요청으로 IR 초안 만들기</h2>
        <p>
          목적과 확인된 사실을 입력하고, 생성한 슬라이드는 편집기에서
          수정합니다.
        </p>
      </header>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setBusy(true);
          setMessage("");
          try {
            const r = await fetch("/api/decks/generate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                provider,
                title: form.get("title"),
                brief: form.get("brief"),
                audience: form.get("audience"),
                concept: form.get("concept"),
                count: Number(form.get("count")),
                consent: form.get("consent") === "on",
              }),
            });
            const d = await r.json();
            if (!r.ok) throw new Error(d.error);
            onGenerated(d.deck);
          } catch (e) {
            setMessage(e instanceof Error ? e.message : "생성 실패");
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="ir-generator-grid">
          <label>
            작성 도구
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} · {p.configured ? "키 연결됨" : "미연결"}
                </option>
              ))}
            </select>
          </label>
          <label>
            슬라이드 수
            <select name="count" defaultValue="10">
              {[5, 8, 10, 12, 15, 18, 20].map((n) => (
                <option key={n} value={n}>
                  {n}장
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          자료 제목
          <input
            name="title"
            required
            minLength={2}
            maxLength={180}
            placeholder="예: 금융권 협업 제안"
          />
        </label>
        <label>
          누구에게 보여줄 자료인가요?
          <input
            name="audience"
            maxLength={200}
            defaultValue="금융권 투자·협업 심사 담당자"
          />
        </label>
        <label>
          내용과 작성 요청
          <textarea
            name="brief"
            minLength={20}
            maxLength={16000}
            rows={6}
            required
            placeholder="만들 자료의 목적, 포함할 내용, 확인된 제품 기능과 근거를 적어 주세요. 제공하지 않은 실적·고객·투자 수치는 만들지 않습니다."
          />
        </label>
        <label>
          우리 자료의 컨셉
          <textarea
            name="concept"
            rows={2}
            maxLength={1000}
            defaultValue="SYINNOVATION · Trust Gateway. 흰색·먹색·중립 회색, 절제된 청록색. 한 장에 메시지 하나. 간결한 제목과 읽기 쉬운 본문."
          />
        </label>
        <label className="ai-consent">
          <input type="checkbox" name="consent" required />
          입력한 요청과 사실을 선택한 AI 서비스에 전송하는 데 동의합니다. 첨부
          원본은 자동 전송하지 않습니다.
        </label>
        <div className="ir-generator-footer">
          <small>
            {!active?.configured
              ? "Vercel 서버 환경변수에 해당 API 키를 연결하세요."
              : !enabled
                ? "API 키가 연결됐습니다. 서버에서 유료 생성 허용이 필요합니다."
                : `${active.label} · ${active.model} · API 제공자 요금 적용`}
          </small>
          <Button
            type="submit"
            disabled={!canWrite || !active?.configured || !enabled || busy}
          >
            {busy ? "초안 생성 중…" : "슬라이드 초안 만들기"}
          </Button>
        </div>
        {message && (
          <p className="error-text" role="alert">
            {message}
          </p>
        )}
      </form>
    </section>
  );
}
