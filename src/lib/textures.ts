// Procedural canvas textures (no external assets). Browser-only.
const cache = new Map<string, HTMLCanvasElement>();
function rnd(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

export function patternCanvas(name: string, base = "#ffffff"): HTMLCanvasElement {
  const key = name + base;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = rnd(7);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  switch (name) {
    case "floral":
      g.fillStyle = "#f4efe6"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const x = i * 64 + (j % 2) * 32 + 16, y = j * 64 + 32;
        g.fillStyle = "#c98a8a"; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 6, 0, 7); g.fill(); }
        g.fillStyle = "#e2c06a"; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
        g.strokeStyle = "#7c9a72"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 12); g.quadraticCurveTo(x + 10, y + 24, x + 4, y + 30); g.stroke();
      } break;
    case "geometric":
      g.fillStyle = "#e9ecef"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#3d5a80"; g.lineWidth = 3;
      for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { g.beginPath(); g.moveTo(i * 64 + 32, j * 64); g.lineTo(i * 64 + 64, j * 64 + 32); g.lineTo(i * 64 + 32, j * 64 + 64); g.lineTo(i * 64, j * 64 + 32); g.closePath(); g.stroke(); } break;
    case "minimal":
      g.fillStyle = "#f2f0ec"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#e3dfd7"; for (let i = 0; i < 256; i += 32) g.fillRect(i, 0, 4, 256); break;
    case "brick":
      g.fillStyle = "#d9d2c8"; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = 150 + r() * 40; g.fillStyle = `rgb(${v},${v * 0.48},${v * 0.36})`; g.fillRect(x * 64 + (y % 2) * 32 + 3, y * 32 + 3, 58, 26); } break;
    case "marble": case "marble_floor":
      g.fillStyle = "#f3f1ee"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(120,120,130,0.35)";
      for (let i = 0; i < 14; i++) { g.lineWidth = r() * 2 + 0.5; g.beginPath(); let x = r() * 256, y = 0; g.moveTo(x, y); while (y < 256) { x += (r() - 0.5) * 30; y += 12; g.lineTo(x, y); } g.stroke(); } break;
    case "wood": case "laminate": {
      const lam = name === "laminate";
      for (let i = 0; i < 8; i++) { const v = lam ? 190 + r() * 20 : 140 + r() * 40; g.fillStyle = `rgb(${v},${v * 0.72},${v * 0.48})`; g.fillRect(0, i * 32, 256, 31);
        g.strokeStyle = "rgba(60,35,20,0.18)"; for (let k = 0; k < 6; k++) { g.beginPath(); const yy = i * 32 + r() * 32; g.moveTo(0, yy); g.bezierCurveTo(80, yy + 4, 170, yy - 4, 256, yy); g.stroke(); }
        g.fillStyle = "rgba(40,25,15,0.4)"; g.fillRect(((i * 97) % 256), i * 32, 2, 31); }
      break; }
    case "concrete":
      g.fillStyle = "#a9aaa8"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { const v = 140 + r() * 60; g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.fillRect(r() * 256, r() * 256, 2, 2); } break;
    case "classic":
      g.fillStyle = "#e9dfc9"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#d4c4a0";
      for (let i = 0; i < 256; i += 64) { g.fillRect(i, 0, 22, 256); } g.fillStyle = "#b9a374"; for (let y = 16; y < 256; y += 48) for (let x = 43; x < 256; x += 64) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } break;
    case "abstract":
      g.fillStyle = "#ece8e1"; g.fillRect(0, 0, 256, 256); ["#3d5a80", "#e0a96d", "#98c1d9", "#293241"].forEach((col) => { g.fillStyle = col; g.globalAlpha = 0.7; g.beginPath(); g.arc(r() * 256, r() * 256, 20 + r() * 50, 0, 7); g.fill(); }); g.globalAlpha = 1; break;
    case "tiles":
      g.fillStyle = "#bfc4c8"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 228 + r() * 12; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } break;
    case "carpet":
      g.fillStyle = base === "#ffffff" ? "#8d8a86" : base; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.08})`; g.fillRect(r() * 256, r() * 256, 1, 1); } break;
    case "stone":
      g.fillStyle = "#6f6a63"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 130 + r() * 50; g.fillStyle = `rgb(${v},${v * 0.95},${v * 0.88})`; g.fillRect(i * 64 + 3 + r() * 4, j * 64 + 3 + r() * 4, 56, 56); } break;
  }
  cache.set(key, c);
  return c;
}
