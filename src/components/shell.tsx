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
  ShieldCheck,
  Settings2,
} from "lucide-react";
import { navigation } from "@/lib/navigation";
import { manageViews } from "./hub-view";
import { useLocale } from "./context";
import { Button } from "./ui/button";

export function Shell({
  view,
  search,
  setSearch,
  local,
  publicMode = false,
  children,
}: {
  view: string;
  search: string;
  setSearch: (s: string) => void;
  local: boolean;
  publicMode?: boolean;
  unread: number;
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
  const current = navigation.find((n) => n.id === view) ?? navigation[0];
  const menu = [
    "overview",
    "opportunities",
    "competitors",
    "news",
    "decks",
    "documents",
    "reports",
  ];
  const shortEnglish: Record<string, string> = {
    overview: "Dashboard",
    opportunities: "Opportunities",
    competitors: "Competitors",
    news: "News",
    decks: "IR decks",
    documents: "Library",
    reports: "Reports",
  };
  const links = menu.map((id) => {
    const n = navigation.find((n) => n.id === id)!;
    return (
      <Link
        href={id === "overview" ? "/" : `/${id}`}
        key={id}
        onClick={() => setOpen(false)}
        className={`nav-link ${id === view ? "active" : ""}`}
        aria-current={id === view ? "page" : undefined}
      >
        <n.icon size={17} />
        <span>
          {t(id === "competitors" ? "경쟁사" : n.ko, shortEnglish[id])}
        </span>
      </Link>
    );
  });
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
          <Link
            href="/manage"
            className={`nav-link ${manageViews.includes(view) || view === "manage" ? "active" : ""}`}
          >
            <Settings2 size={16} />
            {t("업무·설정", "Workspace & settings")}
          </Link>
          <span>
            <ShieldCheck size={13} />
            {publicMode
              ? t("공개 열람", "Public reading")
              : t("승인된 사용자 전용", "Approved members only")}
          </span>
          <Link href="/settings" className="account-link">
            SYINNOVATION
            <small>
              {local
                ? t("로컬 작업 환경", "Local workspace")
                : t("사내 워크스페이스", "Internal workspace")}
            </small>
          </Link>
        </div>
      </aside>
      <header className="site-header">
        <div className="site-header-inner">
          {brand}
          <div className="desktop-header-search">
            <span>
              {view === "decks"
                ? t("자료실 / 사내 IR 덱", "Library / Internal IR decks")
                : t(current.ko, current.en)}
            </span>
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
              href="/manage"
              className={`header-manage ${manageViews.includes(view) || view === "manage" ? "active" : ""}`}
            >
              <Settings2 size={15} />
              <span>{t("관리", "Manage")}</span>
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
              <Link
                href="/manage"
                className="nav-link"
                onClick={() => setOpen(false)}
              >
                <Settings2 size={17} />
                {t("업무·설정", "Workspace & settings")}
              </Link>
              <span className="private-note">
                <ShieldCheck size={14} />
                {publicMode
                  ? t("공개 열람", "Public reading")
                  : t("승인된 사용자 전용", "Approved members only")}
              </span>
              <Link
                href="/settings"
                className="profile"
                onClick={() => setOpen(false)}
              >
                SYINNOVATION
                <small>
                  {local
                    ? t("로컬 작업 환경", "Local workspace")
                    : t("사내 워크스페이스", "Internal workspace")}
                </small>
              </Link>
            </div>
          </aside>
        </>
      )}
      <div className={`workspace view-${view}`}>
        <div className="topbar">
          <div className="breadcrumb">
            <Link href="/">TRUST RADAR</Link>
            <span>/</span>
            {view === "decks" ? (
              <>
                <Link href="/documents">{t("자료실", "Library")}</Link>
                <span>/</span>
                <strong>{t("사내 IR 덱", "Internal IR decks")}</strong>
              </>
            ) : (
              <strong>{t(current.ko, current.en)}</strong>
            )}
          </div>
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
        {[
          "overview",
          "opportunities",
          "competitors",
          "documents",
          "reports",
        ].map((id) => {
          const n = navigation.find((item) => item.id === id)!;
          const active = id === view;
          const mobileLabel: Record<string, string> = {
            overview: t("홈", "Home"),
            opportunities: t("사업기회", "Grants"),
            competitors: t("기업분석", "Peers"),
            documents: t("자료실", "Library"),
            reports: t("보고서", "Reports"),
          };
          return (
            <Link
              key={id}
              href={id === "overview" ? "/" : `/${id}`}
              className={active ? "active" : ""}
              aria-label={`${t("빠른 이동:", "Quick:")} ${mobileLabel[id]}`}
              aria-current={active ? "page" : undefined}
            >
              <n.icon size={17} />
              <span>{mobileLabel[id]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
