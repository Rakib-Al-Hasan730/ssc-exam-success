import { createContext, useContext, useState, type ReactNode } from "react";
type Lang = "en" | "bn";
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}
export function useLang() {
  const { lang, setLang } = useContext(Ctx);
  return { lang, setLang, t: (en: string, bn: string) => (lang === "bn" ? bn : en) };
}
