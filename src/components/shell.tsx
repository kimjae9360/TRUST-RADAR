"use client";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import {
  Radar,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  Settings2,
  Bell,
  ShieldAlert,
} from "lucide-react";

const PENTEST_URL = "https://trust-radar-sy.vercel.app";
import { sidebarGroups, groupOf } from "@/lib/navigation";
import { useLocale } from "./context";
import { Button } from "./ui/button";

export function Shell({
  view,
  search,
  setSearch,
  unread = 0,
  children,
}: {
  view: string;
  search: string;
  setSearch: (s: string) => void;
  local?: boolean;
  publicMode?: boolean;
  unread?: number;
  children: React.ReactNode;
}) {
  const { t, lang, setLang, dark, setDark } = useLocale();
  const [open, setOpen] = useState(false);
  const drawer = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    drawer.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        toggle.current?.focus();
      }
      if (event.key === "Tab") {
        const items = drawer.current?.querySelectorAll<HTMLElement>(
          "a[href],button:not([disabled])",
        );
        if (!items?.length) return;
        const first = items[0],
          last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const activeGroup = groupOf(view);
  const links = sidebarGroups
    .filter((g) => g.id !== "settings")
    .map((g) => {
      const active = activeGroup?.id === g.id;
      return (
        <Link
          href={g.href}
          key={g.id}
          onClick={() => setOpen(false)}
          className={`nav-link ${active ? "active" : ""}`}
          aria-current={active ? "page" : undefined}
        >
          <g.icon size={17} />
          <span>{t(g.ko, g.en)}</span>
        </Link>
      );
    });
  const settingsActive = activeGroup?.id === "settings";
  const brand = (
    <Link href="/" className="brand" onClick={() => setOpen(false)}>
      <span className="brand-symbol">
        <Radar size={24} />
      </span>
      <span>
        TRUST RADAR<small>SYINNOVATION</small>
      </span>
    </Link>
  );
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        {t("본문으로 이동", "Skip to content")}
      </a>
      <aside className="desktop-sidebar">
        {brand}
        <nav
          className="primary-navigation"
          aria-label={t("주 메뉴", "Main navigation")}
        >
          {links}
        </nav>
        <div className="desktop-sidebar-bottom">
          <a
            href={PENTEST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="nav-link"
          >
            <ShieldAlert size={17} />
            <span>{t("모의해킹", "Pentest")}</span>
          </a>
          <Link
            href="/manage"
            className={`nav-link ${settingsActive ? "active" : ""}`}
            aria-current={settingsActive ? "page" : undefined}
          >
            <Settings2 size={17} />
            <span>{t("설정", "Settings")}</span>
          </Link>
        </div>
      </aside>
      <header className="site-header">
        <div className="site-header-inner">
          {brand}
          <div className="desktop-header-search">
            <label>
              <Search size={15} />
              <input
                aria-label={t("전체 검색", "Search workspace")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(
                  "제목, 기관, 키워드 검색…",
                  "Search titles, agencies, keywords…",
                )}
              />
              {search && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label={t("검색 지우기", "Clear search")}
                  onClick={() => setSearch("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>
          </div>
          <div className="header-tools">
            <Link
              href="/notifications"
              className="bell-link"
              aria-label={
                unread
                  ? t(`알림 ${unread}건 읽지 않음`, `${unread} unread notifications`)
                  : t("알림", "Notifications")
              }
            >
              <Bell size={17} />
              {unread ? <b>{unread > 99 ? "99+" : unread}</b> : null}
            </Link>
            <button
              onClick={() => setLang(lang === "ko" ? "en" : "ko")}
              className="language"
              aria-label={t("영어로 전환", "Switch to Korean")}
            >
              {lang === "ko" ? "KO" : "EN"}
            </button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t(
                dark ? "라이트 모드" : "다크 모드",
                dark ? "Light mode" : "Dark mode",
              )}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="mobile-menu"
              ref={toggle}
              aria-label={t(
                open ? "메뉴 닫기" : "메뉴 열기",
                open ? "Close menu" : "Open menu",
              )}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              onClick={() => setOpen(!open)}
            >
              {open ? <X size={21} /> : <Menu size={21} />}
            </Button>
          </div>
        </div>
      </header>
      {open && (
        <>
          <button
            className="mobile-scrim"
            aria-label={t("메뉴 닫기", "Close menu")}
            onClick={() => setOpen(false)}
          />
          <aside
            ref={drawer}
            role="dialog"
            aria-modal="true"
            className="sidebar is-open"
            id="mobile-navigation"
            aria-label={t("모바일 메뉴", "Mobile navigation")}
          >
            <div className="mobile-drawer-heading">
              {brand}
              <Button
                size="icon"
                variant="ghost"
                aria-label={t("탐색 닫기", "Close navigation")}
                onClick={() => setOpen(false)}
              >
                <X size={18} />
              </Button>
            </div>
            <nav aria-label={t("모바일 주 메뉴", "Mobile main navigation")}>
              <div className="nav-group">{links}</div>
            </nav>
            <div className="sidebar-bottom">
              <a
                href={PENTEST_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-link"
                onClick={() => setOpen(false)}
              >
                <ShieldAlert size={17} />
                {t("모의해킹", "Pentest")}
              </a>
              <Link
                href="/manage"
                className="nav-link"
                onClick={() => setOpen(false)}
              >
                <Settings2 size={17} />
                {t("설정", "Settings")}
              </Link>
            </div>
          </aside>
        </>
      )}
      <div className={`workspace view-${view}`}>
        <div className="topbar">
          <div className="global-search">
            <Search size={15} />
            <input
              aria-label={t("전체 검색", "Search workspace")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                "제목, 기관, 키워드 검색…",
                "Search titles, agencies, keywords…",
              )}
            />
            {search ? (
              <button
                type="button"
                className="search-clear"
                aria-label={t("검색 지우기", "Clear search")}
                onClick={() => setSearch("")}
              >
                <X size={13} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
        </div>
        <main id="main">{children}</main>
      </div>
      <nav
        className="mobile-bottom-nav"
        aria-label={t("모바일 빠른 이동", "Mobile quick navigation")}
      >
        {sidebarGroups.map((g) => {
          const active = activeGroup?.id === g.id;
          return (
            <Link
              key={g.id}
              href={g.href}
              className={active ? "active" : ""}
              aria-label={`${t("빠른 이동:", "Quick:")} ${t(g.ko, g.en)}`}
              aria-current={active ? "page" : undefined}
            >
              <g.icon size={17} />
              <span>{t(g.ko, g.en)}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
