import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Camera, DoorOpen, Download, Footprints, Grid3x3, LayoutPanelLeft, MousePointer2, PanelsTopLeft, Redo2, Save, Square, SquareDashed, Undo2, Upload, Box, AppWindow } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Plan2D, roomAt, type Sel, type Tool } from "@/components/mh/Plan2D";
import { PropsPanel } from "@/components/mh/Props";
import { View3D, type View3DHandle } from "@/components/mh/View3D";
import { Prefs } from "@/components/mh/Header";
import { CATALOG, CATEGORIES, ROOM_TO_CAT, byKind, itemName } from "@/lib/catalog";
import { getProject, putProject } from "@/lib/db";
import type { Project } from "@/lib/model";
import { uid } from "@/lib/model";
import { usePrefs } from "@/lib/prefs";
import type { TKey } from "@/lib/i18n";

export const Route = createFileRoute("/editor/$id")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "House Editor — MaceHome" },
      { name: "description", content: "Edit your floor plan, furnish rooms and walk through your house in 3D." },
      { property: "og:title", content: "House Editor — MaceHome" },
      { property: "og:description", content: "2D floor plan and 3D house editor." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Editor,
});

const CAT_KEY: Record<string, TKey> = { kitchen: "r_kitchen", living: "r_living", bedroom: "r_bedroom", bathroom: "r_bathroom", office: "r_office", garage: "r_garage", kids: "r_kids", dining: "r_dining" };

function Editor() {
  const { id } = Route.useParams();
  const { t, lang, theme } = usePrefs();
  const [p, setP] = useState<Project | null>(null);
  const [missing, setMissing] = useState(false);
  const hist = useRef<{ past: string[]; future: string[] }>({ past: [], future: [] });
  const [, force] = useState(0);
  const [sel, setSel] = useState<Sel>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [mode, setMode] = useState<"split" | "2d" | "3d">("split");
  const [walk, setWalk] = useState(false);
  const [grid, setGrid] = useState(true);
  const [cat, setCat] = useState("living");
  const [q, setQ] = useState("");
  const [saved, setSaved] = useState(true);
  const v3 = useRef<View3DHandle>(null);
  const pRef = useRef(p); pRef.current = p;

  useEffect(() => { getProject(id).then((x) => (x ? setP(x) : setMissing(true))); }, [id]);

  const checkpoint = useCallback(() => { if (pRef.current) { hist.current.past.push(JSON.stringify(pRef.current)); if (hist.current.past.length > 100) hist.current.past.shift(); hist.current.future = []; force((n) => n + 1); } }, []);
  const mutate = useCallback((fn: (d: Project) => void, history = true) => {
    if (!pRef.current) return;
    if (history) checkpoint();
    const d = structuredClone(pRef.current); fn(d); d.updatedAt = Date.now();
    pRef.current = d; setP(d); setSaved(false);
  }, [checkpoint]);
  const undo = () => { const h = hist.current; const prev = h.past.pop(); if (prev && p) { h.future.push(JSON.stringify(p)); setP(JSON.parse(prev)); setSaved(false); force((n) => n + 1); } };
  const redo = () => { const h = hist.current; const nx = h.future.pop(); if (nx && p) { h.past.push(JSON.stringify(p)); setP(JSON.parse(nx)); setSaved(false); force((n) => n + 1); } };

  const save = useCallback(async (manual = false) => {
    const cur = pRef.current; if (!cur) return;
    let thumb = cur.thumb;
    try { const s = v3.current?.screenshot(); if (s && s.length > 2000) thumb = await shrink(s); } catch { /* ignore */ }
    await putProject({ ...cur, thumb });
    setSaved(true);
    if (manual) toast.success(t("saved"));
  }, [t]);

  useEffect(() => { if (saved || !p) return; const h = setTimeout(() => save(), 1200); return () => clearTimeout(h); }, [p, saved, save]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName; if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(true); }
      else if ((e.key === "Delete" || e.key === "Backspace") && sel) { const s = sel; mutate((d) => { if (s.type === "item") d.items = d.items.filter((i) => i.id !== s.id); if (s.type === "opening") d.openings = d.openings.filter((o) => o.id !== s.id); if (s.type === "wall") { d.walls = d.walls.filter((w) => w.id !== s.id); d.openings = d.openings.filter((o) => o.wallId !== s.id); } }); if (s.type !== "room") setSel(null); }
      else if (e.key === "r" && sel?.type === "item") { const s = sel; mutate((d) => { const i = d.items.find((x) => x.id === s.id); if (i) i.rot = (i.rot + 90) % 360; }); }
      else if (!walk) { const m: Record<string, Tool> = { v: "select", w: "wall", n: "room", d: "door", o: "window" }; const tk = m[e.key]; if (tk) setTool(tk); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  // follow selected room's category in library
  useEffect(() => { if (sel?.type === "room" && p) { const r = p.rooms.find((x) => x.id === sel.id); if (r) setCat(ROOM_TO_CAT[r.type] ?? "living"); } }, [sel, p]);

  const addItem = (kind: string, x?: number, y?: number) => {
    if (!p) return;
    const c = byKind(kind);
    const selRoom = sel?.type === "room" ? p.rooms.find((r) => r.id === sel.id) : undefined;
    const room = x !== undefined && y !== undefined ? roomAt(p, x, y) : selRoom ?? p.rooms[0];
    const px = x ?? (room ? room.x + room.w / 2 : 0), py = y ?? (room ? room.y + room.l / 2 : 0);
    if (room && (c.w > room.w || c.d > room.l)) toast.warning(`${itemName(c, lang)}: ${t("invalid")}`);
    const nid = uid();
    mutate((d) => { d.items.push({ id: nid, roomId: room?.id ?? null, kind, x: px, y: py, rot: 0, w: c.w, d: c.d, h: c.h, color: c.color }); });
    setSel({ type: "item", id: nid });
  };

  const exportJson = () => { if (!p) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" })); a.download = `${p.name}.macehome.json`; a.click(); };
  const importJson = () => { const i = document.createElement("input"); i.type = "file"; i.accept = ".json"; i.onchange = async () => { const f = i.files?.[0]; if (!f) return; try { const d = JSON.parse(await f.text()) as Project; if (!Array.isArray(d.walls) || !Array.isArray(d.rooms)) throw new Error(); mutate((x) => { x.walls = d.walls; x.rooms = d.rooms; x.openings = d.openings ?? []; x.items = d.items ?? []; }); toast.success(t("import")); } catch { toast.error(t("invalid")); } }; i.click(); };
  const shot = () => { const s = v3.current?.screenshot(); if (!s || !p) return; const a = document.createElement("a"); a.href = s; a.download = `${p.name}.png`; a.click(); };

  if (missing) return <div className="grid min-h-screen place-items-center bg-background text-foreground"><Link to="/projects" className="underline">{t("projects")}</Link></div>;
  if (!p) return <div className="grid min-h-screen place-items-center bg-background"><div className="flex flex-col items-center gap-3 text-muted-foreground"><div className="h-10 w-10 animate-spin rounded-full border-2 border-muted border-t-primary" />MaceHome</div></div>;

  const tools: { k: Tool; i: typeof Square; l: TKey; key: string }[] = [
    { k: "select", i: MousePointer2, l: "select", key: "V" }, { k: "wall", i: Square, l: "wall", key: "W" }, { k: "room", i: SquareDashed, l: "room", key: "N" }, { k: "door", i: DoorOpen, l: "door", key: "D" }, { k: "window", i: AppWindow, l: "window", key: "O" },
  ];
  const items = CATALOG.filter((c) => (q ? itemName(c, lang).toLowerCase().includes(q.toLowerCase()) || c.name.en.toLowerCase().includes(q.toLowerCase()) : c.cat === cat));
  const Btn = ({ on, onClick, title, children, disabled }: { on?: boolean; onClick: () => void; title: string; children: React.ReactNode; disabled?: boolean }) => (
    <button title={title} disabled={disabled} onClick={onClick} className={`flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm transition disabled:opacity-35 ${on ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-accent"}`}>{children}</button>
  );

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3">
        <Link to="/projects" className="grid h-9 w-9 place-items-center rounded-md hover:bg-accent" title={t("projects")}><ArrowLeft size={18} className="rtl:rotate-180" /></Link>
        <input value={p.name} onChange={(e) => mutate((d) => { d.name = e.target.value; }, false)} className="w-40 rounded-md bg-transparent px-2 py-1 font-semibold outline-none hover:bg-accent focus:bg-accent md:w-56" />
        <span className={`hidden text-xs sm:inline ${saved ? "text-muted-foreground" : "text-primary"}`}>{saved ? `✓ ${t("saved")}` : "•"}</span>
        <div className="mx-2 h-6 w-px bg-border" />
        <Btn title={`${t("undo")} (Ctrl+Z)`} onClick={undo} disabled={!hist.current.past.length}><Undo2 size={16} /></Btn>
        <Btn title={`${t("redo")} (Ctrl+Y)`} onClick={redo} disabled={!hist.current.future.length}><Redo2 size={16} /></Btn>
        <Btn title={`${t("save")} (Ctrl+S)`} onClick={() => save(true)}><Save size={16} /></Btn>
        <div className="flex-1" />
        <div className="flex rounded-lg border p-0.5">
          <Btn on={mode === "2d"} onClick={() => { setMode("2d"); setWalk(false); }} title={t("view2d")}><LayoutPanelLeft size={16} /><span className="hidden lg:inline">{t("view2d")}</span></Btn>
          <Btn on={mode === "split"} onClick={() => { setMode("split"); setWalk(false); }} title="2D + 3D"><PanelsTopLeft size={16} /></Btn>
          <Btn on={mode === "3d" && !walk} onClick={() => { setMode("3d"); setWalk(false); }} title={t("view3d")}><Box size={16} /><span className="hidden lg:inline">{t("view3d")}</span></Btn>
          <Btn on={walk} onClick={() => { setMode("3d"); setWalk(true); }} title={t("walk")}><Footprints size={16} /><span className="hidden lg:inline">{t("walk")}</span></Btn>
        </div>
        <div className="flex-1" />
        <Btn title={t("screenshot")} onClick={shot}><Camera size={16} /></Btn>
        <Btn title={t("export")} onClick={exportJson}><Download size={16} /></Btn>
        <Btn title={t("import")} onClick={importJson}><Upload size={16} /></Btn>
        <div className="hidden md:block"><Prefs /></div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* library */}
        <aside className="hidden w-64 shrink-0 flex-col border-e bg-card md:flex">
          <div className="border-b p-3">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("furniture")}</div>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="h-9 w-full rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
            {!q && <div className="mt-2 flex flex-wrap gap-1">{CATEGORIES.map((c) => <button key={c} onClick={() => setCat(c)} className={`rounded px-2 py-1 text-[11px] transition ${cat === c ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}>{t(CAT_KEY[c]!)}</button>)}</div>}
          </div>
          <div className="grid flex-1 grid-cols-2 content-start gap-2 overflow-y-auto p-3">
            {items.map((c) => (
              <button key={c.kind} draggable onDragStart={(e) => e.dataTransfer.setData("text/kind", c.kind)} onClick={() => addItem(c.kind)} className="group flex flex-col items-center gap-1.5 rounded-md border bg-background p-2 text-center transition hover:-translate-y-0.5 hover:border-primary">
                <div className="grid h-12 w-full place-items-center"><div className="rounded-sm border border-foreground/20 shadow-sm transition group-hover:scale-110" style={{ background: c.color, width: Math.max(10, Math.min(48, c.w / 45)), height: Math.max(8, Math.min(40, c.d / 45)) }} /></div>
                <span className="line-clamp-2 text-[11px] leading-tight">{itemName(c, lang)}</span>
                <span className="text-[9px] text-muted-foreground">{c.w}×{c.d}×{c.h}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* canvas */}
        <main className="relative flex min-w-0 flex-1">
          <div className={`relative min-w-0 ${mode === "3d" ? "hidden" : "flex-1"}`}>
            <div className="absolute start-3 top-3 z-10 flex gap-1 rounded-lg border bg-card p-1 shadow-panel">
              {tools.map(({ k, i: I, l, key }) => <Btn key={k} on={tool === k} onClick={() => setTool(k)} title={`${t(l)} (${key})`}><I size={16} /></Btn>)}
              <div className="mx-0.5 w-px bg-border" />
              <Btn on={grid} onClick={() => setGrid(!grid)} title={t("grid")}><Grid3x3 size={16} /></Btn>
            </div>
            <Plan2D project={p} tool={tool} setTool={setTool} sel={sel} grid={grid} lang={lang} onSelect={setSel} mutate={mutate} checkpoint={checkpoint} onDropKind={addItem} />
          </div>
          <div className={`relative min-w-0 ${mode === "2d" ? "pointer-events-none absolute h-px w-px opacity-0" : "flex-1 border-s"}`}>
            <View3D ref={v3} project={p} walk={walk} dark={theme === "dark"} hint={t("walk_hint")} onExitWalk={() => setWalk(false)} onPick={(s) => setSel(s ? (s as Sel) : null)} />
          </div>
        </main>

        <aside className="hidden w-72 shrink-0 overflow-y-auto border-s bg-card lg:block">
          <div className="border-b px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("properties")}</div>
          <PropsPanel p={p} sel={sel} mutate={(fn) => mutate(fn)} setSel={setSel} t={t} lang={lang} />
        </aside>
      </div>
    </div>
  );
}

function shrink(dataUrl: string): Promise<string> {
  return new Promise((res) => { const img = new Image(); img.onload = () => { const c = document.createElement("canvas"); c.width = 480; c.height = Math.round((480 * img.height) / img.width) || 300; c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.75)); }; img.src = dataUrl; });
}
