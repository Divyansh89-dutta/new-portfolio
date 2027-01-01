"use client";
// The sand. One set of grains is, in turn: dust → DIVYANSH → monogram → portrait → dust → closing wordmark.
// Renders only while the hero or the contact section is on screen.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { store, reducedMotion } from "@/lib/store";
import { cableMaterial, clockU, glow, tube } from "@/lib/cable";

const CAM_Z = 10, FOV = 35, VH = 2 * CAM_Z * Math.tan((FOV * Math.PI) / 360); // world height at z = 0
const low = () => innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4;

/** Same box as .portrait in globals.css, in world units: [height, centre y]. */
const portraitBox = () => {
  const narrow = innerWidth < 760;
  const h = (Math.min(narrow ? innerHeight * 0.62 : innerHeight * 0.87, innerWidth * (narrow ? 1.15 : 1.25)) / innerHeight) * VH;
  return [h, -VH / 2 + h / 2 + (narrow ? 0.25 * VH : 0)];
};

/** Current point in the story, 0..5. */
const phase = () => {
  if (store.intro < 3) return store.intro;
  const hero = document.getElementById("hero")?.getBoundingClientRect();
  if (hero && hero.bottom > 0) return reducedMotion() ? 3 : 3 + THREE.MathUtils.clamp(-hero.top / (hero.height - innerHeight * 0.6), 0, 1);
  const end = document.getElementById("contact")?.getBoundingClientRect();
  if (!end) return 4;
  return reducedMotion() ? 5 : 4 + THREE.MathUtils.clamp(((innerHeight - end.top) / end.height - 0.3) / 0.65, 0, 1);
};

// shared by grains and photo plane, so a grain lifts off exactly where the photo erodes
const shared = /* glsl */ `
uniform float p, t; uniform vec2 m; uniform float push; uniform float shock;
float hash(vec2 v){ return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 v){ vec2 i=floor(v), f=fract(v); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float order(vec2 uv){ return clamp(.6*(1.-uv.x)+.55*noise(uv*9.)-.08+.12*noise(uv*60.),0.,1.); }
float lag(float at,float o){ float x=clamp((p-at)*1.8-o*.8,0.,1.); return x*x*(3.-2.*x); }`;

const grainVert = /* glsl */ `
attribute vec3 aName, aMono, aEnd, aCol, aRnd;
uniform vec3 face, nameAt, endAt; uniform float size, W;
varying vec3 vC; varying float vA;
${shared}
vec3 swirl(vec3 q){ return vec3(sin(q.y*1.7+t*.9+q.z)+cos(q.z*2.1-t), cos(q.x*1.5-t*.7)+sin(q.z*1.9+t), sin(q.x*1.3+q.y*1.1+t*.8)); }
void main(){
  vec2 uv = position.xy+.5;
  float o = order(uv);
  float a=lag(0.,aRnd.x), b=lag(1.,aRnd.y), c=lag(2.,1.-o), d=lag(3.,o), e=lag(4.,aRnd.x);
  vec3 dust = (aRnd-.5)*vec3(W*1.3,9.,6.);
  dust += swirl(dust*.6)*.25;
  vec3 photo = vec3(position.xy*face.z+face.xy, .02);
  vec3 q = mix(dust, vec3(aName.xy*nameAt.z+nameAt.xy,0.), a);
  q = mix(q, aMono, b);
  q = mix(q, photo, c);
  q = mix(q, dust*vec3(1.,1.,.8)+vec3(1.5,.4,0.), d);
  q += vec3(3.2,1.1,1.6)*(.35+aRnd)*d*(1.-d)*2.2;              // wind
  q = mix(q, vec3(aEnd.xy*endAt.z+endAt.xy,0.), e);
  float fly = 4.*(a*(1.-a)+b*(1.-b)+c*(1.-c)+d*(1.-d)+e*(1.-e));
  q += swirl(q*.9+aRnd*2.)*fly*.22;
  vec2 dm = q.xy-m; float near = exp(-dot(dm,dm)*3.2);
  vec2 away = normalize(dm+(aRnd.xy-.5)*.2);
  q.xy += away*near*push*(.2+aRnd.z*.6); q.z += near*push*aRnd.x;
  float blast = exp(-shock*2.2)*smoothstep(0.,.12,shock);
  q += (vec3(away,aRnd.z)*(.4+aRnd.x)*1.8)*blast*exp(-dot(dm,dm)*.25);
  // once the photo has taken over, only disturbed grains stay visible
  float settled = smoothstep(.8,1.,c)*(1.-smoothstep(0.,.12,d));
  float loose = clamp(near*(push-.3)*2.+blast,0.,1.);
  float form = max(max(a*(1.-c),c*(1.-d)),e);
  vA = mix(.28,1.,clamp(form+fly,0.,1.))*mix(1.,loose*.8,settled);
  vec3 gold = mix(vec3(1.,.8,.16),vec3(.96,.95,.92),step(.72,aRnd.y)*.8)*(.65+.35*aRnd.z);
  vC = mix(gold, aCol*1.15, c*(1.-d));
  vec4 mv = modelViewMatrix*vec4(q,1.);
  gl_Position = projectionMatrix*mv;
  gl_PointSize = size*(.55+aRnd.z*.9)*(10./-mv.z)*(1.+.9*a*(1.-b));
}`;
const grainFrag = /* glsl */ `
varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-.5); if(r>.5||vA<.01) discard; gl_FragColor=vec4(vC,vA*smoothstep(.5,.3,r)); }`;

const photoVert = /* glsl */ `varying vec2 vUv; varying vec2 vW;
void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }`;
const photoFrag = /* glsl */ `
uniform sampler2D map; uniform vec2 ptr; varying vec2 vUv; varying vec2 vW;
${shared}
void main(){
  // a coarse depth map: head and nose lean out, shoulders stay back. The face itself is never warped.
  float head = smoothstep(.34,.05,length((vUv-vec2(.5,.62))*vec2(1.,.85)));
  vec2 uv = vUv - ptr*.012*(head-.3);
  float near = exp(-dot(vW-m,vW-m)*2.6)*push*(1.-smoothstep(0.,.25,head));
  uv += (vec2(noise(vUv*14.+t),noise(vUv*14.-t))-.5)*near*.045;
  vec4 c = texture2D(map,uv);
  // rim: where the silhouette ends in the direction of the light
  vec2 l = normalize(vec2(-.75+ptr.x*.8,.55+ptr.y*.4));
  float edge = 0.; for(int i=1;i<=5;i++) edge += 1.-texture2D(map,uv+l*.0017*float(i)).a;
  float back = 0.; for(int i=1;i<=4;i++) back += 1.-texture2D(map,uv+vec2(.9,.3)*.002*float(i)).a;
  float lit = .78+.34*dot(normalize(vUv-.5+1e-4),l)*length(vUv-.5)*1.6;
  vec3 col = c.rgb*lit;
  col += vec3(1.,.74,.3)*pow(edge/5.,1.5)*.24 + vec3(.3,.45,.75)*pow(back/4.,1.6)*.22;
  float o = order(vUv), on = smoothstep(.78,1.,lag(2.,1.-o)), off = lag(3.,o);
  float keep = on*(1.-smoothstep(.0,.16,off));
  col += vec3(1.,.7,.1)*smoothstep(0.,.05,off)*1.4;
  float a = c.a*keep*smoothstep(0.,.1,vUv.y);
  if(a<.004) discard;
  gl_FragColor = vec4(col,a);
  #include <colorspace_fragment>
}`;

/** Random ink positions of an element's text, relative to its centre, in CSS px. */
function sampleText(el: HTMLElement, n: number) {
  const cs = getComputedStyle(el), w = el.offsetWidth, h = el.offsetHeight, c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  if (cs.letterSpacing !== "normal") g.letterSpacing = cs.letterSpacing;
  const text = el.textContent!.toUpperCase(), f = g.measureText(text);
  g.fillText(text, 0, (h - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent);
  return pick(g.getImageData(0, 0, w, h), n, (x, y) => [x - w / 2, h / 2 - y, 0]).pos;
}
function pick(img: ImageData, n: number, place: (x: number, y: number) => number[]) {
  const ink: number[] = [], pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] > 140) ink.push(i >> 2);
  const c = new THREE.Color();
  for (let i = 0; i < n && ink.length; i++) {
    const k = ink[(Math.random() * ink.length) | 0], x = k % img.width, y = (k / img.width) | 0;
    pos.set(place(x + Math.random(), y + Math.random()), i * 3);
    c.setRGB(img.data[k * 4] / 255, img.data[k * 4 + 1] / 255, img.data[k * 4 + 2] / 255);
    col.set([c.r, c.g, c.b], i * 3);
  }
  return { pos, col };
}

// Monogram: two Ds, each a stem and two arcs. These six pieces are also the metal drifting around the portrait.
const dPiece = (i: number) => {
  const s = new THREE.Shape(), k = i % 3;
  if (k === 0) { s.moveTo(0, -0.5); s.lineTo(0.2, -0.5); s.lineTo(0.2, 0.5); s.lineTo(0, 0.5); }
  else {
    const f = k === 1 ? 1 : -1;
    s.moveTo(0.25, f * 0.5); s.lineTo(0.35, f * 0.5);
    s.absarc(0.35, 0, 0.5, (f * Math.PI) / 2, f * 0.04, f > 0);
    s.absarc(0.35, 0, 0.3, f * 0.07, (f * Math.PI) / 2, f < 0);
    s.lineTo(0.25, f * 0.3);
  }
  return s;
};
const FREE: [number, number, number][] = [[-4.6, 0.9, -2], [-2.3, -1.55, 2], [2.7, 0.35, -2.4], [3.5, 1.5, 0.6], [-2.5, 1.0, -1], [2.7, -1.5, 2.2]];
const MONO = 1.9; // monogram height

function Metal({ scene }: { scene: { p: number } }) {
  const group = useRef<THREE.Group>(null);
  const { gl, scene: root, size } = useThree();
  const parts = useMemo(() => {
    const steel = new THREE.MeshStandardMaterial({ color: "#c9ced6", metalness: 1, roughness: 0.22 });
    const gold = new THREE.MeshStandardMaterial({ color: "#FFCC29", metalness: 1, roughness: 0.28 });
    const pieces = FREE.map((free, i) => {
      const geo = new THREE.ExtrudeGeometry(dPiece(i), { depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 20 });
      geo.computeBoundingBox();
      const c = geo.boundingBox!.getCenter(new THREE.Vector3());
      geo.translate(-c.x, -c.y, -c.z);
      return { geo, mat: i < 3 ? steel : gold, free, home: [(c.x + (i < 3 ? 0 : 0.98) - 0.92) * MONO, c.y * MONO, 0] };
    });
    const shard = new THREE.TetrahedronGeometry(0.16);
    return { steel, gold, pieces, shard, shards: Array.from({ length: 9 }, (_, i) => [Math.cos(i * 2.4) * (3 + (i % 3)), Math.sin(i * 1.7) * 2.6, (i % 4) - 1.5]) };
  }, []);
  useEffect(() => {
    const gen = new THREE.PMREMGenerator(gl), env = gen.fromScene(new RoomEnvironment(), 0.04);
    root.environment = env.texture;
    return () => { root.environment = null; env.dispose(); gen.dispose(); };
  }, [gl, root]);
  useEffect(() => () => { parts.pieces.forEach((x) => x.geo.dispose()); parts.shard.dispose(); parts.steel.dispose(); parts.gold.dispose(); }, [parts]);
  useFrame(({ clock }) => {
    const p = scene.p, still = reducedMotion(), t = still ? 0 : clock.elapsedTime, S = THREE.MathUtils.smoothstep;
    const k = S(p, 0.9, 1.8) * (1 - S(p, 2.1, 2.9)); // k: 1 = assembled
    const spread = Math.min(1, size.width / size.height / 1.55), away = S(p, 3, 4);
    group.current!.children.forEach((m, i) => {
      if (i < 6) {
        const { free, home } = parts.pieces[i];
        const fx = free[0] * spread * (1 + away * 0.6), fy = free[1] + Math.sin(t * 0.6 + i * 1.3) * 0.16 + away * (i % 2 ? 3 : -2), fz = free[2] + away * 2;
        m.position.set(
          THREE.MathUtils.lerp(fx + store.px * free[2] * 0.12, home[0], k),
          THREE.MathUtils.lerp(fy + store.py * free[2] * 0.1, home[1], k),
          THREE.MathUtils.lerp(fz, 0.3, k));
        const r = 1 - k;
        m.rotation.set((t * 0.25 + i + away * 3) * r, (t * 0.3 + i * 2 + away * 4) * r + k * store.px * 0.5, (i * 0.7 + away * 2) * r);
        m.scale.setScalar(THREE.MathUtils.lerp(0.95 * Math.max(0.55, spread), MONO, k));
      } else {
        const [x, y, z] = parts.shards[i - 6];
        m.position.set(x * spread * (1 + away * 0.5), y + Math.sin(t * 0.5 + i) * 0.25 + away * 2, z);
        m.rotation.set(t * 0.4 + i, t * 0.3 + p * 2, 0);
      }
      // phones: nothing drifts behind the small type at the bottom
      m.visible = p > 0.5 && p < 4 && (size.width >= 760 || k > 0 || m.position.y > -0.9);
    });
  });
  return (
    <group ref={group}>
      {parts.pieces.map((x, i) => <mesh key={i} geometry={x.geo} material={x.mat} />)}
      {parts.shards.map((_, i) => <mesh key={`s${i}`} geometry={parts.shard} material={i % 3 ? parts.steel : parts.gold} />)}
    </group>
  );
}

function Sand({ scene, path, onReady }: { scene: { p: number }; path: string; onReady: () => void }) {
  const { size, gl } = useThree();
  const plane = useRef<THREE.Mesh>(null), lamp = useRef<THREE.PointLight>(null);
  const N = useMemo(() => (low() ? 9000 : 26000), []);
  const common = useMemo(() => ({ p: { value: 0 }, t: { value: 0 }, m: { value: new THREE.Vector2(99, 99) }, push: { value: 0 }, shock: { value: 9 } }), []);
  const grains = useMemo(() => {
    const geo = new THREE.BufferGeometry(), rnd = new Float32Array(N * 3).map(() => Math.random());
    for (const a of ["position", "aName", "aMono", "aEnd", "aCol"]) geo.setAttribute(a, new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("aRnd", new THREE.BufferAttribute(rnd, 3));
    const mat = new THREE.ShaderMaterial({
      vertexShader: grainVert, fragmentShader: grainFrag, transparent: true, depthWrite: false,
      uniforms: { ...common, face: { value: new THREE.Vector3() }, nameAt: { value: new THREE.Vector3() }, endAt: { value: new THREE.Vector3() }, size: { value: 3 }, W: { value: 10 } },
    });
    return { geo, mat };
  }, [N, common]);
  const photo = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: photoVert, fragmentShader: photoFrag, transparent: true, depthWrite: false,
    uniforms: { ...common, map: { value: null as THREE.Texture | null }, ptr: { value: new THREE.Vector2() } },
  }), [common]);
  const set = (name: string, data: Float32Array) => {
    const a = grains.geo.attributes[name] as THREE.BufferAttribute;
    a.array.set(data); a.needsUpdate = true;
  };

  useEffect(() => {
    let dead = false;
    new THREE.TextureLoader().load("/me/portrait.webp", (tex) => {
      if (dead) return tex.dispose();
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = gl.capabilities.getMaxAnisotropy();
      photo.uniforms.map.value = tex;
      const c = document.createElement("canvas"), R = 260;
      c.width = c.height = R;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(tex.image as HTMLImageElement, 0, 0, R, R);
      const { pos, col } = pick(g.getImageData(0, 0, R, R), N, (x, y) => [x / R - 0.5, 0.5 - y / R, 0]);
      set("position", pos); set("aCol", col);
      // monogram grains sit on the faces of the metal pieces
      g.clearRect(0, 0, R, R);
      g.setTransform(R / 2, 0, 0, -R / 2, 4, R / 2);
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        dPiece(i).getPoints(20).forEach((v) => g.lineTo(v.x + (i < 3 ? 0 : 0.98), v.y));
        g.fill();
      }
      g.resetTransform();
      set("aMono", pick(g.getImageData(0, 0, R, R), N, (x, y) => [(((x - 4) / R) * 2 - 0.92) * MONO, (0.5 - y / R) * 2 * MONO, 0.3 + Math.random() * 0.3]).pos);
      document.fonts.ready.then(() => { if (!dead) onReady(); });
    }, undefined, onReady);
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- textures and targets are built once
  }, []);

  // word shapes follow the real DOM text, so they are resampled when it changes size
  useEffect(() => {
    let dead = false;
    const id = setTimeout(() => document.fonts.ready.then(() => {
      if (dead) return;
      const name = document.querySelector<HTMLElement>("[data-grain=name]"), end = document.querySelector<HTMLElement>("[data-grain=end]");
      if (name) set("aName", sampleText(name, N));
      if (end) set("aEnd", sampleText(end, N));
    }), 60);
    return () => { dead = true; clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, path]);

  useEffect(() => () => { grains.geo.dispose(); grains.mat.dispose(); photo.uniforms.map.value?.dispose(); photo.dispose(); }, [grains, photo]);

  useFrame(({ clock }, dt) => {
    const p = (scene.p = phase()), u = grains.mat.uniforms, unit = VH / innerHeight, still = reducedMotion();
    const [h, cy] = portraitBox(), out = THREE.MathUtils.clamp(p - 3, 0, 1);
    common.p.value = p;
    common.t.value = still ? 0 : clock.elapsedTime;
    common.shock.value = performance.now() / 1000 - store.shockAt;
    store.speed *= Math.exp(-dt * 3);
    common.push.value = still ? 0 : THREE.MathUtils.damp(common.push.value, Math.min(1, 0.12 + store.speed), 6, dt);
    const W = (VH * size.width) / size.height;
    common.m.value.set((store.px * W) / 2, (store.py * VH) / 2);
    u.W.value = W;
    u.size.value = (low() ? 2.1 : 2.3) * gl.getPixelRatio() * Math.max(0.85, Math.min(1.3, size.height / 900));
    u.face.value.set(0, cy, h);
    for (const k of ["name", "end"] as const) {
      const el = document.querySelector(`[data-grain=${k}]`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      u[`${k}At`].value.set((r.left + r.width / 2 - innerWidth / 2) * unit, (innerHeight / 2 - r.top - r.height / 2) * unit, unit);
    }
    const mesh = plane.current!;
    mesh.visible = p > 2 && p < 4 && !!photo.uniforms.map.value;
    mesh.position.set(0, cy, 0);
    mesh.scale.setScalar(h * (1 + out * 0.08));
    if (!still) {
      mesh.rotation.y = THREE.MathUtils.damp(mesh.rotation.y, store.px * 0.09, 4, dt);
      mesh.rotation.x = THREE.MathUtils.damp(mesh.rotation.x, -store.py * 0.05, 4, dt);
      const ptr = photo.uniforms.ptr.value;
      ptr.x = THREE.MathUtils.damp(ptr.x, store.px, 4, dt); ptr.y = THREE.MathUtils.damp(ptr.y, store.py, 4, dt);
    }
    lamp.current!.position.set((store.px * W) / 2, (store.py * VH) / 2, 3);
  });
  return (
    <>
      <pointLight ref={lamp} color="#FFCC29" intensity={30} />
      <mesh ref={plane} material={photo}><planeGeometry /></mesh>
      <points geometry={grains.geo} material={grains.mat} frustumCulled={false} renderOrder={2} />
    </>
  );
}

/** Finale: the cables that ran through the whole page close into one knot around a core, and reach out to every section link. */
function Conduit({ scene }: { scene: { p: number } }) {
  const group = useRef<THREE.Group>(null), knot = useRef<THREE.Group>(null);
  const made = useMemo(() => {
    const g = new THREE.Group(), spokes = new THREE.Group(), mats: THREE.ShaderMaterial[] = [];
    ["#FFCC29", "#F5F2EA", "#B7C9A4"].forEach((c, i) => {
      const m = cableMaterial(c, 3, 0.16 + i * 0.03);
      // a trefoil strand, offset per cable; everything is in units of the .core box
      const pts = Array.from({ length: 90 }, (_, k) => {
        const a = (k / 90) * Math.PI * 2, o = (i * Math.PI * 2) / 3, r = 0.245 + Math.cos(a * 3 + o) * 0.055;
        return new THREE.Vector3(Math.cos(a * 2) * r, Math.sin(a * 2) * r, Math.sin(a * 3 + o) * 0.1);
      });
      g.add(new THREE.Mesh(tube(new THREE.CatmullRomCurve3(pts, true), i ? 0.0045 : 0.0075, low() ? 240 : 420, true), m));
      mats.push(m);
    });
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 - (i * Math.PI * 2) / 5, at = (r: number, turn: number, z: number) => new THREE.Vector3(Math.cos(a + turn) * r, Math.sin(a + turn) * r, z);
      const m = cableMaterial(["#FFCC29", "#B7C9A4", "#8fb3e8", "#FFCC29", "#F5F2EA"][i], 1, 0.4);
      spokes.add(new THREE.Mesh(tube(new THREE.CatmullRomCurve3([at(0.27, 0.5, -0.06), at(0.33, 0.34, 0.03), at(0.38, 0.1, 0.02), at(0.435, 0, 0)]), 0.0065, 40), m));
      mats.push(m);
    }
    const core = glow("#FFCC29", 0.95, 0.3);
    return { g, spokes, mats, core };
  }, []);
  useEffect(() => () => { [made.g, made.spokes].forEach((x) => x.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose(); } })); made.core.material.dispose(); }, [made]);
  useFrame(({ clock }) => {
    const k = THREE.MathUtils.smoothstep(scene.p, 4.02, 4.7), t = reducedMotion() ? 0 : clock.elapsedTime, g = group.current!, el = document.querySelector(".core");
    g.visible = k > 0 && !!el;
    if (!g.visible) return;
    const r = el!.getBoundingClientRect(), unit = VH / innerHeight;
    clockU.value = t;
    made.mats.forEach((m) => { m.uniforms.grow.value = k >= 1 ? 1.01 : k; m.uniforms.on.value = 0.85; });
    made.core.material.opacity = 0.3 * k;
    g.position.set((r.left + r.width / 2 - innerWidth / 2) * unit, (innerHeight / 2 - r.top - r.height / 2) * unit, 0);
    g.scale.setScalar(r.width * unit);
    knot.current!.rotation.set(0.2 + store.py * 0.25, store.px * 0.35 + Math.sin(t * 0.25) * 0.25, t * 0.06);
  });
  return <group ref={group}><group ref={knot}><primitive object={made.g} /></group><primitive object={made.spokes} /><primitive object={made.core} /></group>;
}

/** Steps resolution down a quarter at a time if the device cannot hold ~45 fps; never below 1. */
function Governor() {
  const setDpr = useThree((s) => s.setDpr), dpr = useRef(Math.min(devicePixelRatio, 2)), frames = useRef({ n: 0, t: 0 });
  useFrame((_, dt) => {
    const f = frames.current;
    if (dt > 0.2) return; // just resumed
    f.n++; f.t += dt;
    if (f.n < 90) return;
    if (f.t / f.n > 1 / 45) setDpr(Math.max(1, (dpr.current -= 0.25)));
    f.n = f.t = 0;
  });
  return null;
}

export default function World({ path, onReady }: { path: string; onReady: () => void }) {
  const [on, setOn] = useState(false);
  const scene = useMemo(() => ({ p: 0 }), []);
  useEffect(() => {
    const seen = new Set<Element>();
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); setOn(seen.size > 0); });
    document.querySelectorAll("#hero, #contact").forEach((e) => io.observe(e));
    return () => { io.disconnect(); setOn(false); };
  }, [path]);
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0, CAM_Z], fov: FOV }} gl={{ antialias: !low(), alpha: true, powerPreference: "high-performance" }}
      frameloop={on ? "always" : "never"} style={{ visibility: on ? "visible" : "hidden" }}>
      <Conduit scene={scene} />
      <Metal scene={scene} />
      <Sand scene={scene} path={path} onReady={onReady} />
      <Governor />
    </Canvas>
  );
}
