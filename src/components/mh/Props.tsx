import { Copy, RotateCw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Project, Unit } from "@/lib/model";
import { ROOM_TYPES, fromUnit, roomWalls, toUnit, uid, wallLen } from "@/lib/model";
import { byKind, DOOR_STYLES, FLOORS, itemName, PAINTS, WALLPAPERS, WINDOW_STYLES } from "@/lib/catalog";
import { patternCanvas } from "@/lib/textures";
import type { TKey } from "@/lib/i18n";
import type { Sel } from "./Plan2D";

type Mut = (fn: (p: Project) => void) => void;

function Num({ label, mm, unit, min, max, onSet, raw }: { label: string; mm: number; unit: Unit; min: number; max: number; onSet: (v: number) => void; raw?: boolean }) {
  const shown = raw ? Math.round(mm) : toUnit(mm, unit);
  const [v, setV] = useState(String(shown));
  useEffect(() => setV(String(shown)), [shown]);
  const commit = () => {
    const n = parseFloat(v.replace(",", "."));
    const val = raw ? n : fromUnit(n, unit);
    if (!isFinite(n) || val < min || val > max) { toast.error(`${label}: ${raw ? min : toUnit(min, unit)}–${raw ? max : toUnit(max, unit)}`); setV(String(shown)); return; }
    onSet(val);
  };
  return (
    <label className="block text-xs text-muted-foreground">{label}
      <div className="mt-1 flex h-9 items-center rounded-md border bg-background pe-2 focus-within:ring-2 focus-within:ring-ring">
        <input value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} className="w-full min-w-0 bg-transparent px-2 text-sm text-foreground outline-none" inputMode="decimal" />
        <span className="text-[11px]">{raw ? "°" : unit}</span>
      </div>
    </label>
  );
}

function Swatches({ value, onPick }: { value: string; onPick: (c: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {PAINTS.map((c) => <button key={c} onClick={() => onPick(c)} className={`h-7 w-7 rounded-md border transition hover:scale-110 ${value === c ? "ring-2 ring-primary ring-offset-1 ring-offset-card" : ""}`} style={{ background: c }} aria-label={c} />)}
      <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="h-7 w-9 cursor-pointer rounded border bg-transparent" />
    </div>
  );
}

function Tile({ name, active, onClick, label }: { name: string; active: boolean; onClick: () => void; label: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => setSrc(patternCanvas(name === "marble" ? "marble" : name).toDataURL()), [name]);
  return (
    <button onClick={onClick} title={label} className={`overflow-hidden rounded-md border text-[10px] text-muted-foreground transition hover:-translate-y-0.5 ${active ? "ring-2 ring-primary" : ""}`}>
      <div className="h-12 w-full bg-cover" style={{ backgroundImage: src ? `url(${src})` : undefined }} />
      <div className="truncate px-1 py-0.5 capitalize">{label}</div>
    </button>
  );
}

const H = ({ children }: { children: React.ReactNode }) => <div className="mb-2 mt-5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{children}</div>;

export function PropsPanel({ p, sel, mutate, setSel, t, lang }: { p: Project; sel: Sel; mutate: Mut; setSel: (s: Sel) => void; t: (k: TKey) => string; lang: string }) {
  const u = p.unit;
  if (!sel) return <p className="p-4 text-sm text-muted-foreground">{t("nothing")}</p>;
  const del = () => { mutate((d) => {
    if (sel.type === "room") { d.rooms = d.rooms.filter((r) => r.id !== sel.id); const ws = d.walls.filter((w) => w.roomId === sel.id).map((w) => w.id); d.walls = d.walls.filter((w) => w.roomId !== sel.id); d.openings = d.openings.filter((o) => !ws.includes(o.wallId)); d.items = d.items.filter((i) => i.roomId !== sel.id); }
    if (sel.type === "wall") { d.walls = d.walls.filter((w) => w.id !== sel.id); d.openings = d.openings.filter((o) => o.wallId !== sel.id); }
    if (sel.type === "item") d.items = d.items.filter((i) => i.id !== sel.id);
    if (sel.type === "opening") d.openings = d.openings.filter((o) => o.id !== sel.id);
  }); setSel(null); };
  const Actions = ({ dup }: { dup?: () => void }) => (
    <div className="mt-6 flex gap-2">
      {dup && <button onClick={dup} className="flex flex-1 items-center justify-center gap-1.5 rounded-md border py-2 text-sm text-foreground hover:bg-accent"><Copy size={14} />{t("duplicate")}</button>}
      <button onClick={del} className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-destructive/40 py-2 text-sm text-destructive hover:bg-destructive/10"><Trash2 size={14} />{t("delete")}</button>
    </div>
  );

  if (sel.type === "room") {
    const r = p.rooms.find((x) => x.id === sel.id); if (!r) return null;
    const setR = (fn: (r: typeof p.rooms[0]) => void, rebuild = false) => mutate((d) => { const rr = d.rooms.find((x) => x.id === r.id)!; fn(rr); if (rebuild) { const prev = d.walls.filter((w) => w.roomId === rr.id); const nw = roomWalls(rr, prev); d.walls = d.walls.map((w) => nw.find((n) => n.id === w.id) ?? w); } });
    return (
      <div className="p-4">
        <input value={r.name} onChange={(e) => setR((x) => { x.name = e.target.value; })} className="h-9 w-full rounded-md border bg-background px-2 font-semibold text-foreground" />
        <select value={r.type} onChange={(e) => setR((x) => { x.type = e.target.value as typeof x.type; x.name = t(`r_${e.target.value}` as TKey); })} className="mt-2 h-9 w-full rounded-md border bg-background px-2 text-sm text-foreground">{ROOM_TYPES.map((k) => <option key={k} value={k}>{t(`r_${k}` as TKey)}</option>)}</select>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Num label={t("width")} mm={r.w} unit={u} min={500} max={50000} onSet={(v) => setR((x) => { x.w = v; }, true)} />
          <Num label={t("length")} mm={r.l} unit={u} min={500} max={50000} onSet={(v) => setR((x) => { x.l = v; }, true)} />
          <Num label={t("height")} mm={r.h} unit={u} min={2000} max={8000} onSet={(v) => setR((x) => { x.h = v; }, true)} />
          <div className="text-xs text-muted-foreground">{t("area")}<div className="mt-1 flex h-9 items-center px-2 text-sm font-semibold text-foreground">{((r.w * r.l) / 1e6).toFixed(2)} m²</div></div>
          <Num label="X" mm={r.x} unit={u} min={-100000} max={100000} onSet={(v) => mutate((d) => { const rr = d.rooms.find((x) => x.id === r.id)!; const dx = v - rr.x; rr.x = v; d.walls.filter((w) => w.roomId === rr.id).forEach((w) => { w.x1 += dx; w.x2 += dx; }); d.items.filter((i) => i.roomId === rr.id).forEach((i) => { i.x += dx; }); })} />
          <Num label="Y" mm={r.y} unit={u} min={-100000} max={100000} onSet={(v) => mutate((d) => { const rr = d.rooms.find((x) => x.id === r.id)!; const dy = v - rr.y; rr.y = v; d.walls.filter((w) => w.roomId === rr.id).forEach((w) => { w.y1 += dy; w.y2 += dy; }); d.items.filter((i) => i.roomId === rr.id).forEach((i) => { i.y += dy; }); })} />
        </div>
        <H>{t("color")}</H>
        <Swatches value={r.color} onPick={(c) => setR((x) => { x.color = c; })} />
        <H>{t("floor")}</H>
        <div className="grid grid-cols-4 gap-1.5">{FLOORS.map((f) => <Tile key={f} name={f} label={f} active={r.floor === f} onClick={() => setR((x) => { x.floor = f; })} />)}</div>
        <div className="mt-2"><Num label={t("scale")} mm={r.floorScale * 100} unit="mm" raw min={25} max={400} onSet={(v) => setR((x) => { x.floorScale = v / 100; })} /></div>
        <button onClick={() => mutate((d) => d.rooms.forEach((x) => { x.floor = r.floor; x.floorScale = r.floorScale; }))} className="mt-2 w-full rounded-md border py-1.5 text-xs text-foreground hover:bg-accent">{t("floor")} ✓ ×{p.rooms.length}</button>
        <H>{t("wallpaper")}</H>
        <div className="grid grid-cols-4 gap-1.5">
          <button onClick={() => mutate((d) => d.walls.filter((w) => w.roomId === r.id).forEach((w) => { w.wallpaper = null; }))} className="rounded-md border text-[10px] text-muted-foreground hover:bg-accent">{t("none")}</button>
          {WALLPAPERS.map((w) => <Tile key={w} name={w} label={w} active={false} onClick={() => mutate((d) => d.walls.filter((x) => x.roomId === r.id).forEach((x) => { x.wallpaper = w; }))} />)}
        </div>
        <Actions dup={() => { const id = uid(); mutate((d) => { const rr = { ...structuredClone(r), id, x: r.x + r.w + 500, name: r.name + " 2" }; d.rooms.push(rr); d.walls.push(...roomWalls(rr, d.walls.filter((w) => w.roomId === r.id).map((w) => ({ ...w, id: uid() })))); d.items.push(...d.items.filter((i) => i.roomId === r.id).map((i) => ({ ...i, id: uid(), roomId: id, x: i.x + r.w + 500 }))); }); setSel({ type: "room", id }); }} />
      </div>
    );
  }

  if (sel.type === "wall") {
    const w = p.walls.find((x) => x.id === sel.id); if (!w) return null;
    const setW = (fn: (w: typeof p.walls[0]) => void) => mutate((d) => fn(d.walls.find((x) => x.id === w.id)!));
    const len = wallLen(w), ang = (Math.atan2(w.y2 - w.y1, w.x2 - w.x1) * 180) / Math.PI;
    return (
      <div className="p-4">
        <div className="font-semibold text-foreground">{t("wall")}</div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Num label={t("length")} mm={len} unit={u} min={200} max={60000} onSet={(v) => setW((x) => { const a = Math.atan2(x.y2 - x.y1, x.x2 - x.x1); x.x2 = x.x1 + Math.cos(a) * v; x.y2 = x.y1 + Math.sin(a) * v; })} />
          <Num label={t("height")} mm={w.height} unit={u} min={1000} max={10000} onSet={(v) => setW((x) => { x.height = v; })} />
          <Num label={t("thickness")} mm={w.thickness} unit={u} min={50} max={1000} onSet={(v) => setW((x) => { x.thickness = v; })} />
          <Num label={t("rotation")} mm={ang} unit="mm" raw min={-360} max={360} onSet={(v) => setW((x) => { const L = wallLen(x), a = (v * Math.PI) / 180; x.x2 = x.x1 + Math.cos(a) * L; x.y2 = x.y1 + Math.sin(a) * L; })} />
          <Num label="X" mm={w.x1} unit={u} min={-100000} max={100000} onSet={(v) => setW((x) => { const dx = v - x.x1; x.x1 += dx; x.x2 += dx; })} />
          <Num label="Y" mm={w.y1} unit={u} min={-100000} max={100000} onSet={(v) => setW((x) => { const dy = v - x.y1; x.y1 += dy; x.y2 += dy; })} />
        </div>
        <H>{t("color")}</H>
        <Swatches value={w.color} onPick={(c) => setW((x) => { x.color = c; x.wallpaper = null; })} />
        <H>{t("wallpaper")}</H>
        <div className="grid grid-cols-4 gap-1.5">
          <button onClick={() => setW((x) => { x.wallpaper = null; })} className={`rounded-md border text-[10px] text-muted-foreground hover:bg-accent ${!w.wallpaper ? "ring-2 ring-primary" : ""}`}>{t("none")}</button>
          {WALLPAPERS.map((n) => <Tile key={n} name={n} label={n} active={w.wallpaper === n} onClick={() => setW((x) => { x.wallpaper = n; })} />)}
        </div>
        <div className="mt-2"><Num label={t("scale")} mm={w.wpScale * 100} unit="mm" raw min={25} max={400} onSet={(v) => setW((x) => { x.wpScale = v / 100; })} /></div>
        {w.roomId && <button onClick={() => mutate((d) => d.walls.filter((x) => x.roomId === w.roomId).forEach((x) => { x.wallpaper = w.wallpaper; x.color = w.color; x.wpScale = w.wpScale; }))} className="mt-3 w-full rounded-md border py-2 text-xs text-foreground hover:bg-accent">{t("apply_all")}</button>}
        <Actions />
      </div>
    );
  }

  if (sel.type === "opening") {
    const o = p.openings.find((x) => x.id === sel.id); if (!o) return null;
    const w = p.walls.find((x) => x.id === o.wallId)!;
    const setO = (fn: (o: typeof p.openings[0]) => void) => mutate((d) => fn(d.openings.find((x) => x.id === o.id)!));
    const len = wallLen(w);
    return (
      <div className="p-4">
        <div className="font-semibold text-foreground">{t(o.kind)}</div>
        <select value={o.style} onChange={(e) => setO((x) => { x.style = e.target.value; })} className="mt-2 h-9 w-full rounded-md border bg-background px-2 text-sm capitalize text-foreground">{(o.kind === "door" ? DOOR_STYLES : WINDOW_STYLES).map((s) => <option key={s} value={s}>{s}</option>)}</select>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Num label={t("width")} mm={o.width} unit={u} min={400} max={Math.max(400, len - 100)} onSet={(v) => setO((x) => { x.width = v; })} />
          <Num label={t("height")} mm={o.height} unit={u} min={300} max={w.height - o.sill} onSet={(v) => setO((x) => { x.height = v; })} />
          {o.kind === "window" && <Num label="Sill" mm={o.sill} unit={u} min={0} max={w.height - o.height} onSet={(v) => setO((x) => { x.sill = v; })} />}
          <Num label="Offset" mm={o.t * len} unit={u} min={o.width / 2} max={len - o.width / 2} onSet={(v) => setO((x) => { x.t = v / len; })} />
        </div>
        <H>{t("color")}</H>
        <Swatches value={o.color} onPick={(c) => setO((x) => { x.color = c; })} />
        <Actions />
      </div>
    );
  }

  const it = p.items.find((x) => x.id === sel.id); if (!it) return null;
  const c = byKind(it.kind);
  const setI = (fn: (i: typeof p.items[0]) => void) => mutate((d) => fn(d.items.find((x) => x.id === it.id)!));
  return (
    <div className="p-4">
      <div className="font-semibold text-foreground">{itemName(c, lang)}</div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Num label={t("width")} mm={it.w} unit={u} min={100} max={6000} onSet={(v) => setI((x) => { x.w = v; })} />
        <Num label={t("depth")} mm={it.d} unit={u} min={10} max={6000} onSet={(v) => setI((x) => { x.d = v; })} />
        <Num label={t("height")} mm={it.h} unit={u} min={5} max={4000} onSet={(v) => setI((x) => { x.h = v; })} />
        <Num label={t("rotation")} mm={it.rot} unit="mm" raw min={-360} max={360} onSet={(v) => setI((x) => { x.rot = v; })} />
        <Num label="X" mm={it.x} unit={u} min={-100000} max={100000} onSet={(v) => setI((x) => { x.x = v; })} />
        <Num label="Y" mm={it.y} unit={u} min={-100000} max={100000} onSet={(v) => setI((x) => { x.y = v; })} />
      </div>
      <button onClick={() => setI((x) => { x.rot = (x.rot + 90) % 360; })} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border py-2 text-sm text-foreground hover:bg-accent"><RotateCw size={14} /> 90°</button>
      <H>{t("color")}</H>
      <Swatches value={it.color} onPick={(col) => setI((x) => { x.color = col; })} />
      <Actions dup={() => { const id = uid(); mutate((d) => { d.items.push({ ...it, id, x: it.x + 300, y: it.y + 300 }); }); setSel({ type: "item", id }); }} />
    </div>
  );
}
