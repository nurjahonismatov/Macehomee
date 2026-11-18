import * as THREE from "three";
import type { Project, Wall } from "./model";
import { wallLen } from "./model";
import { byKind } from "./catalog";
import { patternCanvas } from "./textures";

const S = 0.001; // mm -> m

function tex(name: string, repX: number, repY: number, rot = 0) {
  const t = new THREE.CanvasTexture(patternCanvas(name));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.rotation = rot;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const mat = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function buildFurniture(kind: string, w: number, d: number, h: number, color: string): THREE.Group {
  const g = new THREE.Group();
  const c = byKind(kind);
  const m = mat(color);
  const dark = mat("#2a2a2a", { roughness: 0.5 });
  const W = w * S, D = d * S, H = h * S;
  switch (c.shape) {
    case "table": {
      g.add(box(W, 0.04, D, m, 0, H - 0.02, 0));
      const lx = W / 2 - 0.05, lz = D / 2 - 0.05;
      for (const [x, z] of [[lx, lz], [-lx, lz], [lx, -lz], [-lx, -lz]] as [number, number][]) g.add(box(0.05, H - 0.04, 0.05, m, x, (H - 0.04) / 2, z));
      break; }
    case "bed": {
      g.add(box(W, H * 0.5, D, mat("#6b5543"), 0, H * 0.25, 0));
      g.add(box(W * 0.98, H * 0.35, D * 0.95, m, 0, H * 0.5 + H * 0.17, D * 0.02));
      g.add(box(W, H * 1.6, 0.08, mat("#6b5543"), 0, H * 0.8, -D / 2 + 0.04));
      g.add(box(W * 0.8, 0.12, 0.35, mat("#ffffff"), 0, H * 0.9, -D / 2 + 0.3));
      g.add(box(W * 0.98, 0.03, D * 0.55, mat("#7d93a8"), 0, H * 0.86, D * 0.2));
      break; }
    case "sofa": {
      g.add(box(W, H * 0.45, D, m, 0, H * 0.225, 0));
      g.add(box(W, H * 0.55, D * 0.22, m, 0, H * 0.45 + H * 0.275, -D / 2 + D * 0.11));
      g.add(box(W * 0.08, H * 0.25, D, m, -W / 2 + W * 0.04, H * 0.57, 0));
      g.add(box(W * 0.08, H * 0.25, D, m, W / 2 - W * 0.04, H * 0.57, 0));
      break; }
    case "chair": {
      const sh = H * 0.5;
      g.add(box(W, 0.05, D, m, 0, sh, 0));
      g.add(box(W, H - sh, 0.04, m, 0, sh + (H - sh) / 2, -D / 2 + 0.02));
      for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as [number, number][]) g.add(box(0.035, sh, 0.035, m, x * (W / 2 - 0.03), sh / 2, z * (D / 2 - 0.03)));
      break; }
    case "cabinet": {
      g.add(box(W, H, D, m, 0, H / 2, 0));
      const n = Math.max(1, Math.round(W / 0.6));
      for (let i = 0; i < n; i++) g.add(box(0.015, 0.12, 0.02, dark, -W / 2 + (i + 0.5) * (W / n) + (W / n) * 0.35, H * 0.6, D / 2 + 0.01));
      if (kind.includes("sink")) g.add(box(W * 0.5, 0.02, D * 0.5, mat("#9aa3ab", { metalness: 0.6, roughness: 0.3 }), 0, H + 0.005, 0));
      break; }
    case "appliance":
      g.add(box(W, H, D, mat(color, { metalness: 0.4, roughness: 0.35 }), 0, H / 2, 0));
      g.add(box(W * 0.06, H * 0.4, 0.02, dark, W * 0.38, H * 0.6, D / 2 + 0.01));
      break;
    case "plant": {
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(W * 0.3, W * 0.22, H * 0.3, 16), mat("#d9cfc0")));
      g.children[0]!.position.y = H * 0.15;
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(W * 0.5, 1), mat(color, { flatShading: true }));
      leaf.position.y = H * 0.65; leaf.scale.y = 1.3; leaf.castShadow = true; g.add(leaf);
      break; }
    case "lamp": {
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.3, W * 0.5, Math.min(0.3, H * 0.3), 20, 1, true), mat(color, { emissive: color, emissiveIntensity: 0.6, side: THREE.DoubleSide }));
      shade.position.y = H - Math.min(0.15, H * 0.15); g.add(shade);
      g.add(box(0.025, H * 0.85, 0.025, dark, 0, H * 0.42, 0));
      const light = new THREE.PointLight("#ffe2b0", 1.2, 5, 1.5); light.position.y = H * 0.85; g.add(light);
      break; }
    case "rug": {
      const r = box(W, 0.012, D, mat(color, { roughness: 1 }), 0, 0.006, 0); r.castShadow = false; g.add(r); break; }
    case "screen":
      g.add(box(W, H, D, mat("#0a0a0a", { roughness: 0.2, metalness: 0.3 }), 0, H / 2, 0)); break;
    case "bath":
      g.add(box(W, H, D, mat(color, { roughness: 0.2 }), 0, H / 2, 0));
      g.add(box(W * 0.85, 0.02, D * 0.75, mat("#bcd8e6", { roughness: 0.1 }), 0, H - 0.05, 0)); break;
    case "toilet":
      g.add(box(W * 0.8, H * 0.5, D * 0.6, mat(color, { roughness: 0.2 }), 0, H * 0.25, D * 0.1));
      g.add(box(W, H * 0.5, D * 0.25, mat(color, { roughness: 0.2 }), 0, H * 0.75, -D / 2 + D * 0.12)); break;
    case "art":
      g.add(box(W, H, D, mat("#1e1e1e"), 0, H / 2, 0));
      g.add(box(W * 0.9, H * 0.88, 0.005, mat(color, { roughness: kind.includes("mirror") ? 0.05 : 0.9, metalness: kind.includes("mirror") ? 0.9 : 0 }), 0, H / 2, D / 2 + 0.003)); break;
    case "curtain":
      for (let i = 0; i < 6; i++) g.add(box(W / 6, H, D * (i % 2 ? 0.6 : 1), mat(color, { roughness: 1 }), -W / 2 + (i + 0.5) * (W / 6), H / 2, 0)); break;
    case "car_door":
      g.add(box(W, H, D, mat(color, { metalness: 0.5, roughness: 0.4 }), 0, H / 2, 0));
      for (let i = 1; i < 6; i++) g.add(box(W * 0.98, 0.01, 0.01, dark, 0, (H / 6) * i, D / 2 + 0.005)); break;
    default:
      g.add(box(W, H, D, mat(color, kind === "shower" ? { transparent: true, opacity: 0.35, roughness: 0.05 } : {}), 0, H / 2, 0));
  }
  g.position.y = (c.elev ?? 0) * S;
  return g;
}

function wallMaterial(w: Wall, len: number) {
  if (!w.wallpaper) return mat(w.color, { roughness: 0.9 });
  const sc = 1 / (w.wpScale || 1);
  return mat("#ffffff", { map: tex(w.wallpaper, len * S * sc, w.height * S * sc), roughness: 0.85 });
}

export function buildHouse(p: Project): THREE.Group {
  const root = new THREE.Group();
  // floors
  for (const r of p.rooms) {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(r.w * S, r.l * S), mat("#ffffff", { map: tex(r.floor === "marble" ? "marble_floor" : r.floor, (r.w * S) / (1.6 * r.floorScale), (r.l * S) / (1.6 * r.floorScale)), roughness: r.floor === "marble" ? 0.25 : 0.8 }));
    fl.rotation.x = -Math.PI / 2;
    fl.position.set((r.x + r.w / 2) * S, 0.002, (r.y + r.l / 2) * S);
    fl.receiveShadow = true;
    fl.userData = { pick: { type: "room", id: r.id } };
    root.add(fl);
  }
  // walls with openings
  for (const w of p.walls) {
    const len = wallLen(w);
    if (len < 1) continue;
    const g = new THREE.Group();
    const ang = Math.atan2(w.y2 - w.y1, w.x2 - w.x1);
    g.position.set(w.x1 * S, 0, w.y1 * S);
    g.rotation.y = -ang;
    const m = wallMaterial(w, len);
    const T = w.thickness * S, H = w.height * S, L = len * S;
    const ops = p.openings.filter((o) => o.wallId === w.id).map((o) => ({ o, a: Math.max(0, o.t * len - o.width / 2) * S, b: Math.min(len, o.t * len + o.width / 2) * S })).sort((x, y) => x.a - y.a);
    let cur = 0;
    const seg = (a: number, b: number, y0: number, y1: number) => { if (b - a > 0.001 && y1 - y0 > 0.001) { const mesh = box(b - a, y1 - y0, T, m, (a + b) / 2, (y0 + y1) / 2, 0); mesh.userData = { pick: { type: "wall", id: w.id } }; g.add(mesh); } };
    for (const { o, a, b } of ops) {
      seg(cur, a, 0, H);
      const sill = o.sill * S, top = Math.min(H, (o.sill + o.height) * S);
      seg(a, b, 0, sill);
      seg(a, b, top, H);
      // fill
      const fw = b - a, fh = top - sill, cx = (a + b) / 2, cy = (sill + top) / 2;
      const frame = mat(o.color, { roughness: 0.5 });
      const ft = 0.05;
      g.add(box(fw, ft, T + 0.02, frame, cx, top - ft / 2, 0));
      g.add(box(ft, fh, T + 0.02, frame, a + ft / 2, cy, 0));
      g.add(box(ft, fh, T + 0.02, frame, b - ft / 2, cy, 0));
      if (o.kind === "window") {
        g.add(box(fw, ft, T + 0.04, frame, cx, sill + ft / 2, 0));
        const glass = new THREE.Mesh(new THREE.BoxGeometry(fw - ft * 2, fh - ft * 2, 0.01), new THREE.MeshPhysicalMaterial({ color: "#cfe6f2", transmission: 0.9, transparent: true, opacity: 0.25, roughness: 0.05 }));
        glass.position.set(cx, cy, 0); g.add(glass);
        if (o.style !== "single" && o.style !== "minimal") g.add(box(ft * 0.6, fh, 0.03, frame, cx, cy, 0));
      } else {
        const glassy = o.style === "glass" || o.style === "sliding";
        const pm = glassy ? new THREE.MeshPhysicalMaterial({ color: "#cfe6f2", transparent: true, opacity: 0.3, roughness: 0.05 }) : mat(o.color, { roughness: 0.6 });
        const leaves = o.style === "double" ? 2 : 1;
        for (let i = 0; i < leaves; i++) {
          const lw = (fw - ft * 2) / leaves;
          const leaf = box(lw, fh - ft, 0.04, pm, a + ft + lw * (i + 0.5), (fh - ft) / 2, 0);
          // slightly open so you can walk through
          if (!glassy) { const pivot = new THREE.Group(); pivot.position.set(a + ft + (i === 0 ? 0 : fw - ft * 2), 0, T / 2); leaf.position.set(i === 0 ? lw / 2 : -lw / 2, (fh - ft) / 2, 0); pivot.add(leaf); pivot.rotation.y = i === 0 ? -1.3 : 1.3; g.add(pivot); }
          else { leaf.position.x += i === 0 && o.style === "sliding" ? -lw * 0.6 : 0; g.add(leaf); }
        }
      }
      cur = b;
    }
    seg(cur, L, 0, H);
    root.add(g);
  }
  // furniture
  for (const it of p.items) {
    const f = buildFurniture(it.kind, it.w, it.d, it.h, it.color);
    f.position.x = it.x * S; f.position.z = it.y * S;
    f.rotation.y = (-it.rot * Math.PI) / 180;
    f.traverse((o) => { o.userData = { pick: { type: "item", id: it.id } }; });
    root.add(f);
  }
  return root;
}

export function disposeGroup(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mt = m.material as THREE.Material | THREE.Material[] | undefined;
    if (mt) (Array.isArray(mt) ? mt : [mt]).forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); });
  });
}

/** Distance from point to segment (mm). */
export function distSeg(px: number, py: number, w: { x1: number; y1: number; x2: number; y2: number }) {
  const dx = w.x2 - w.x1, dy = w.y2 - w.y1;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - w.x1) * dx + (py - w.y1) * dy) / l2));
  return { d: Math.hypot(px - (w.x1 + t * dx), py - (w.y1 + t * dy)), t };
}
