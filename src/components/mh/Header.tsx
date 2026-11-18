import { Link } from "@tanstack/react-router";
import { Moon, Sun } from "lucide-react";
import { LANGS, type Lang } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-semibold text-foreground">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden><path d="M4 15 16 5l12 10v12H4z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /><path d="M12 27v-8h8v8" fill="var(--primary)" /></svg>
      <span className="text-lg tracking-tight">Mace<span className="text-primary">Home</span></span>
    </Link>
  );
}

export function Prefs() {
  const { lang, setLang, theme, setTheme, t } = usePrefs();
  return (
    <div className="flex items-center gap-2">
      <select aria-label={t("language")} value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="h-9 rounded-md border bg-card px-2 text-sm text-foreground">
        {LANGS.map((l) => <option key={l.code} value={l.code}>{l.flag} {l.label}</option>)}
      </select>
      <button aria-label={t("theme")} onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="grid h-9 w-9 place-items-center rounded-md border bg-card text-foreground transition hover:bg-accent">
        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </div>
  );
}

export function Header() {
  const { t } = usePrefs();
  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <Logo />
        <div className="flex items-center gap-3">
          <Link to="/projects" className="hidden text-sm text-muted-foreground transition hover:text-foreground sm:block">{t("projects")}</Link>
          <Prefs />
        </div>
      </div>
    </header>
  );
}
