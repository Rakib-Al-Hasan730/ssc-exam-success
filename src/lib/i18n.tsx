import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
type Lang = "en" | "bn";
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ssc-exam-success-language");
      if (saved === "en" || saved === "bn") setLang(saved);
    } catch { /* Keep the default language when storage is unavailable. */ }
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    try { window.localStorage.setItem("ssc-exam-success-language", lang); }
    catch { /* Language switching still works for the current session. */ }
  }, [lang]);
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}
export function useLang() {
  const { lang, setLang } = useContext(Ctx);
  return { lang, setLang, t: (en: string, bn: string) => (lang === "bn" ? bn : en) };
}
