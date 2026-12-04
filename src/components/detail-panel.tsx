"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  X,
  ExternalLink,
  Bookmark,
  Clock,
  Link2,
  FileSliders,
  Plus,
  Trash2,
} from "lucide-react";
import {
  formatDate,
  matchTerms,
  type Intelligence,
  type Source,
} from "@/lib/domain";
import { stageNames, categoryNames } from "@/lib/navigation";
import { useLocale } from "./context";
import { Button } from "./ui/button";
import { isIncident, incidentControls } from "@/lib/incident";
export function DetailPanel({
  record,
  source,
  onClose,
  onUpdate,
  canWrite,
}: {
  record: Intelligence;
  source?: Source;
  onClose: () => void;
  onUpdate: (patch: Partial<Intelligence>) => void;
  canWrite: boolean;
}) {
  const { t, lang } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState("detail");
  const [notes, setNotes] = useState(record.notes);
  const [owner, setOwner] = useState(record.owner);
  const [stage, setStage] = useState(record.stage);
  const [checklist, setChecklist] = useState(record.checklist ?? []);
  const [newCheckItem, setNewCheckItem] = useState("");
  const [previousRecord, setPreviousRecord] = useState(record);
  if (previousRecord !== record) {
    setPreviousRecord(record);
    if (previousRecord.stage !== record.stage) setStage(record.stage);
    if (previousRecord.checklist !== record.checklist) setChecklist(record.checklist ?? []);
  }
  const updateChecklist = (next: NonNullable<Intelligence["checklist"]>) => {
    setChecklist(next);
    onUpdate({ checklist: next });
  };
  const updateStage = (nextStage: Intelligence["stage"]) => {
    setStage(nextStage);
    onUpdate({ stage: nextStage });
  };
  const defaultChecklist = [
    t("참가신청서 (지정 서식)", "Application form"),
    t("사업계획서 · 발표자료(IR 덱)", "Business plan / IR deck"),
    t("사업자등록증 · 법인등기부등본", "Business registration & corporate registry"),
    t("중소기업·벤처 확인서 등 증빙", "SME / venture certificates"),
  ];
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const matches = matchTerms(record.title + " " + record.summary);
  return (
    <dialog
      ref={dialog}
      className="detail-dialog"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
    >
      <div className="drawer-header">
        <span>
          <Link2 size={14} />
          {t("정보 상세", "Intelligence detail")}
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("닫기", "Close")}
          onClick={onClose}
        >
          <X size={18} />
        </Button>
      </div>
      <div className="drawer-content">
        <div className="detail-tags">
          {record.topic === "unverified-company-candidate" && (
            <span className="tag">
              {t(
                "기업 발굴 후보 · 공식 확인 필요",
                "Discovery candidate · official verification required",
              )}
            </span>
          )}
          <span className="tag">{t(...categoryNames[record.category])}</span>
          <span className="muted">{record.country}</span>
        </div>
        <h2>{record.title}</h2>
        <div className="detail-actions">
          <Button asChild>
            <a href={record.url} target="_blank" rel="noopener noreferrer">
              {t("원문 확인", "Open original")}
              <ExternalLink size={14} />
            </a>
          </Button>
          <Button
            disabled={!canWrite}
            onClick={() => onUpdate({ saved: !record.saved })}
          >
            <Bookmark size={14} fill={record.saved ? "currentColor" : "none"} />
            {record.saved ? t("저장됨", "Saved") : t("관심 정보 저장", "Save")}
          </Button>
          {record.category === "opportunity" && (
            <Button asChild variant="outline">
              <Link
                href={`/decks?opportunity=${encodeURIComponent(record.id)}`}
                onClick={onClose}
              >
                <FileSliders size={14} />
                {t("제출자료 준비", "Prepare IR deck")}
              </Link>
            </Button>
          )}
        </div>
        {record.category === "opportunity" && (
          <div
            className="stage-chip-row"
            role="group"
            aria-label={t("빠른 상태 변경", "Quick stage change")}
          >
            {Object.entries(stageNames).map(([id, n]) => (
              <button
                key={id}
                type="button"
                disabled={!canWrite}
                aria-pressed={stage === id}
                className={stage === id ? "active" : ""}
                onClick={() => updateStage(id as Intelligence["stage"])}
              >
                {t(...n)}
              </button>
            ))}
          </div>
        )}
        <div className="view-tabs compact">
          <button
            className={tab === "detail" ? "selected" : ""}
            onClick={() => setTab("detail")}
          >
            {t("상세 정보", "Details")}
          </button>
          <button
            className={tab === "versions" ? "selected" : ""}
            onClick={() => setTab("versions")}
          >
            {t("변경 이력", "Version history")}{" "}
            <span>{record.versions.length}</span>
          </button>
        </div>
        {tab === "detail" ? (
          <>
            <dl className="metadata">
              <dt>{t("출처", "Source")}</dt>
              <dd>{source?.name ?? record.agency}</dd>
              <dt>{t("기관", "Agency")}</dt>
              <dd>{record.agency}</dd>
              <dt>{t("발행 시각", "Published")}</dt>
              <dd>{formatDate(record.publishedAt, lang)}</dd>
              <dt>{t("마감일", "Deadline")}</dt>
              <dd>{formatDate(record.deadline, lang)}</dd>
              <dt>{t("사업비", "Budget")}</dt>
              <dd>{record.budget || t("미제공", "Not provided")}</dd>
              <dt>{t("수집 시각", "Collected")}</dt>
              <dd>
                {new Date(record.collectedAt).toLocaleString(
                  lang === "ko" ? "ko-KR" : "en-US",
                )}
              </dd>
              <dt>{t("최근 확인", "Last checked")}</dt>
              <dd>
                {new Date(record.lastSeenAt).toLocaleString(
                  lang === "ko" ? "ko-KR" : "en-US",
                )}
              </dd>
            </dl>
            <section className="detail-section">
              <h3>{t("공개된 내용", "Source content")}</h3>
              <p className="source-text">
                {record.summary ||
                  t(
                    "요약을 제공하지 않는 소스입니다. 원문을 확인하세요.",
                    "This source provides no summary. Open the original.",
                  )}
              </p>
            </section>
            {isIncident(record) && (
              <section className="detail-section incident-review">
                <h3>
                  {t(
                    "제로트러스트 관점의 검토 항목",
                    "Zero trust review considerations",
                  )}
                </h3>
                {incidentControls(record.title + " " + record.summary).map(
                  (c) => (
                    <div key={c.control}>
                      <strong>{t(c.control, c.en)}</strong>
                      <p>{c.reason}</p>
                      <small>
                        {t("기사에 포함된 표현", "Reported term")}: {c.evidence}
                      </small>
                    </div>
                  ),
                )}
                <p>
                  {t(
                    "보도에 드러난 표현을 기준으로 정리한 검토 가설입니다. 실제 공격 경로·구성 확인이 필요하며, 제로트러스트 도입만으로 사고 예방을 보장하지 않습니다.",
                    "These are review hypotheses from reported terms. Actual attack paths and configurations require verification; zero trust alone does not guarantee prevention.",
                  )}
                </p>
                <a
                  className="text-link"
                  href="https://csrc.nist.gov/pubs/sp/800/207/final"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  NIST SP 800-207
                  <ExternalLink size={12} />
                </a>
              </section>
            )}
            {record.category === "opportunity" && (
              <section className="detail-section">
                {record.exhibition && (
                  <div className="exhibition-card-dates">
                    <h3>{t("박람회·행사 일정", "Exhibition dates")}</h3>
                    <strong>
                      {formatDate(record.exhibition.startDate, lang)} –{" "}
                      {formatDate(record.exhibition.endDate, lang)}
                    </strong>
                    <span>{record.exhibition.venue}</span>
                    <small>
                      {t(
                        "전시 참가 신청 마감일과 별도입니다.",
                        "Separate from the exhibitor application deadline.",
                      )}
                    </small>
                  </div>
                )}
                <h3>
                  {t(
                    "신청 자격 · 제출서류",
                    "Eligibility & required documents",
                  )}
                </h3>
                <p>
                  {record.eligibility ||
                    t(
                      "상세 자격·서류·입주 조건은 원문 확인이 필요합니다.",
                      "Check the original for eligibility, required documents and office conditions.",
                    )}
                </p>
                <a
                  className="text-link"
                  href={record.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("접수처 · 공고문 확인", "Application & announcement")}
                  <ExternalLink size={13} />
                </a>
              </section>
            )}
            {record.category === "opportunity" && (
              <section className="detail-section">
                <div className="detail-checklist-header">
                  <h3>
                    {t(
                      "제출 서류 체크리스트",
                      "Submission document checklist",
                    )}
                    {checklist.length > 0 && (
                      <span>
                        {checklist.filter((c) => c.done).length}/
                        {checklist.length}
                      </span>
                    )}
                  </h3>
                  {!checklist.length && canWrite && (
                    <button
                      type="button"
                      className="text-link"
                      onClick={() =>
                        updateChecklist(
                          defaultChecklist.map((label, idx) => ({
                            id: `chk-${idx}-${Date.now()}`,
                            label,
                            done: false,
                          })),
                        )
                      }
                    >
                      {t("기본 서류 불러오기", "Load standard items")}
                    </button>
                  )}
                </div>
                {checklist.length > 0 ? (
                  <ul className="detail-checklist">
                    {checklist.map((item) => (
                      <li key={item.id}>
                        <label className={item.done ? "done" : ""}>
                          <input
                            type="checkbox"
                            disabled={!canWrite}
                            checked={item.done}
                            onChange={() =>
                              updateChecklist(
                                checklist.map((c) =>
                                  c.id === item.id
                                    ? { ...c, done: !c.done }
                                    : c,
                                ),
                              )
                            }
                          />
                          <span>{item.label}</span>
                        </label>
                        {canWrite && (
                          <button
                            type="button"
                            aria-label={`${item.label} ${t("삭제", "Remove")}`}
                            onClick={() =>
                              updateChecklist(
                                checklist.filter((c) => c.id !== item.id),
                              )
                            }
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">
                    {t(
                      "공고문 요건을 확인한 뒤 준비할 서류를 등록해 진행 상황을 관리하세요.",
                      "Add required submission documents after reviewing the announcement.",
                    )}
                  </p>
                )}
                {canWrite && checklist.length < 20 && (
                  <div className="detail-checklist-add">
                    <input
                      value={newCheckItem}
                      maxLength={160}
                      onChange={(e) => setNewCheckItem(e.target.value)}
                      placeholder={t(
                        "준비 서류 항목 추가…",
                        "Add submission item…",
                      )}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && newCheckItem.trim()) {
                          e.preventDefault();
                          updateChecklist([
                            ...checklist,
                            {
                              id: crypto.randomUUID(),
                              label: newCheckItem.trim(),
                              done: false,
                            },
                          ]);
                          setNewCheckItem("");
                        }
                      }}
                    />
                    <Button
                      size="sm"
                      type="button"
                      disabled={!newCheckItem.trim()}
                      onClick={() => {
                        if (!newCheckItem.trim()) return;
                        updateChecklist([
                          ...checklist,
                          {
                            id: crypto.randomUUID(),
                            label: newCheckItem.trim(),
                            done: false,
                          },
                        ]);
                        setNewCheckItem("");
                      }}
                    >
                      <Plus size={13} />
                      {t("추가", "Add")}
                    </Button>
                  </div>
                )}
              </section>
            )}
            {Boolean(record.documents?.length) && (
              <section className="detail-section">
                <h3>{t("관련 원문 문서", "Source documents")}</h3>
                {record.documents!.map((d) => (
                  <a
                    key={d.url}
                    className="public-document-link"
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {d.title}
                    <ExternalLink size={13} />
                  </a>
                ))}
              </section>
            )}
            <section className="detail-section">
              <h3>
                {t("Trust Gateway 기술 연관성", "Trust Gateway relevance")}
              </h3>
              {matches.length ? (
                <div className="chip-list">
                  {matches.map((m) => (
                    <span className="tag" key={m}>
                      {m}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="muted">
                  {t(
                    "등록된 기술 용어와 직접 일치하지 않습니다.",
                    "No direct match with the configured technology terms.",
                  )}
                </p>
              )}
              <small className="muted">
                {t(
                  "본문 키워드 기준 · 참여 자격 판단은 별도 검토",
                  "Keyword match only · eligibility requires review",
                )}
              </small>
            </section>
            <form
              className="detail-section edit-form"
              onSubmit={(e) => {
                e.preventDefault();
                onUpdate({ notes, owner });
              }}
            >
              <h3>{t("내부 검토", "Internal review")}</h3>
              <label>
                {t("진행 상태", "Stage")}
                <select
                  aria-label={t("진행 상태", "Stage")}
                  disabled={!canWrite}
                  value={stage}
                  onChange={(e) =>
                    updateStage(e.target.value as Intelligence["stage"])
                  }
                >
                  {Object.entries(stageNames).map(([id, n]) => (
                    <option key={id} value={id}>
                      {t(...n)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("참여 방식", "Participation")}
                <select
                  disabled={!canWrite}
                  value={record.participation}
                  aria-label={t("참여 방식", "Participation")}
                  onChange={(e) =>
                    onUpdate({
                      participation: e.target
                        .value as Intelligence["participation"],
                    })
                  }
                >
                  <option value="unknown">
                    {t("확인 필요", "Needs review")}
                  </option>
                  <option value="solo">
                    {t("단독 참여 검토", "Solo participation")}
                  </option>
                  <option value="consortium">
                    {t("컨소시엄 검토", "Consortium")}
                  </option>
                </select>
              </label>
              <label>
                {t("담당자", "Owner")}
                <input
                  disabled={!canWrite}
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  maxLength={100}
                  placeholder={t("담당자 입력", "Assign an owner")}
                />
              </label>
              <label>
                {t("검토 메모", "Notes")}
                <textarea
                  aria-label={t("검토 메모", "Notes")}
                  disabled={!canWrite}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  maxLength={10000}
                  placeholder={t(
                    "지원 여부, 준비할 서류, 다음 할 일",
                    "Decision, required documents, next steps",
                  )}
                />
              </label>
              <Button disabled={!canWrite} type="submit" variant="default">
                {t("검토 내용 저장", "Save review")}
              </Button>
            </form>
          </>
        ) : (
          <section className="version-list">
            {[...record.versions].reverse().map((v, i) => (
              <div key={v.hash}>
                <h3>
                  <Clock size={14} />
                  {t("버전", "Version")} {record.versions.length - i}
                  <small>{formatDate(v.observedAt, lang)}</small>
                </h3>
                <strong>{v.title}</strong>
                <p>{v.summary || "—"}</p>
                {v.snapshot && (
                  <dl className="metadata">
                    <dt>{t("마감일", "Deadline")}</dt>
                    <dd>{formatDate(v.snapshot.deadline, lang)}</dd>
                    <dt>{t("신청 자격", "Eligibility")}</dt>
                    <dd>
                      {v.snapshot.eligibility || t("미제공", "Not provided")}
                    </dd>
                    <dt>{t("사업비", "Budget")}</dt>
                    <dd>{v.snapshot.budget || t("미제공", "Not provided")}</dd>
                  </dl>
                )}
                {i < record.versions.length - 1 && (
                  <small className="muted">
                    {t(
                      "아래 이전 버전과 원문 내용을 비교할 수 있습니다.",
                      "Compare source text with the previous version below.",
                    )}
                  </small>
                )}
              </div>
            ))}
          </section>
        )}
      </div>
    </dialog>
  );
}
