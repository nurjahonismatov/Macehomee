import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { translate, type Lang, type TKey } from "./i18n";

type Ctx = { lang: Lang; setLang: (l: Lang) => void; theme: "dark" | "light"; setTheme: (t: "dark" | "light") => void; t: (k: TKey) => string };
const C = createContext<Ctx | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangS] = useState<Lang>("uz");
  const [theme, setThemeS] = useState<"dark" | "light">("dark");
  useEffect(() => {
    const l = localStorage.getItem("mh-lang") as Lang | null;
    const th = localStorage.getItem("mh-theme") as "dark" | "light" | null;
    if (l) setLangS(l);
    if (th) setThemeS(th);
  }, []);
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle("dark", theme === "dark");
    el.lang = lang;
    el.dir = lang === "ar" ? "rtl" : "ltr";
  }, [theme, lang]);
  const setLang = (l: Lang) => { setLangS(l); localStorage.setItem("mh-lang", l); };
  const setTheme = (t: "dark" | "light") => { setThemeS(t); localStorage.setItem("mh-theme", t); };
  return <C.Provider value={{ lang, setLang, theme, setTheme, t: (k) => translate(lang, k) }}>{children}</C.Provider>;
}
export function usePrefs() {
  const c = useContext(C);
  if (!c) throw new Error("PrefsProvider missing");
  return c;
}
