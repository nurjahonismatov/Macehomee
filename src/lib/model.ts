export type Unit = "mm" | "cm" | "m" | "ft";
export type RoomType = "living"|"bedroom"|"kitchen"|"bathroom"|"dining"|"garage"|"storage"|"office"|"kids"|"laundry"|"hall"|"custom";
export const ROOM_TYPES: RoomType[] = ["living","bedroom","kitchen","bathroom","dining","garage","storage","office","kids","laundry","hall","custom"];
export const HOUSE_TYPES = ["villa","apartment","cottage","modern"] as const;

export interface Wall { id: string; x1: number; y1: number; x2: number; y2: number; height: number; thickness: number; color: string; wallpaper: string | null; wpScale: number; roomId?: string }
export interface Room { id: string; name: string; type: RoomType; x: number; y: number; w: number; l: number; h: number; floor: string; floorScale: number; color: string }
export interface Opening { id: string; wallId: string; kind: "door" | "window"; style: string; t: number; width: number; height: number; sill: number; color: string }
export interface Item { id: string; roomId: string | null; kind: string; x: number; y: number; rot: number; w: number; d: number; h: number; color: string }
export interface Project { id: string; name: string; houseType: string; unit: Unit; createdAt: number; updatedAt: number; thumb?: string | undefined; walls: Wall[]; rooms: Room[]; openings: Opening[]; items: Item[] }

export const uid = () => Math.random().toString(36).slice(2, 10);

const F: Record<Unit, number> = { mm: 1, cm: 10, m: 1000, ft: 304.8 };
export const toUnit = (mm: number, u: Unit) => +(mm / F[u]).toFixed(u === "mm" ? 0 : 2);
export const fromUnit = (v: number, u: Unit) => v * F[u];

export function roomWalls(r: Room, prev: Wall[] = []): Wall[] {
  const pts: number[][] = [[r.x, r.y, r.x + r.w, r.y], [r.x + r.w, r.y, r.x + r.w, r.y + r.l], [r.x + r.w, r.y + r.l, r.x, r.y + r.l], [r.x, r.y + r.l, r.x, r.y]];
  return pts.map((p, i) => {
    const o = prev[i];
    return { id: o?.id ?? uid(), x1: p[0]!, y1: p[1]!, x2: p[2]!, y2: p[3]!, height: r.h, thickness: o?.thickness ?? 200, color: o?.color ?? "#f1ede6", wallpaper: o?.wallpaper ?? null, wpScale: o?.wpScale ?? 1, roomId: r.id };
  });
}

export const wallLen = (w: Wall) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);

export function newProject(name: string, houseType: string, unit: Unit): Project {
  const now = Date.now();
  const p: Project = { id: uid(), name, houseType, unit, createdAt: now, updatedAt: now, walls: [], rooms: [], openings: [], items: [] };
  const living: Room = { id: uid(), name: "Living room", type: "living", x: 0, y: 0, w: 6000, l: 5000, h: 3000, floor: "wood", floorScale: 1, color: "#f1ede6" };
  const bed: Room = { id: uid(), name: "Bedroom", type: "bedroom", x: 6000, y: 0, w: 4000, l: 5000, h: 3000, floor: "carpet", floorScale: 1, color: "#e8eef2" };
  p.rooms = [living, bed];
  p.walls = [...roomWalls(living), ...roomWalls(bed)];
  const lw = p.walls.filter((w) => w.roomId === living.id);
  const bw = p.walls.filter((w) => w.roomId === bed.id);
  p.openings = [
    { id: uid(), wallId: lw[2]!.id, kind: "door", style: "exterior", t: 0.5, width: 1000, height: 2100, sill: 0, color: "#6b4a2f" },
    { id: uid(), wallId: lw[0]!.id, kind: "window", style: "panoramic", t: 0.5, width: 2400, height: 1500, sill: 800, color: "#2b2b2b" },
    { id: uid(), wallId: bw[3]!.id, kind: "door", style: "interior", t: 0.7, width: 900, height: 2100, sill: 0, color: "#d9d2c5" },
    { id: uid(), wallId: bw[1]!.id, kind: "window", style: "double", t: 0.5, width: 1400, height: 1400, sill: 900, color: "#ffffff" },
  ];
  p.items = [
    { id: uid(), roomId: living.id, kind: "sofa", x: 3000, y: 3900, rot: 180, w: 2200, d: 900, h: 850, color: "#5b6b7a" },
    { id: uid(), roomId: living.id, kind: "coffee_table", x: 3000, y: 2800, rot: 0, w: 1100, d: 600, h: 420, color: "#8a6a4a" },
    { id: uid(), roomId: living.id, kind: "rug", x: 3000, y: 3000, rot: 0, w: 2600, d: 1800, h: 10, color: "#c9b89b" },
    { id: uid(), roomId: living.id, kind: "plant", x: 600, y: 600, rot: 0, w: 500, d: 500, h: 1400, color: "#3f7a4a" },
    { id: uid(), roomId: bed.id, kind: "double_bed", x: 8000, y: 2000, rot: 0, w: 1600, d: 2100, h: 550, color: "#e6e1d8" },
    { id: uid(), roomId: bed.id, kind: "wardrobe", x: 9600, y: 4300, rot: 270, w: 1800, d: 600, h: 2200, color: "#cdbfa8" },
  ];
  return p;
}
