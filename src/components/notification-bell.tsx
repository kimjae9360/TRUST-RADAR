"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { formatDate, type Workspace } from "@/lib/domain";
import { useLocale } from "./context";

/** The bell opens the latest alerts in place; the full list stays under settings. */
export function NotificationBell({
  notifications,
  onOpen,
  onReadAll,
}: {
  notifications: Workspace["notifications"];
  onOpen: (recordId: string) => void;
  onReadAll?: () => void;
}) {
  const { t, lang } = useLocale();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const unread = notifications.filter((n) => !n.read).length;
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div className="bell" ref={box}>
      <button
        type="button"
        className="bell-link"
        aria-expanded={open}
        aria-controls="bell-panel"
        aria-label={
          unread
            ? t(
                `알림 ${unread}건 읽지 않음`,
                `${unread} unread notifications`,
              )
            : t("알림", "Notifications")
        }
        onClick={() => setOpen(!open)}
      >
        <Bell size={17} />
        {unread ? <b>{unread > 99 ? "99+" : unread}</b> : null}
      </button>
      {open && (
        <div
          className="bell-panel"
          id="bell-panel"
          role="region"
          aria-label={t("최근 알림", "Recent notifications")}
        >
          <header>
            <strong>{t("알림", "Notifications")}</strong>
            {onReadAll && unread > 0 && (
              <button type="button" onClick={onReadAll}>
                {t("모두 읽음", "Mark all read")}
              </button>
            )}
          </header>
          {notifications.length ? (
            <ul>
              {notifications.slice(0, 5).map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={n.read ? "" : "unread"}
                    onClick={() => {
                      setOpen(false);
                      if (n.recordId) onOpen(n.recordId);
                    }}
                  >
                    <span>{n.title}</span>
                    <small>{formatDate(n.createdAt, lang)}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("새 알림이 없습니다.", "No notifications.")}</p>
          )}
          <Link href="/notifications" onClick={() => setOpen(false)}>
            {t("전체 알림 보기", "See all notifications")}
            {notifications.length > 5 ? ` (${notifications.length})` : ""}
          </Link>
        </div>
      )}
    </div>
  );
}
