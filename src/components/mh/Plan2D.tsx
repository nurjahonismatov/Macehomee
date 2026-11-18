import { useEffect, useRef, useState } from "react";
import type { Project, Room, Item } from "@/lib/model";
import { roomWalls, toUnit, uid, wallLen } from "@/lib/model";
import { byKind } from "@/lib/catalog";
import { distSeg } from "@/lib/scene";

export type Tool = "select" | "wall" | "room" | "door" | "window";
export type Sel = { type: "wall" | "room" | "item" | "opening"; id: string } | null;
type Props = {
  project: Project; tool: Tool; sel: Sel; grid: boolean; lang: string;
  onSelect: (s: Sel) => void;
  mutate: (fn: (p: Project) => void, history?: boolean) => void;
  checkpoint: () => void;
  onDropKind: (kind: string, x: number, y: number) => void;
  setTool: (t: Tool) => void;
};
const SNAP = 100;
const snap = (v: number, on: boolean) => (on ? Math.round(v / SNAP) * SNAP : Math.round(v));

export function roomAt(p: Project, x: number, y: number): Room | undefined {
  return [...p.rooms].reverse().find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.l);
}

export function Plan2D({ project, tool, sel, grid, onSelect, mutate, checkpoint, onDropKind, setTool }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [view, setView] = useState({ ox: 120, oy: 120, z: 0.07 });
  const viewRef = useRef(view); viewRef.current = view;
  const [draft, setDraft] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const drag = useRef<null | { kind: string; id?: string; sx: number; sy: number; last: { x: number; y: number }; pan?: { ox: number; oy: number; cx: number; cy: number } }>(null);

  const toMM = (cx: number, cy: number) => { const r = svg.current!.getBoundingClientRect(); const v = viewRef.current; return { x: (cx - r.left - v.ox) / v.z, y: (cy - r.top - v.oy) / v.z }; };

  useEffect(() => {
    const el = svg.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      setView((v) => {
        const z = Math.min(0.6, Math.max(0.015, v.z * Math.exp(-dy * 0.0015)));
        const r = el.getBoundingClientRect(); const px = e.clientX - r.left, py = e.clientY - r.top; const k = z / v.z;
        return { z, ox: px - (px - v.ox) * k, oy: py - (py - v.oy) * k };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setDraft(null); drag.current = null; } };
    window.addEventListener("keydown", esc);
    return () => { el.removeEventListener("wheel", onWheel); window.removeEventListener("keydown", esc); };
  }, []);

  useEffect(() => { // fit view on project open
    const el = svg.current; if (!el || !project.walls.length) return;
    const xs = project.walls.flatMap((w) => [w.x1, w.x2]), ys = project.walls.flatMap((w) => [w.y1, w.y2]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const r = el.getBoundingClientRect();
    const z = Math.min((r.width - 160) / (maxX - minX || 1), (r.height - 160) / (maxY - minY || 1), 0.2);
    setView({ z, ox: r.width / 2 - ((minX + maxX) / 2) * z, oy: r.height / 2 - ((minY + maxY) / 2) * z });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const down = (e: React.PointerEvent, target?: { kind: string; id: string }) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const m = toMM(e.clientX, e.clientY);
    if (e.button === 1 || (tool === "select" && !target)) {
      if (tool === "select" && !target) onSelect(null);
      drag.current = { kind: "pan", sx: m.x, sy: m.y, last: m, pan: { ox: view.ox, oy: view.oy, cx: e.clientX, cy: e.clientY } };
      return;
    }
    if (tool === "wall") {
      const p = { x: snap(m.x, grid), y: snap(m.y, grid) };
      if (!draft) setDraft({ x1: p.x, y1: p.y, x2: p.x, y2: p.y });
      else {
        if (Math.hypot(draft.x2 - draft.x1, draft.y2 - draft.y1) >= 200) {
          const d = draft;
          mutate((pr) => { pr.walls.push({ id: uid(), x1: d.x1, y1: d.y1, x2: d.x2, y2: d.y2, height: 3000, thickness: 200, color: "#f1ede6", wallpaper: null, wpScale: 1 }); });
        }
        setDraft({ x1: draft.x2, y1: draft.y2, x2: draft.x2, y2: draft.y2 });
      }
      return;
    }
    if (tool === "room") { const p = { x: snap(m.x, grid), y: snap(m.y, grid) }; setDraft({ x1: p.x, y1: p.y, x2: p.x, y2: p.y }); drag.current = { kind: "room-draw", sx: p.x, sy: p.y, last: p }; return; }
    if (tool === "door" || tool === "window") {
      let best: { id: string; t: number; d: number } | null = null;
      for (const w of project.walls) { const r = distSeg(m.x, m.y, w); if (!best || r.d < best.d) best = { id: w.id, t: r.t, d: r.d }; }
      if (best && best.d < 400) {
        const b = best; const id = uid(); const isDoor = tool === "door";
        mutate((pr) => { pr.openings.push({ id, wallId: b.id, kind: isDoor ? "door" : "window", style: isDoor ? "interior" : "double", t: b.t, width: isDoor ? 900 : 1400, height: isDoor ? 2100 : 1400, sill: isDoor ? 0 : 900, color: isDoor ? "#8a6a4a" : "#ffffff" }); });
        onSelect({ type: "opening", id }); setTool("select");
      }
      return;
    }
    if (target) {
      onSelect({ type: target.kind as "wall", id: target.id });
      checkpoint();
      drag.current = { kind: target.kind, id: target.id, sx: m.x, sy: m.y, last: m };
    }
  };

  const move = (e: React.PointerEvent) => {
    const m = toMM(e.clientX, e.clientY);
    if (tool === "wall" && draft) {
      let x = snap(m.x, grid), y = snap(m.y, grid);
      if (Math.abs(x - draft.x1) < Math.abs(y - draft.y1) * 0.15) x = draft.x1; else if (Math.abs(y - draft.y1) < Math.abs(x - draft.x1) * 0.15) y = draft.y1;
      setDraft({ ...draft, x2: x, y2: y });
    }
    const d = drag.current; if (!d) return;
    if (d.kind === "pan" && d.pan) { const pn = d.pan; setView((v) => ({ ...v, ox: pn.ox + e.clientX - pn.cx, oy: pn.oy + e.clientY - pn.cy })); return; }
    if (d.kind === "room-draw") { setDraft({ x1: d.sx, y1: d.sy, x2: snap(m.x, grid), y2: snap(m.y, grid) }); return; }
    const total = { x: snap(m.x - d.sx, grid), y: snap(m.y - d.sy, grid) };
    const dx = total.x - (d.last.x - d.sx), dy = total.y - (d.last.y - d.sy);
    if (!dx && !dy) return;
    d.last = { x: d.sx + total.x, y: d.sy + total.y };
    const id = d.id!;
    mutate((p) => {
      if (d.kind === "room") {
        const r = p.rooms.find((x) => x.id === id)!; r.x += dx; r.y += dy;
        p.walls.filter((w) => w.roomId === id).forEach((w) => { w.x1 += dx; w.x2 += dx; w.y1 += dy; w.y2 += dy; });
        p.items.filter((i) => i.roomId === id).forEach((i) => { i.x += dx; i.y += dy; });
      } else if (d.kind === "resize") {
        const r = p.rooms.find((x) => x.id === id)!; r.w = Math.max(500, r.w + dx); r.l = Math.max(500, r.l + dy);
        const prev = p.walls.filter((w) => w.roomId === id); const nw = roomWalls(r, prev);
        p.walls = p.walls.map((w) => nw.find((n) => n.id === w.id) ?? w);
      } else if (d.kind === "wall") {
        const w = p.walls.find((x) => x.id === id)!; w.x1 += dx; w.x2 += dx; w.y1 += dy; w.y2 += dy;
      } else if (d.kind === "item") {
        const it = p.items.find((x) => x.id === id)!; it.x += dx; it.y += dy; it.roomId = roomAt(p, it.x, it.y)?.id ?? null;
      } else if (d.kind === "opening") {
        const o = p.openings.find((x) => x.id === id)!; const w = p.walls.find((x) => x.id === o.wallId)!; o.t = Math.max(0.02, Math.min(0.98, distSeg(m.x, m.y, w).t));
      }
    }, false);
  };

  const up = () => {
    const d = drag.current; drag.current = null;
    if (d?.kind === "room-draw" && draft) {
      const x = Math.min(draft.x1, draft.x2), y = Math.min(draft.y1, draft.y2), w = Math.abs(draft.x2 - draft.x1), l = Math.abs(draft.y2 - draft.y1);
      setDraft(null);
      if (w >= 1000 && l >= 1000) {
        const r: Room = { id: uid(), name: "Room", type: "custom", x, y, w, l, h: 3000, floor: "laminate", floorScale: 1, color: "#f1ede6" };
        mutate((p) => { p.rooms.push(r); p.walls.push(...roomWalls(r)); });
        onSelect({ type: "room", id: r.id }); setTool("select");
      }
    }
  };

  const z = view.z;
  const T = (x: number, y: number) => `${x * z + view.ox},${y * z + view.oy}`;
  const isSel = (type: string, id: string) => sel?.type === type && sel.id === id;
  const gs = (grid ? 500 : 1000) * z;

  return (
    <svg ref={svg} className="h-full w-full touch-none select-none bg-[var(--canvas)]" style={{ cursor: tool === "select" ? "default" : "crosshair" }}
      onPointerDown={(e) => down(e)} onPointerMove={move} onPointerUp={up}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); const k = e.dataTransfer.getData("text/kind"); if (k) { const m = toMM(e.clientX, e.clientY); onDropKind(k, snap(m.x, grid), snap(m.y, grid)); } }}>
      <defs>
        <pattern id="g" width={gs} height={gs} patternUnits="userSpaceOnUse" x={view.ox} y={view.oy}>
          <path d={`M ${gs} 0 L 0 0 0 ${gs}`} fill="none" stroke="var(--grid)" strokeWidth="1" />
        </pattern>
      </defs>
      {grid && <rect width="100%" height="100%" fill="url(#g)" />}
      {project.rooms.map((r) => (
        <g key={r.id} onPointerDown={(e) => down(e, { kind: "room", id: r.id })}>
          <rect x={r.x * z + view.ox} y={r.y * z + view.oy} width={r.w * z} height={r.l * z} fill={r.color} fillOpacity={0.55} stroke={isSel("room", r.id) ? "var(--primary)" : "none"} strokeWidth={2} strokeDasharray="6 4" />
          <text x={(r.x + r.w / 2) * z + view.ox} y={(r.y + r.l / 2) * z + view.oy} textAnchor="middle" className="fill-[var(--plan-ink)] text-[12px] font-semibold" pointerEvents="none">{r.name}</text>
          <text x={(r.x + r.w / 2) * z + view.ox} y={(r.y + r.l / 2) * z + view.oy + 15} textAnchor="middle" className="fill-[var(--plan-ink)] text-[10px] opacity-60" pointerEvents="none">{((r.w * r.l) / 1e6).toFixed(1)} m²</text>
          {isSel("room", r.id) && <rect x={(r.x + r.w) * z + view.ox - 6} y={(r.y + r.l) * z + view.oy - 6} width={12} height={12} rx={2} fill="var(--primary)" style={{ cursor: "nwse-resize" }} onPointerDown={(e) => { e.stopPropagation(); (e.currentTarget as Element).setPointerCapture(e.pointerId); checkpoint(); const m = toMM(e.clientX, e.clientY); drag.current = { kind: "resize", id: r.id, sx: m.x, sy: m.y, last: m }; }} />}
        </g>
      ))}
      {project.walls.map((w) => {
        const mx = ((w.x1 + w.x2) / 2) * z + view.ox, my = ((w.y1 + w.y2) / 2) * z + view.oy;
        const ang = (Math.atan2(w.y2 - w.y1, w.x2 - w.x1) * 180) / Math.PI;
        const a = ang > 90 || ang < -90 ? ang + 180 : ang;
        return (
          <g key={w.id} onPointerDown={(e) => down(e, { kind: "wall", id: w.id })}>
            <line x1={w.x1 * z + view.ox} y1={w.y1 * z + view.oy} x2={w.x2 * z + view.ox} y2={w.y2 * z + view.oy} stroke={isSel("wall", w.id) ? "var(--primary)" : "var(--wall)"} strokeWidth={Math.max(3, w.thickness * z)} strokeLinecap="square" />
            {z > 0.03 && <text transform={`translate(${mx},${my}) rotate(${a}) translate(0,-${Math.max(8, w.thickness * z) + 2})`} textAnchor="middle" className="fill-muted-foreground text-[10px]" pointerEvents="none">{toUnit(wallLen(w), project.unit)} {project.unit}</text>}
          </g>
        );
      })}
      {project.openings.map((o) => {
        const w = project.walls.find((x) => x.id === o.wallId); if (!w) return null;
        const len = wallLen(w), ux = (w.x2 - w.x1) / len, uy = (w.y2 - w.y1) / len;
        const cx = w.x1 + ux * o.t * len, cy = w.y1 + uy * o.t * len;
        const ax = cx - (ux * o.width) / 2, ay = cy - (uy * o.width) / 2, bx = cx + (ux * o.width) / 2, by = cy + (uy * o.width) / 2;
        return (
          <g key={o.id} onPointerDown={(e) => down(e, { kind: "opening", id: o.id })} style={{ cursor: "ew-resize" }}>
            <line x1={ax * z + view.ox} y1={ay * z + view.oy} x2={bx * z + view.ox} y2={by * z + view.oy} stroke="var(--canvas)" strokeWidth={Math.max(3, w.thickness * z) + 1} />
            <line x1={ax * z + view.ox} y1={ay * z + view.oy} x2={bx * z + view.ox} y2={by * z + view.oy} stroke={isSel("opening", o.id) ? "var(--primary)" : o.kind === "door" ? "var(--door)" : "var(--window)"} strokeWidth={o.kind === "door" ? 3 : 5} />
            {o.kind === "door" && <path d={`M ${T(ax, ay)} L ${T(ax - uy * o.width, ay + ux * o.width)}`} stroke="var(--door)" strokeWidth={1.5} fill="none" opacity={0.7} />}
          </g>
        );
      })}
      {project.items.map((it: Item) => {
        const c = byKind(it.kind);
        return (
          <g key={it.id} transform={`translate(${it.x * z + view.ox},${it.y * z + view.oy}) rotate(${it.rot})`} onPointerDown={(e) => down(e, { kind: "item", id: it.id })} style={{ cursor: "move" }}>
            <rect x={(-it.w / 2) * z} y={(-it.d / 2) * z} width={it.w * z} height={it.d * z} rx={2} fill={it.color} fillOpacity={c.shape === "rug" ? 0.45 : 0.9} stroke={isSel("item", it.id) ? "var(--primary)" : "var(--plan-ink)"} strokeOpacity={isSel("item", it.id) ? 1 : 0.4} strokeWidth={isSel("item", it.id) ? 2.5 : 1} />
            <line x1={0} y1={(it.d / 2) * z - 3} x2={0} y2={(it.d / 2) * z} stroke="var(--plan-ink)" strokeOpacity={0.5} />
          </g>
        );
      })}
      {draft && tool === "wall" && <line x1={draft.x1 * z + view.ox} y1={draft.y1 * z + view.oy} x2={draft.x2 * z + view.ox} y2={draft.y2 * z + view.oy} stroke="var(--primary)" strokeWidth={Math.max(3, 200 * z)} strokeOpacity={0.6} />}
      {draft && tool === "wall" && <text x={draft.x2 * z + view.ox + 10} y={draft.y2 * z + view.oy - 10} className="fill-primary text-[12px] font-semibold">{toUnit(Math.hypot(draft.x2 - draft.x1, draft.y2 - draft.y1), project.unit)} {project.unit}</text>}
      {draft && tool === "room" && <rect x={Math.min(draft.x1, draft.x2) * z + view.ox} y={Math.min(draft.y1, draft.y2) * z + view.oy} width={Math.abs(draft.x2 - draft.x1) * z} height={Math.abs(draft.y2 - draft.y1) * z} fill="var(--primary)" fillOpacity={0.12} stroke="var(--primary)" strokeDasharray="6 4" />}
      <g transform={`translate(16, ${16})`} pointerEvents="none">
        <rect width={1000 * z} height={4} fill="var(--plan-ink)" opacity={0.6} />
        <text y={18} className="fill-muted-foreground text-[10px]">1 m</text>
      </g>
    </svg>
  );
}
