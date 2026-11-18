import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Copy, Home, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Header } from "@/components/mh/Header";
import { deleteProject, listProjects, putProject } from "@/lib/db";
import { HOUSE_TYPES, newProject, uid, type Project, type Unit } from "@/lib/model";
import { usePrefs } from "@/lib/prefs";
import type { TKey } from "@/lib/i18n";

export const Route = createFileRoute("/projects")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "My Projects — MaceHome" },
      { name: "description", content: "Create, open, rename and manage your house design projects." },
      { property: "og:title", content: "My Projects — MaceHome" },
      { property: "og:description", content: "Manage your MaceHome house designs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Projects,
});

function Projects() {
  const { t } = usePrefs();
  const nav = useNavigate();
  const [list, setList] = useState<Project[] | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"recent" | "name">("recent");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", houseType: "modern", unit: "m" as Unit });
  const load = () => listProjects().then(setList);
  useEffect(() => { load(); }, []);

  const create = async (): Promise<void> => {
    if (!form.name.trim()) { toast.error(t("invalid")); return; }
    const p = newProject(form.name.trim(), form.houseType, form.unit);
    await putProject(p);
    nav({ to: "/editor/$id", params: { id: p.id } });
  };
  const shown = (list ?? []).filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.updatedAt - a.updatedAt));

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-7xl px-5 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-3xl font-semibold text-foreground">{t("projects")}</h1>
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition hover:opacity-90"><Plus size={18} /> {t("new_project")}</button>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <label className="flex h-10 flex-1 items-center gap-2 rounded-md border bg-card px-3 text-muted-foreground"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="w-full bg-transparent text-foreground outline-none" /></label>
          <select value={sort} onChange={(e) => setSort(e.target.value as "recent")} className="h-10 rounded-md border bg-card px-3 text-sm text-foreground"><option value="recent">{t("sort_recent")}</option><option value="name">{t("sort_name")}</option></select>
        </div>
        {list === null ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-64 animate-pulse rounded-lg bg-muted" />)}</div>
        ) : shown.length === 0 ? (
          <div className="mt-16 grid place-items-center gap-4 rounded-lg border border-dashed p-16 text-center text-muted-foreground"><Home size={36} />{t("empty")}</div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p, i) => (
              <div key={p.id} className="mh-in group overflow-hidden rounded-lg border bg-card shadow-panel" style={{ animationDelay: `${i * 40}ms` }}>
                <Link to="/editor/$id" params={{ id: p.id }} className="block aspect-[16/10] bg-muted">
                  {p.thumb ? <img src={p.thumb} alt={p.name} className="h-full w-full object-cover transition group-hover:scale-[1.02]" /> : <div className="grid h-full place-items-center text-muted-foreground"><Home size={40} /></div>}
                </Link>
                <div className="flex items-center justify-between gap-2 p-4">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-foreground">{p.name}</div>
                    <div className="text-xs text-muted-foreground">{t(`t_${p.houseType}` as TKey)} · {p.rooms.length} · {new Date(p.updatedAt).toLocaleDateString()}</div>
                  </div>
                  <div className="flex gap-1 text-muted-foreground">
                    <button title={t("rename")} className="rounded p-2 hover:bg-accent hover:text-foreground" onClick={async () => { const n = prompt(t("rename"), p.name); if (n?.trim()) { await putProject({ ...p, name: n.trim(), updatedAt: Date.now() }); load(); } }}><Pencil size={15} /></button>
                    <button title={t("duplicate")} className="rounded p-2 hover:bg-accent hover:text-foreground" onClick={async () => { await putProject({ ...structuredClone(p), id: uid(), name: p.name + " (2)", updatedAt: Date.now() }); load(); }}><Copy size={15} /></button>
                    <button title={t("delete")} className="rounded p-2 hover:bg-destructive/15 hover:text-destructive" onClick={async () => { if (confirm(`${t("delete")}: ${p.name}?`)) { await deleteProject(p.id); load(); } }}><Trash2 size={15} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="mh-in w-full max-w-md rounded-lg border bg-card p-6 shadow-panel" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-semibold text-foreground">{t("new_project")}</h2>
            <label className="mt-5 block text-sm text-muted-foreground">{t("name")}<input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && create()} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-foreground outline-none focus:ring-2 focus:ring-ring" /></label>
            <label className="mt-4 block text-sm text-muted-foreground">{t("house_type")}<select value={form.houseType} onChange={(e) => setForm({ ...form, houseType: e.target.value })} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-foreground">{HOUSE_TYPES.map((h) => <option key={h} value={h}>{t(`t_${h}` as TKey)}</option>)}</select></label>
            <label className="mt-4 block text-sm text-muted-foreground">{t("units")}<select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value as Unit })} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-foreground">{["mm", "cm", "m", "ft"].map((u) => <option key={u}>{u}</option>)}</select></label>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setOpen(false)} className="rounded-md border px-4 py-2 text-foreground hover:bg-accent">{t("cancel")}</button>
              <button onClick={create} className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground hover:opacity-90">{t("create")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
