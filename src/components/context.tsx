"use client";
import { createContext, useContext, useState, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
type Locale = {
  lang: "ko" | "en";
  setLang: (l: "ko" | "en") => void;
  t: (ko: string, en: string) => string;
  dark: boolean;
  setDark: (v: boolean) => void;
};
const Context = createContext<Locale>(null!);
export const useLocale = () => useContext(Context);
export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  const [lang, setLang] = useState<"ko" | "en">("ko");
  // Light is the default. The key carries a version so browsers that stored the old dark default start light once;
  // an explicit dark selection made afterwards is kept.
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      const storedLang = localStorage.getItem("radar-lang");
      if (storedLang === "en") setLang("en");
      setDark(localStorage.getItem("radar-theme-v2") === "dark");
      setReady(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    if (ready) {
      localStorage.setItem("radar-lang", lang);
      localStorage.setItem("radar-theme-v2", dark ? "dark" : "light");
    }
  }, [lang, dark, ready]);
  return (
    <QueryClientProvider client={client}>
      <Context.Provider
        value={{
          lang,
          setLang,
          t: (ko, en) => (lang === "ko" ? ko : en),
          dark,
          setDark,
        }}
      >
        {children}
      </Context.Provider>
    </QueryClientProvider>
  );
}
