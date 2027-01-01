// Draws Gravity Rush. Rules are in game.ts; phases, input and HUD are in Game.tsx.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { glow } from "./cable";
import { POWER, type Event, type Hold, type State } from "./game";
import { reducedMotion, store } from "./store";

export type Control = {
  state(): State; phase(): "idle" | "playing" | "paused" | "over"; hold(): Hold;
  /** advances the rules and returns what happened */
  tick(dt: number): Event[];
};
const TINT = ["#0a1120", "#130f26", "#1c1206"].map((c) => new THREE.Color(c));

export function mountArena(host: HTMLElement, ctl: Control) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }), still = reducedMotion();
  let dpr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120), bg = TINT[0].clone();
  scene.background = bg;
  const gen = new THREE.PMREMGenerator(renderer), env = gen.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture; scene.environmentIntensity = 0.6;
  const lamp = new THREE.PointLight("#FFCC29", 45, 12, 1.5), sun = new THREE.DirectionalLight("#8fb3e8", 2.4);
  sun.position.set(-4, 5, 7);
  scene.add(lamp, sun);
  const trash: { dispose(): void }[] = [gen, env];
  const keep = <T extends { dispose(): void }>(x: T) => { trash.push(x); return x; };
  const metal = (color: string, emissive = "#000000", power = 0) => keep(new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: 0.28, emissive, emissiveIntensity: power }));
  const light = (color: string) => keep(new THREE.MeshBasicMaterial({ color }));
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(keep(g), m);

  // floor: a grid of light that bends around gravity wells and shockwaves
  const shocks = Array.from({ length: 4 }, () => new THREE.Vector3(0, 0, 99)), pits = [new THREE.Vector3(), new THREE.Vector3()];
  const floorMat = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ship: { value: new THREE.Vector2() }, dim: { value: new THREE.Vector2(9, 5) }, shocks: { value: shocks }, pits: { value: pits }, hue: { value: new THREE.Color("#2c4a7c") } },
    vertexShader: `varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec2 vP; uniform vec2 ship, dim; uniform vec3 shocks[4], pits[2], hue;
      float lines(vec2 p){ vec2 g=abs(fract(p-.5)-.5)/fwidth(p); return 1.-min(min(g.x,g.y)/1.3,1.); }
      void main(){
        vec2 p=vP; float hot=0.;
        for(int i=0;i<2;i++){ vec2 d=vP-pits[i].xy; float l=length(d)+.001, k=pits[i].z*exp(-l*.55); p+=d/l*k*1.3; hot+=abs(k)*.5; }
        for(int i=0;i<4;i++){ vec2 d=vP-shocks[i].xy; float l=length(d)+.001, r=shocks[i].z*11., w=exp(-pow((l-r)*1.1,2.))*exp(-shocks[i].z*1.9); p-=d/l*w*.9; hot+=w*1.2; }
        vec2 e=dim-abs(vP); float inside=step(0.,min(e.x,e.y)), edge=min(abs(e.x),abs(e.y));
        float frame=(1.-smoothstep(.03,.07,edge))*step(-.08,min(e.x,e.y));
        float near=exp(-dot(vP-ship,vP-ship)*.16);
        vec3 c=hue*(lines(p)*.75+lines(p*.25)*.4)+vec3(1.,.75,.15)*(lines(p)*(near*.55+hot*.8))+hue*.1;
        c+=vec3(1.,.76,.14)*(frame+exp(-max(0.,edge)*3.)*.16);
        gl_FragColor=vec4(c,max(inside*(.35+lines(p)*.6+hot*.3),frame));
        #include <colorspace_fragment>
      }`,
  }));
  const floor = mesh(new THREE.PlaneGeometry(1, 1), floorMat);
  floor.position.z = -0.55;
  scene.add(floor);

  // stars stream past; faster stages stretch them into lines
  const S = 320, stars = new Float32Array(S * 6), seed = Array.from({ length: S }, () => [(Math.random() - 0.5) * 60, (Math.random() - 0.5) * 40, -Math.random() * 46 - 2]);
  const starGeo = keep(new THREE.BufferGeometry());
  starGeo.setAttribute("position", new THREE.BufferAttribute(stars, 3));
  const starLines = new THREE.LineSegments(starGeo, keep(new THREE.LineBasicMaterial({ color: "#b9c8e6", transparent: true, opacity: 0.7 })));
  starLines.frustumCulled = false;
  scene.add(starLines);

  // ship
  const ship = new THREE.Group(), gold = metal("#FFCC29", "#FFCC29", 0.25), steel = metal("#cfd6e2");
  const hull = mesh(new THREE.OctahedronGeometry(0.5, 0), steel); hull.scale.set(1.35, 0.5, 0.42);
  const core = mesh(new THREE.SphereGeometry(0.2, 24, 16), light("#fff1b8")); core.position.set(-0.05, 0, 0.14);
  const gyro = mesh(new THREE.TorusGeometry(0.46, 0.035, 10, 48), gold);
  const wing = keep(new THREE.BufferGeometry().setFromPoints([[0.25, 0.12, 0], [-0.6, 0.62, 0], [-0.35, 0.1, 0.1], [0.25, 0.12, 0], [-0.35, 0.1, -0.1], [-0.6, 0.62, 0]].map((v) => new THREE.Vector3(...v)))); wing.computeVertexNormals();
  const wingMat = metal("#FFCC29", "#FFCC29", 0.3); wingMat.side = THREE.DoubleSide;
  const left = new THREE.Mesh(wing, wingMat), right = new THREE.Mesh(wing, wingMat); right.scale.y = -1;
  const halo = glow("#FFCC29", 2.6, 0.55), jet = glow("#ffb02e", 1.2, 0.8); jet.position.x = -0.75;
  const bubbleMat = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `varying vec3 n,v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`, fragmentShader: `varying vec3 n,v; void main(){ float f=pow(1.-max(dot(n,v),0.),2.); gl_FragColor=vec4(.56,.75,1.,f*.9+.05); }` }));
  const bubble = mesh(new THREE.SphereGeometry(0.85, 32, 20), bubbleMat);
  ship.add(hull, core, gyro, left, right, halo, jet, bubble);
  scene.add(ship);

  // instanced crystals and rocks share one geometry and one material each
  const o = new THREE.Object3D();
  const crystals = new THREE.InstancedMesh(keep(new THREE.OctahedronGeometry(0.36)), keep(new THREE.MeshStandardMaterial({ color: "#cfe8b6", emissive: "#8fc25e", emissiveIntensity: 0.7, metalness: 0.2, roughness: 0.1, flatShading: true })), 8);
  const rockGeo = keep(new THREE.IcosahedronGeometry(1, 1)), rp = rockGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(rp.getX(i) * 7.1 + rp.getY(i) * 5.3 + rp.getZ(i) * 9.7)); rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k, rp.getZ(i) * k); }
  rockGeo.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(rockGeo, keep(new THREE.MeshStandardMaterial({ color: "#6b4636", emissive: "#ff4d1c", emissiveIntensity: 0.28, roughness: 0.7, flatShading: true })), 60);
  crystals.frustumCulled = rocks.frustumCulled = false;
  scene.add(crystals, rocks);
  const glints = Array.from({ length: 5 }, () => { const g = glow("#a8e07a", 1.5, 0.35); scene.add(g); return g; });

  const wells = [0, 1].map(() => {
    const g = new THREE.Group(), m = keep(new THREE.MeshBasicMaterial({ color: "#8fb3e8" })), aura = glow("#8fb3e8", 5, 0.4);
    const rings = [1, 1.35, 1.75].map((r) => mesh(new THREE.TorusGeometry(r * 0.62, 0.022, 8, 64), m));
    g.add(mesh(new THREE.SphereGeometry(0.42, 32, 20), light("#020305")), aura, ...rings);
    scene.add(g);
    return { g, m, aura, rings };
  });
  const ember = metal("#ff6a3d", "#ff4d1c", 0.9);
  const bars = [0, 1].map(() => {
    const g = new THREE.Group(), beam = mesh(new THREE.BoxGeometry(2, 0.16, 0.16), ember), hub = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.4, 24), steel);
    hub.rotation.x = Math.PI / 2;
    const tips = [-1, 1].map((x) => { const t = glow("#ff6a3d", 1.3, 0.8); t.userData.x = x; return t; });
    g.add(beam, hub, ...tips); scene.add(g);
    return { g, beam, tips };
  });
  const rings = [0, 1].map(() => {
    const g = new THREE.Group(), m = keep(new THREE.MeshBasicMaterial({ color: "#FFCC29", transparent: true })), a = mesh(new THREE.TorusGeometry(0.8, 0.06, 10, 48), m), b = mesh(new THREE.TorusGeometry(0.55, 0.03, 10, 48), m);
    g.add(a, b); g.rotation.x = 0.5; scene.add(g);
    return { g, m, b };
  });
  const pick = new THREE.Group(), pickMat = metal("#ffffff", "#ffffff", 0.7), pickHalo = glow("#ffffff", 2, 0.5), pickHoop = mesh(new THREE.TorusGeometry(0.46, 0.04, 8, 40), pickMat);
  pick.add(mesh(new THREE.SphereGeometry(0.24, 20, 14), pickMat), pickHoop, pickHalo);
  const rare = new THREE.Group(), cage = mesh(new THREE.IcosahedronGeometry(0.5, 0), keep(new THREE.MeshBasicMaterial({ color: "#FFCC29", wireframe: true })));
  rare.add(cage, mesh(new THREE.IcosahedronGeometry(0.28, 0), light("#fff1b8")), glow("#FFCC29", 3.2, 0.8));
  const portal = new THREE.Group(), swirl = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: `varying vec2 v; void main(){ v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 v; uniform float t; void main(){ float r=length(v)*2., a=atan(v.y,v.x); if(r>1.) discard; float s=.5+.5*sin(a*3.+log(r+.02)*7.-t*5.); vec3 c=mix(vec3(1.,.72,.12),vec3(.55,.75,1.),s); gl_FragColor=vec4(c*(s*.8+.25)*smoothstep(0.,.25,r)+vec3(1.)*smoothstep(.22,0.,r),smoothstep(1.,.75,r)); }`,
  }));
  const gateA = mesh(new THREE.TorusGeometry(1.1, 0.07, 12, 64), gold), gateB = mesh(new THREE.TorusGeometry(1.3, 0.025, 8, 64), gold);
  portal.add(mesh(new THREE.PlaneGeometry(2.1, 2.1), swirl), gateA, gateB, glow("#FFCC29", 5, 0.45));
  scene.add(pick, rare, portal);

  const waves = shocks.map(() => { const m = keep(new THREE.MeshBasicMaterial({ color: "#FFCC29", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), w = mesh(new THREE.RingGeometry(0.93, 1, 72), m); scene.add(w); return { w, m }; });
  let wave = 0;
  const shock = (x: number, y: number, hex: string) => { shocks[wave].set(x, y, 0); waves[wave].m.color.set(hex); wave = (wave + 1) % 4; };

  // one pool of sparks for trails, bursts and the explosion
  const N = still ? 200 : 900, pos = new Float32Array(N * 3).fill(999), vel = new Float32Array(N * 3), col = new Float32Array(N * 3), sparkGeo = keep(new THREE.BufferGeometry()), paint = new THREE.Color();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); sparkGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const sparks = new THREE.Points(sparkGeo, keep(new THREE.PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  sparks.frustumCulled = false;
  scene.add(sparks);
  let next = 0;
  const spark = (x: number, y: number, vx: number, vy: number, hex: string) => {
    paint.set(hex);
    pos.set([x, y, 0], next * 3); vel.set([vx, vy, (Math.random() - 0.5) * 3], next * 3); col.set([paint.r, paint.g, paint.b], next * 3);
    next = (next + 1) % N;
  };
  const burst = (x: number, y: number, hex: string, n = 46, power = 7) => { for (let i = 0; i < (still ? n / 5 : n); i++) { const a = Math.random() * 6.283, v = (0.3 + Math.random()) * power; spark(x, y, Math.cos(a) * v, Math.sin(a) * v, hex); } };

  let d = 16, sized: State | null = null;
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight, { hw, hh } = ctl.state();
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const k = Math.tan((40 * Math.PI) / 360);
    d = Math.max((hh + 0.75) / k, (hw + 0.6) / (k * camera.aspect)) * 1.03;
    floor.scale.set(hw * 2 + 0.6, hh * 2 + 0.6, 1);
    floorMat.uniforms.dim.value.set(hw, hh);
    sized = ctl.state();
  };
  const ro = new ResizeObserver(size);
  ro.observe(host);

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  const aim = (e: PointerEvent) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, y: hit.y } : null;
  };

  const from = new THREE.Vector3(), base = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let raf = 0, on = false, last = 0, shake = 0, roll = 0, kick = 0, frames = 0, spent = 0, grow = 0;
  const frame = (ms: number) => {
    raf = on ? requestAnimationFrame(frame) : 0;
    const real = (ms - last) / 1000, dt = Math.min(0.05, Math.max(0, real)), t = ms / 1000;
    last = ms;
    const phase = ctl.phase();
    if (phase === "paused") return;
    const s = ctl.state(), hold = ctl.hold();
    if (s !== sized) size();
    for (const e of ctl.tick(dt)) {
      if (e.type === "crystal") { burst(e.x, e.y, "#B7E58a"); }
      else if (e.type === "core") { burst(e.x, e.y, "#FFCC29", 120, 10); shock(e.x, e.y, "#FFCC29"); }
      else if (e.type === "power") { const c = POWER[e.kind!][0]; burst(e.x, e.y, c, 60); shock(e.x, e.y, c); }
      else if (e.type === "ring") { burst(e.x, e.y, "#FFCC29", 50, 12); shock(e.x, e.y, "#FFCC29"); }
      else if (e.type === "portal") shock(e.x, e.y, "#8fb3e8");
      else if (e.type === "over") { burst(e.x, e.y, "#ff6a3d", 260, 12); burst(e.x, e.y, "#FFCC29", 160, 7); shock(e.x, e.y, "#ff6a3d"); shake = 0.9; }
      else if (e.type === "stage" || e.type === "won") { burst(e.x, e.y, "#FFCC29", 200, 13); shock(e.x, e.y, "#FFCC29"); }
      else { burst(e.x, e.y, e.type === "shield" ? "#8fb3e8" : "#ff6a3d", 70, 9); shock(e.x, e.y, e.type === "shield" ? "#8fb3e8" : "#ff6a3d"); shake = 0.4; }
    }

    const demo = phase === "idle", x = demo ? Math.sin(t * 0.5) * s.hw * 0.55 : s.x, y = demo ? Math.sin(t * 0.83) * s.hh * 0.45 : s.y;
    const face = demo ? Math.atan2(Math.cos(t * 0.83) * 0.83 * s.hh * 0.45, Math.cos(t * 0.5) * 0.5 * s.hw * 0.55) : s.face, dead = s.over;
    const speed = Math.hypot(s.vx, s.vy), thrust = demo ? 0.4 : Math.min(1, speed / 9) + (s.boosting ? 0.8 : 0);

    bg.lerp(TINT[s.stage], 1 - Math.exp(-dt * 2));
    // ship
    ship.visible = !dead && (!(s.safe > 0) || phase !== "playing" || !!hold || Math.sin(t * 34) > -0.8);
    ship.position.set(x, y, Math.sin(t * 2) * 0.06);
    let turn = face - ship.rotation.z; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    ship.rotation.z += turn * (1 - Math.exp(-dt * 12)); ship.rotation.x += (Math.max(-0.9, Math.min(0.9, turn * 2)) - ship.rotation.x) * (1 - Math.exp(-dt * 7));
    gyro.rotation.set(t * 2.2, t * 1.6, 0);
    jet.scale.setScalar(0.7 + thrust * 1.1 + Math.sin(t * 50) * 0.08); jet.material.color.set(s.boosting ? "#8fd0ff" : "#ffb02e");
    bubble.visible = s.shield;
    lamp.position.set(x, y, 1.6);
    if (!dead && !still) for (let i = 0; i < 1 + thrust * 2; i++) { const a = ship.rotation.z + Math.PI + (Math.random() - 0.5) * 0.5; spark(x - Math.cos(ship.rotation.z) * 0.7, y - Math.sin(ship.rotation.z) * 0.7, Math.cos(a) * (1.5 + thrust * 3), Math.sin(a) * (1.5 + thrust * 3), s.boosting ? "#8fd0ff" : "#c98a14"); }

    s.crystals.forEach((c, i) => { o.position.set(c.x, c.y, Math.sin(t * 2 + i) * 0.15); o.rotation.set(0.3, t * 1.6 + i, 0); o.scale.set(0.85, 1.25, 0.85); o.updateMatrix(); crystals.setMatrixAt(i, o.matrix); glints[i]?.position.set(c.x, c.y, -0.1); });
    crystals.count = s.crystals.length; crystals.instanceMatrix.needsUpdate = true;
    rocks.count = Math.min(60, s.rocks.length);
    for (let i = 0; i < rocks.count; i++) { const r = s.rocks[i]; o.position.set(r.x, r.y, 0); o.rotation.set(t * 1.3 + r.r * 20, t * 0.9 + r.r * 9, 0); o.scale.setScalar(r.r * 1.05); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix); }
    rocks.instanceMatrix.needsUpdate = true;
    wells.forEach((w, i) => {
      const k = s.wells[i]; w.g.visible = !!k; pits[i].set(99, 99, 0);
      if (!k) return;
      pits[i].set(k.x, k.y, k.pull); w.g.position.set(k.x, k.y, 0);
      w.m.color.set(k.pull > 0 ? "#8fb3e8" : "#ff9d5c"); w.aura.material.color.copy(w.m.color);
      w.rings.forEach((r, n) => { r.rotation.set(1.1 + n * 0.25, t * (0.9 - n * 0.2) * k.pull, t * k.pull); r.scale.setScalar(1 + 0.08 * Math.sin(t * 3 - n * k.pull)); });
    });
    bars.forEach((b, i) => { const k = s.bars[i]; b.g.visible = !!k; if (!k) return; b.g.position.set(k.x, k.y, 0); b.g.rotation.z = k.a; b.beam.scale.x = k.len; b.tips.forEach((p) => { p.position.x = p.userData.x * k.len; }); });
    rings.forEach((r, i) => { const k = s.rings[i]; r.g.visible = !!k; if (!k) return; r.g.position.set(k.x, k.y, 0); r.m.opacity = k.cool ? 0.2 : 1; r.b.scale.setScalar(0.4 + ((t * 1.4) % 1) * 1.05); });
    pick.visible = !!s.power; if (s.power) { const c = POWER[s.power.kind][0]; pick.position.set(s.power.x, s.power.y, 0); pickMat.color.set(c); pickMat.emissive.set(c); pickHalo.material.color.set(c); pickHoop.rotation.set(t * 2, t, 0); pick.scale.setScalar(s.power.t < 2 ? 0.7 + 0.3 * Math.abs(Math.sin(t * 8)) : 1); }
    rare.visible = !!s.core; if (s.core) { rare.position.set(s.core.x, s.core.y, 0); cage.rotation.set(t, t * 1.4, 0); }
    grow += ((s.portal ? 1 : 0) - grow) * (1 - Math.exp(-dt * 5)); if (!s.portal) grow = 0;
    portal.visible = !!s.portal; if (s.portal) { portal.position.set(s.portal.x, s.portal.y, 0); portal.scale.setScalar(Math.max(0.01, grow)); swirl.uniforms.t.value = t; gateA.rotation.set(Math.sin(t) * 0.35, Math.cos(t * 0.8) * 0.35, 0); gateB.rotation.set(Math.cos(t * 1.1) * 0.5, Math.sin(t) * 0.5, 0); }

    waves.forEach((w, i) => { const z = (shocks[i].z += dt); w.w.visible = z < 1.1; w.w.position.set(shocks[i].x, shocks[i].y, 0); w.w.scale.setScalar(0.1 + z * 9); w.m.opacity = Math.max(0, 0.8 - z * 0.8); });
    for (let i = 0; i < N * 3; i++) { pos[i] += vel[i] * dt; vel[i] *= 1 - dt * 2.2; col[i] *= 1 - dt * 1.9; }
    sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = true;
    const warp = still ? 0 : (hold && hold.kind !== "death" ? 42 : [3, 7, 22][s.stage] + (s.boosting ? 18 : 0));
    seed.forEach((p, i) => { p[2] += warp * dt; if (p[2] > d) p[2] = -46; stars.set([p[0], p[1], p[2], p[0], p[1], p[2] - 0.05 - warp * 0.045], i * 6); });
    starGeo.attributes.position.needsUpdate = true;
    floorMat.uniforms.ship.value.set(x, y);

    // camera: leans with the ship; sweeps out from it at the start of a stage, falls towards it at the end of a run
    kick += ((s.boosting ? 1 : 0) - kick) * (1 - Math.exp(-dt * 5)); roll += (-s.vx * 0.0045 - roll) * (1 - Math.exp(-dt * 4)); shake = Math.max(0, shake - dt);
    base.set((demo ? store.px * 1.2 : x * 0.1), -d * 0.2 + (demo ? 0 : y * 0.08), d * (1 - kick * 0.03)); look.set(base.x * 0.5, demo ? 0 : y * 0.03, 0);
    if (hold && !still) {
      const k = 1 - hold.left / hold.total;
      if (hold.kind === "death") { const e = k * k * 0.35; base.lerp(from.set(x, y - 2, 5), e); look.lerp(from.set(x, y, 0), e); }
      else { const e = (1 - k) ** 3; base.lerp(from.set(x - 3.4 * (1 - k), y - 3.2, 2.2), e); look.lerp(from.set(x, y, 0), e); }
    }
    if (!still) { base.x += (Math.random() - 0.5) * shake; base.y += (Math.random() - 0.5) * shake; }
    camera.position.copy(base); camera.up.copy(up.set(Math.sin(roll), Math.cos(roll), 0)); camera.lookAt(look);
    camera.fov = 40 + (still ? 0 : kick * 3); camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (real < 0.2) spent += real;
    if (++frames === 90) { if (spent / 90 > 1 / 45 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); size(); } frames = spent = 0; }
  };
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } });
  io.observe(host);

  return {
    canvas: renderer.domElement, aim,
    destroy() {
      on = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      scene.traverse((x) => { if (x instanceof THREE.Sprite) x.material.dispose(); });
      crystals.dispose(); rocks.dispose(); trash.forEach((x) => x.dispose());
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    },
  };
}
