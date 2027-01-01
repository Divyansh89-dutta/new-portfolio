// The energy cable used everywhere a wire appears in 3D: skills network, finale structure, arena.
import * as THREE from "three";

export const clockU = { value: 0 }; // one clock for every cable

/** Dark braided jacket with comets of light running from the first point to the last. `on` 0..1 lifts or dims it. */
export function cableMaterial(color: string, reps = 2, speed = 0.45) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { t: clockU, tint: { value: new THREE.Color(color) }, reps: { value: reps }, speed: { value: speed }, on: { value: 0.6 }, grow: { value: 1 } },
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN, vV;
      void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: /* glsl */ `varying vec2 vUv; varying vec3 vN, vV; uniform float t, reps, speed, on, grow; uniform vec3 tint;
      void main(){
        if(vUv.x>grow) discard;
        vec3 n=normalize(vN);
        float rim=pow(1.-max(dot(n,vV),0.),2.2), key=max(dot(n,normalize(vec3(-.4,.8,.5))),0.);
        float braid=.82+.18*sin((vUv.x*260.+vUv.y*12.566));
        vec3 jacket=mix(vec3(.035,.05,.085),tint*.3,.35)*(.35+key)*braid+vec3(1.)*pow(key,26.)*.45+tint*rim*.4;
        float s=fract(vUv.x*reps-t*speed), comet=pow(s,7.)+smoothstep(.985,1.,s);
        float tip=smoothstep(.03,0.,abs(grow-vUv.x))*step(grow,.995);
        gl_FragColor=vec4(jacket*(.35+.65*on)+tint*(comet*1.5+.12)*on+tint*tip*2.,mix(.16,1.,smoothstep(0.,.45,on)));
        #include <colorspace_fragment>
      }`,
  });
}

export const tube = (curve: THREE.Curve<THREE.Vector3>, radius: number, segments = 64, closed = false) =>
  new THREE.TubeGeometry(curve, segments, radius, 10, closed);

/** Soft round glow, shared by every sprite. Cheaper than a bloom pass. */
let glowTex: THREE.Texture | null = null;
export function glow(color: string, size: number, opacity = 1) {
  if (!glowTex) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "#fff"); r.addColorStop(0.18, "#ffffffb0"); r.addColorStop(0.5, "#ffffff28"); r.addColorStop(1, "#fff0");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
}
