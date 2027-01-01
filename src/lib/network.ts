// The 3D system map. Draws nodes and cables, and places the DOM labels over them; all text stays in the DOM.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { cables, system } from "@/data/content";
import { cableMaterial, clockU, glow, tube } from "./cable";
import { reducedMotion } from "./store";

/** What is lit: null = everything at rest. `zoom` is the node the camera leans towards. */
export type View = { nodes: Set<string>; cables: Set<number>; zoom: string | null } | null;

export function mountNetwork(host: HTMLElement, labels: HTMLElement[]) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  const still = reducedMotion();
  let dpr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  const canvas = renderer.domElement;
  host.prepend(canvas);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100), root = new THREE.Group();
  const gen = new THREE.PMREMGenerator(renderer), env = gen.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.55;
  scene.add(root);
  const key = new THREE.DirectionalLight("#ffe2a0", 2.2);
  key.position.set(-5, 7, 8);
  scene.add(key);

  const tall = () => host.clientWidth < host.clientHeight * 0.95;
  const place = ([x, y, z]: [number, number, number], t: boolean) => (t ? new THREE.Vector3(y * 0.98, -x, z) : new THREE.Vector3(x, y, z));

  // one geometry per part, shared by every node
  const shell = new THREE.SphereGeometry(0.34, 40, 28), ring = new THREE.TorusGeometry(0.46, 0.035, 12, 56), cap = new THREE.CylinderGeometry(0.075, 0.1, 0.16, 16);
  const steel = new THREE.MeshStandardMaterial({ color: "#aab2bf", metalness: 1, roughness: 0.28 });
  const nodes = system.map((n) => {
    const g = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: n.color, metalness: 0.35, roughness: 0.24, emissive: n.color, emissiveIntensity: 0.18, transparent: true });
    const halo = new THREE.MeshStandardMaterial({ color: n.color, metalness: 1, roughness: 0.25, emissive: n.color, emissiveIntensity: 0.35, transparent: true });
    const aura = glow(n.color, 2.1, 0.3), hoop = new THREE.Mesh(ring, halo);
    g.add(new THREE.Mesh(shell, body), hoop, aura);
    root.add(g);
    return { g, body, halo, hoop, aura, lit: 1, pos: new THREE.Vector3(), up: 0 };
  });
  const at = (id: string) => system.findIndex((n) => n.id === id);

  let wires: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; caps: THREE.Mesh[] }[] = [];
  const build = () => {
    const t = tall();
    nodes.forEach((n, i) => { n.pos.copy(place(system[i].at, t)); n.g.position.copy(n.pos); });
    wires.forEach((w) => { w.mesh.geometry.dispose(); w.mat.dispose(); root.remove(w.mesh, ...w.caps); });
    wires = cables.map(([a, b], i) => {
      const A = nodes[at(a)].pos, B = nodes[at(b)].pos, d = B.clone().sub(A), len = d.length(), flow = t ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(1, 0, 0);
      // one smooth bow: leaves and arrives along the direction of flow, hanging behind the plane where the labels live
      const dir = d.clone().normalize().lerp(flow, 0.5).normalize(), p0 = A.clone().addScaledVector(dir, 0.36), p3 = B.clone().addScaledVector(dir, -0.36);
      const bend = new THREE.Vector3(-d.y, d.x, 0).normalize().multiplyScalar((i % 2 ? 0.16 : -0.14) * len).setZ(-0.5 - (i % 3) * 0.3);
      const curve = new THREE.CubicBezierCurve3(p0, p0.clone().addScaledVector(dir, len * 0.4).add(bend), p3.clone().addScaledVector(dir, -len * 0.4).add(bend), p3);
      const mat = cableMaterial(system[at(a)].color, Math.max(1, Math.round(len / 2.2)), 0.32 + (i % 4) * 0.05);
      const mesh = new THREE.Mesh(tube(curve, 0.052, 72), mat);
      const caps = [0, 1].map((e) => {
        const c = new THREE.Mesh(cap, steel), tan = curve.getTangentAt(e);
        c.position.copy(curve.getPointAt(e));
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, e ? -1 : 1, 0), tan);
        return c;
      });
      root.add(mesh, ...caps);
      return { mesh, mat, caps };
    });
  };

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = controls.enableZoom = false; // the wheel belongs to the page
  controls.enableDamping = true;
  controls.minAzimuthAngle = -0.85; controls.maxAzimuthAngle = 0.85;
  controls.minPolarAngle = Math.PI / 2 - 0.55; controls.maxPolarAngle = Math.PI / 2 + 0.55;
  canvas.style.touchAction = "pan-y"; // vertical swipes still scroll the page

  let view: View = null, fit = 20, w = 0, h = 0, wasTall: boolean | null = null, born = still ? -99 : 0;
  const size = () => {
    w = host.clientWidth; h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const t = tall(), k = Math.tan((camera.fov * Math.PI) / 360), hw = t ? 4 : 5.9, hh = t ? 6 : 3.95;
    fit = Math.max(hh / k, hw / (k * camera.aspect));
    if (t !== wasTall) { wasTall = t; build(); camera.position.set(0, t ? 0 : 1.6, fit); controls.target.set(0, 0, 0); }
    if (still) requestAnimationFrame(() => draw(performance.now()));
  };

  const goal = new THREE.Vector3(), step = new THREE.Vector3(), v = new THREE.Vector3();
  let raf = 0, last = 0, on = false, frames = 0, spent = 0;
  const draw = (now: number) => {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0.016)), ease = still ? 1 : 1 - Math.exp(-dt * 4.5);
    last = now;
    if (!born) born = now;
    const t = still ? 0 : now / 1000, age = still ? 9 : (now - born) / 1000;
    clockU.value = t;
    // camera leans towards the chosen node, and returns
    const z = view?.zoom ? nodes[at(view.zoom)].pos : null;
    if (z) goal.copy(z).multiplyScalar(0.55); else goal.set(0, 0, 0);
    step.copy(goal).sub(controls.target).multiplyScalar(ease);
    controls.target.add(step); camera.position.add(step);
    v.copy(camera.position).sub(controls.target);
    v.setLength(THREE.MathUtils.lerp(v.length(), fit * (z ? 0.8 : 1), ease));
    camera.position.copy(controls.target).add(v);
    controls.update();
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, view || still ? 0 : Math.sin(t * 0.3) * 0.13, ease * 0.5);
    root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, view || still ? 0 : Math.sin(t * 0.23) * 0.05, ease * 0.5);
    root.updateMatrixWorld();
    camera.updateMatrixWorld();

    nodes.forEach((n, i) => {
      const id = system[i].id, hot = view?.zoom === id, lit = view ? (view.nodes.has(id) ? 1 : 0.12) : 0.85;
      n.lit = THREE.MathUtils.lerp(n.lit, lit, ease);
      n.up = THREE.MathUtils.lerp(n.up, hot ? 1 : 0, ease);
      const pop = THREE.MathUtils.smoothstep(age, i * 0.07, i * 0.07 + 0.5);
      n.g.scale.setScalar(Math.max(0.001, pop * (1 + n.up * 0.35)));
      n.body.opacity = n.halo.opacity = 0.18 + n.lit * 0.82;
      n.body.emissiveIntensity = 0.05 + n.lit * 0.16 + n.up * 0.4;
      n.aura.material.opacity = n.lit * (0.24 + n.up * 0.4 + Math.sin(t * 2 + i) * 0.04);
      n.hoop.rotation.set(0.5 + Math.sin(t * 0.5 + i) * 0.35, t * (0.35 + n.up) + i, 0);
      n.g.getWorldPosition(v).project(camera);
      const x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h, s = labels[i].style;
      s.transform = `translate(-50%, 0) translate(${x.toFixed(1)}px, ${(y - 34).toFixed(1)}px)`;
      s.opacity = String(pop * (0.22 + n.lit * 0.78));
      s.zIndex = hot ? "3" : "2";
    });
    wires.forEach((wire, i) => {
      const u = wire.mat.uniforms, lit = view ? (view.cables.has(i) ? 1 : 0.05) : 0.62;
      u.on.value = THREE.MathUtils.lerp(u.on.value, lit, ease);
      u.grow.value = THREE.MathUtils.smoothstep(age, 0.5 + i * 0.08, 1.6 + i * 0.08) * 1.01;
      wire.mesh.renderOrder = lit === 1 ? 1 : 0;
      wire.caps.forEach((c, e) => { c.visible = age > (e ? 1.6 : 0.5) + i * 0.08; });
    });
    renderer.render(scene, camera);
    // step resolution down a little if the device cannot keep up, never below 1
    if (++frames === 90) { if (spent / 90 > 1 / 45 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); size(); } frames = spent = 0; }
    spent += dt;
    raf = on && !still ? requestAnimationFrame(draw) : 0;
  };
  const ro = new ResizeObserver(size);
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); } });
  io.observe(host);
  if (still) controls.addEventListener("change", () => { if (!raf) raf = requestAnimationFrame(draw); });

  return {
    show(next: View) { view = next; if (still && !raf) raf = requestAnimationFrame(draw); },
    destroy() {
      on = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose();
      wires.forEach((x) => { x.mesh.geometry.dispose(); x.mat.dispose(); });
      nodes.forEach((n) => { n.body.dispose(); n.halo.dispose(); n.aura.material.dispose(); });
      [shell, ring, cap, steel, env, gen].forEach((x) => x.dispose());
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    },
  };
}
