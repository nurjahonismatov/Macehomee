import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Box, Footprints, Ruler, Sofa } from "lucide-react";
import hero from "@/assets/hero-house.jpg";
import interior from "@/assets/interior.jpg";
import { Header } from "@/components/mh/Header";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MaceHome — Design and walk through your dream house" },
      { name: "description", content: "Free 2D floor plan and 3D house designer: exact dimensions, furniture, wallpapers, floors, and first-person walk mode." },
      { property: "og:title", content: "MaceHome — Design and walk through your dream house" },
      { property: "og:description", content: "Free 2D floor plan and 3D house designer in your browser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const { t } = usePrefs();
  const feats = [
    { i: Ruler, a: t("f2d_t"), b: t("f2d_d") },
    { i: Box, a: t("f3d_t"), b: t("f3d_d") },
    { i: Sofa, a: t("fint_t"), b: t("fint_d") },
    { i: Footprints, a: t("fwalk_t"), b: t("fwalk_d") },
  ];
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <section className="relative overflow-hidden">
        <img src={hero} alt="Modern house at dusk" width={1600} height={912} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/10" />
        <div className="relative mx-auto max-w-7xl px-5 py-28 md:py-40">
          <div className="mh-in max-w-2xl">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-primary">MaceHome · 2D + 3D</p>
            <h1 className="text-4xl font-semibold leading-[1.05] text-foreground md:text-6xl">{t("hero_title")}</h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">{t("hero_sub")}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/projects" className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-panel transition hover:-translate-y-0.5 hover:opacity-95">{t("start")} <ArrowRight size={18} className="rtl:rotate-180" /></Link>
              <a href="#features" className="inline-flex items-center rounded-md border bg-card/70 px-6 py-3 font-semibold text-foreground backdrop-blur transition hover:bg-card">{t("explore")}</a>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-5 py-24">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {feats.map(({ i: Icon, a, b }, k) => (
            <div key={k} className="mh-in rounded-lg border bg-card p-6 shadow-panel transition hover:-translate-y-1" style={{ animationDelay: `${k * 80}ms` }}>
              <div className="mb-5 grid h-11 w-11 place-items-center rounded-md bg-accent text-accent-foreground"><Icon size={20} /></div>
              <h3 className="text-lg font-semibold text-foreground">{a}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-24 md:grid-cols-2">
        <img src={interior} alt="Living room interior" loading="lazy" width={1200} height={912} className="rounded-lg object-cover shadow-panel" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">{t("interior")} · {t("exterior")}</p>
          <h2 className="mt-3 text-3xl font-semibold text-foreground md:text-4xl">{t("how")}</h2>
          <ol className="mt-8 space-y-5">
            {[t("s1"), t("s2"), t("s3"), t("s4")].map((s, i) => (
              <li key={i} className="flex items-center gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border font-semibold text-primary">{i + 1}</span>
                <span className="text-lg text-foreground">{s}</span>
              </li>
            ))}
          </ol>
          <Link to="/projects" className="mt-10 inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:opacity-90">{t("start")} <ArrowRight size={18} className="rtl:rotate-180" /></Link>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm text-muted-foreground">
          <span>© 2026 MaceHome</span><span>{t("footer")}</span>
        </div>
      </footer>
    </div>
  );
}
