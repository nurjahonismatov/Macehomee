import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { PointerLockControls } from "three/examples/jsm/controls/PointerLockControls.js";
import type { Project } from "@/lib/model";
import { wallLen } from "@/lib/model";
import { buildHouse, disposeGroup, distSeg } from "@/lib/scene";

export type View3DHandle = { screenshot: () => string };
type Props = { project: Project; walk: boolean; dark: boolean; onExitWalk: () => void; onPick?: (p: { type: string; id: string } | null) => void; hint: string };

export const View3D = forwardRef<View3DHandle, Props>(function View3D({ project, walk, dark, onExitWalk, onPick, hint }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const st = useRef<{ renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; orbit: OrbitControls; plc: PointerLockControls; house: THREE.Group | null; keys: Set<string>; project: Project; walk: boolean } | null>(null);
  const pickRef = useRef(onPick); pickRef.current = onPick;
  const exitRef = useRef(onExitWalk); exitRef.current = onExitWalk;

  useImperativeHandle(ref, () => ({ screenshot: () => { const s = st.current!; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); } }));

  useEffect(() => {
    const el = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 300);
    camera.position.set(-6, 12, 16);
    scene.add(new THREE.HemisphereLight("#dfe8f5", "#6b5f52", 1.1));
    const sun = new THREE.DirectionalLight("#fff3df", 2.2);
    sun.position.set(12, 20, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 });
    scene.add(sun); scene.add(sun.target);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: "#7d8f6a", roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = "ground"; scene.add(ground);
    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.enableDamping = true; orbit.maxPolarAngle = Math.PI / 2.05;
    const plc = new PointerLockControls(camera, renderer.domElement);
    plc.addEventListener("unlock", () => { if (st.current?.walk) exitRef.current(); });
    const keys = new Set<string>();
    const kd = (e: KeyboardEvent) => keys.add(e.code), ku = (e: KeyboardEvent) => keys.delete(e.code);
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    st.current = { renderer, scene, camera, orbit, plc, house: null, keys, project, walk: false };

    const resize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();

    const ray = new THREE.Raycaster();
    let down = { x: 0, y: 0 };
    const pd = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const pu = (e: PointerEvent) => {
      const s = st.current!; if (s.walk || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = s.house ? ray.intersectObject(s.house, true).find((h) => h.object.userData["pick"]) : undefined;
      pickRef.current?.(hit ? hit.object.userData["pick"] : null);
    };
    renderer.domElement.addEventListener("pointerdown", pd);
    renderer.domElement.addEventListener("pointerup", pu);

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const s = st.current!;
      if (s.walk) {
        const sp = (keys.has("ShiftLeft") ? 3.2 : 1.8) * dt;
        const f = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
        const sd = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
        const old = camera.position.clone();
        plc.moveForward(f * sp); plc.moveRight(sd * sp);
        // collision against walls (except door gaps)
        const px = camera.position.x * 1000, pz = camera.position.z * 1000;
        for (const w of s.project.walls) {
          const { d, t } = distSeg(px, pz, w);
          if (d < w.thickness / 2 + 220) {
            const len = wallLen(w);
            const inDoor = s.project.openings.some((o) => o.wallId === w.id && o.kind === "door" && Math.abs(t * len - o.t * len) < o.width / 2 - 150);
            if (!inDoor) { camera.position.copy(old); break; }
          }
        }
        camera.position.y = 1.65;
      } else orbit.update();
      renderer.render(scene, camera);
    };
    tick();
    el.dataset["sceneReady"] = "1";
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
      orbit.dispose(); plc.dispose();
      if (st.current?.house) disposeGroup(st.current.house);
      renderer.dispose(); el.removeChild(renderer.domElement); st.current = null;
    };
  }, []);

  // rebuild house on change
  useEffect(() => {
    const s = st.current; if (!s) return;
    s.project = project;
    if (s.house) { s.scene.remove(s.house); disposeGroup(s.house); }
    s.house = buildHouse(project);
    s.scene.add(s.house);
  }, [project]);

  useEffect(() => {
    const s = st.current; if (!s) return;
    s.scene.background = new THREE.Color(dark ? "#1b1f26" : "#dfe8f2");
    s.scene.fog = new THREE.Fog(dark ? "#1b1f26" : "#dfe8f2", 40, 120);
  }, [dark]);

  // center orbit target on house once
  useEffect(() => {
    const s = st.current; if (!s || !project.rooms.length) return;
    const xs = project.walls.flatMap((w) => [w.x1, w.x2]), ys = project.walls.flatMap((w) => [w.y1, w.y2]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2000, cz = (Math.min(...ys) + Math.max(...ys)) / 2000;
    s.orbit.target.set(cx, 0.8, cz); s.camera.position.set(cx - 6, 11, cz + 13);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  useEffect(() => {
    const s = st.current; if (!s) return;
    s.walk = walk;
    if (walk) {
      const r = project.rooms[0];
      const start = r ? new THREE.Vector3((r.x + r.w / 2) / 1000, 1.65, (r.y + r.l / 2) / 1000) : new THREE.Vector3(0, 1.65, 0);
      s.camera.position.copy(start); s.camera.lookAt(start.x, 1.6, start.z - 1);
      s.orbit.enabled = false;
    } else {
      s.orbit.enabled = true;
      if (s.plc.isLocked) s.plc.unlock();
      s.camera.position.set(s.orbit.target.x - 6, 11, s.orbit.target.z + 13);
    }
  }, [walk]);

  return (
    <div className="relative h-full w-full">
      <div ref={host} className="absolute inset-0" />
      {walk && (
        <button onClick={() => st.current?.plc.lock()} className="absolute inset-0 flex items-end justify-center pb-10">
          <span className="rounded-full bg-card/90 px-4 py-2 text-sm text-foreground shadow-lg backdrop-blur">{hint}</span>
        </button>
      )}
      {walk && <div className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/70" />}
    </div>
  );
});
