// Night road for the journey section: the camera drives along one spline, a gate of light marks each stop.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cableMaterial, clockU, glow, tube } from "./cable";
import { store } from "./store";

const FOG = "#0c1526";

function palm() {
  const trunk = new THREE.CylinderGeometry(0.07, 0.15, 5, 7, 6), p = trunk.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + 2.5) / 5; p.setX(i, p.getX(i) + k * k * 0.9); p.setY(i, p.getY(i) + 2.5); }
  const parts: THREE.BufferGeometry[] = [trunk];
  for (let i = 0; i < 9; i++) {
    const leaf = new THREE.PlaneGeometry(2.5, 0.42, 7, 1), q = leaf.attributes.position;
    for (let k = 0; k < q.count; k++) { const u = (q.getX(k) + 1.25) / 2.5; q.setXYZ(k, u * 2.4, 0.55 * Math.sin(u * 2.1) - u * u * 1.5, q.getY(k) * Math.sin(Math.min(1, u + 0.12) * Math.PI) * 1.2); }
    parts.push(leaf.rotateY((i / 9) * Math.PI * 2).translate(0.9, 5, 0));
  }
  const merged = mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
  merged.computeVertexNormals();
  parts.forEach((g) => g.dispose());
  return merged;
}

export function mountRoad(host: HTMLElement, stops: number) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1, 0.1, 120);
  scene.fog = new THREE.Fog(FOG, 12, 62);
  scene.add(new THREE.HemisphereLight("#6f8fc4", "#1b1408", 1.1));
  const low = new THREE.DirectionalLight("#ffb84d", 2.4);
  low.position.set(4, 1.6, -10);
  scene.add(low);
  const head = new THREE.PointLight("#ffdf8a", 60, 26, 1.6);
  scene.add(head);

  const GAP = 24, len = GAP * (stops + 2.6);
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const z = -(i / 23) * len; return new THREE.Vector3(Math.sin(z * 0.052) * 5.2, Math.sin(z * 0.04 + 1) * 0.9, z); }));
  const N = 700, at = new THREE.Vector3(), tan = new THREE.Vector3(), side = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

  // asphalt ribbon
  const pos = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    curve.getPointAt(i / N, at); curve.getTangentAt(i / N, tan); side.crossVectors(tan, UP).normalize().multiplyScalar(2.7);
    pos.set([at.x - side.x, at.y, at.z - side.z, at.x + side.x, at.y, at.z + side.z], i * 6);
    uv.set([0, (i / N) * len, 1, (i / N) * len], i * 4);
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const ribbon = new THREE.BufferGeometry();
  ribbon.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  ribbon.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  ribbon.setIndex(idx);
  const tar = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: { t: clockU, here: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vUv; varying float vD; uniform float t, here;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      void main(){
        float x=vUv.x, w=fwidth(x)*1.2;
        vec3 c=vec3(.032,.04,.058)+h(floor(vUv*vec2(160.,26.)))*.014*smoothstep(26.,4.,vD);
        float beam=exp(-pow((x-.5)*2.4,2.))*smoothstep(1.,4.,vUv.y-here)*smoothstep(22.,5.,vUv.y-here);
        c+=vec3(.5,.38,.16)*beam*.32;
        float dash=smoothstep(.012+w,.012,abs(x-.5))*step(.45,fract(vUv.y*.28));
        float edge=smoothstep(.012+w,.012,min(abs(x-.045),abs(x-.955)));
        float s=fract(vUv.y*.045-t*.22), comet=pow(s,8.);
        c=mix(c,vec3(.95,.92,.84),dash*.75);
        c=mix(c,vec3(1.,.72,.12)*(.55+comet*1.6),edge);
        gl_FragColor=vec4(c,smoothstep(64.,20.,vD));
        #include <colorspace_fragment>
      }`,
  });
  scene.add(new THREE.Mesh(ribbon, tar));
  // the energy thread runs beside the road the whole way
  const thread = cableMaterial("#FFCC29", 9, 0.35);
  thread.uniforms.on.value = 0.9;
  const rail = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => {
    curve.getPointAt(i / 89, at); curve.getTangentAt(i / 89, tan); side.crossVectors(tan, UP).normalize();
    return at.clone().addScaledVector(side, -3.5 + Math.sin(i * 0.9) * 0.25).setY(at.y + 0.35 + Math.sin(i * 0.55) * 0.3);
  }));
  const rope = new THREE.Mesh(tube(rail, 0.055, 500), thread);
  scene.add(rope);

  const tree = palm(), bark = new THREE.MeshStandardMaterial({ color: "#16263a", roughness: 0.85, side: THREE.DoubleSide });
  const trees = new THREE.InstancedMesh(tree, bark, 84), m = new THREE.Object3D();
  for (let i = 0; i < 84; i++) {
    const r = (k: number) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return s - Math.floor(s); };
    curve.getPointAt(Math.min(1, (i + r(1)) / 84), at); curve.getTangentAt(Math.min(1, i / 84), tan); side.crossVectors(tan, UP).normalize();
    m.position.copy(at).addScaledVector(side, (i % 2 ? 1 : -1) * (5.4 + r(2) * 7)); m.position.y -= 0.3;
    m.rotation.set(0, r(3) * 6.28, 0); m.scale.setScalar(0.75 + r(4) * 0.7); m.updateMatrix();
    trees.setMatrixAt(i, m.matrix);
  }
  scene.add(trees);

  const arch = new THREE.TorusGeometry(3.3, 0.05, 10, 64, Math.PI), post = new THREE.TorusGeometry(3.55, 0.018, 8, 64, Math.PI);
  const gates = Array.from({ length: stops }, (_, i) => {
    const u = (GAP * (i + 1) + 7) / len, g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: "#FFCC29", fog: true });
    curve.getPointAt(u, at); curve.getTangentAt(u, tan);
    g.position.copy(at); g.lookAt(at.clone().add(tan));
    const a = glow("#FFCC29", 2.2, 0.5), b = glow("#FFCC29", 2.2, 0.5);
    a.position.x = -3.3; b.position.x = 3.3;
    g.add(new THREE.Mesh(arch, mat), new THREE.Mesh(post, mat), a, b);
    scene.add(g);
    return { g, mat, a, b };
  });

  const D = 420, dust = new Float32Array(D * 3);
  for (let i = 0; i < D; i++) { curve.getPointAt(Math.random(), at); dust.set([at.x + (Math.random() - 0.5) * 18, at.y + 0.3 + Math.random() * 5, at.z + (Math.random() - 0.5) * 8], i * 3); }
  const dustGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const dustMat = new THREE.PointsMaterial({ color: "#FFCC29", size: 0.045, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
  scene.add(new THREE.Points(dustGeo, dustMat));

  let goal = 0, now = 0, raf = 0, on = false, last = 0;
  const look = new THREE.Vector3(), day = new THREE.Color("#FFCC29"), rest = new THREE.Color("#6d5a1c");
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the vanishing point clear of the copy: right of centre on wide screens, high on phones
    if (w > 860) camera.setViewOffset(w, h, -w * 0.1, h * 0.02, w, h); else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    camera.updateProjectionMatrix();
  };
  const draw = (ms: number) => {
    const dt = Math.max(0, Math.min(0.05, (ms - last) / 1000 || 0.016)), t = ms / 1000;
    last = ms;
    clockU.value = t;
    now += (goal - now) * (1 - Math.exp(-dt * 5));
    const i = Math.floor(now), f = now - i, s = (i + f * f * (3 - 2 * f)) * GAP; // settles at each stop
    curve.getPointAt(Math.min(1, s / len), camera.position); curve.getPointAt(Math.min(1, (s + 9) / len), look); curve.getTangentAt(Math.min(1, (s + 9) / len), tan);
    camera.position.y += 1.75 + Math.sin(t * 0.7) * 0.03; camera.position.x += store.px * 0.25;
    look.y += 1.2;
    camera.lookAt(look);
    camera.rotateZ(-tan.x * 0.1);
    head.position.copy(camera.position).lerp(look, 0.35);
    tar.uniforms.here.value = s;
    gates.forEach((g, k) => {
      const hot = Math.max(0, 1 - Math.abs(now - (k + 1)) * 1.6);
      g.mat.color.lerpColors(rest, day, hot);
      g.a.material.opacity = g.b.material.opacity = 0.2 + hot * (0.6 + Math.sin(t * 3) * 0.1);
      g.g.visible = Math.abs(k + 1 - now) < 2.6;
    });
    renderer.render(scene, camera);
    raf = on ? requestAnimationFrame(draw) : 0;
  };
  const ro = new ResizeObserver(size);
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); } });
  io.observe(host);
  return {
    go(s: number) { goal = s; },
    destroy() {
      on = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      [ribbon, tar, rope.geometry, thread, tree, bark, trees, arch, post, dustGeo, dustMat].forEach((x) => x.dispose());
      gates.forEach((g) => { g.mat.dispose(); g.a.material.dispose(); g.b.material.dispose(); });
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    },
  };
}
