"use client";
// The energy thread: one line down the edge of the whole page that takes the shape of whatever section it is passing.
// Redrawn on scroll only; the travelling light is a CSS animation.
import { useEffect, useRef } from "react";

const W = 34, N = 90, tau = Math.PI * 2;
const saw = (v: number) => Math.abs(((v % 1) + 1) % 1 - 0.5) * 4 - 1;
/** x offset (-1..1) at height k (0..1) of the screen */
const SHAPES: [string, (k: number) => number][] = [
  ["#hero", (k) => Math.sin(k * tau * 1.2) * 0.5],                    // drifting
  ["#about", (k) => Math.sin(k * tau * 0.6) * 0.9],                   // a bend in the road
  [".about", (k) => Math.sin(k * tau * 7) * Math.exp(-(((k - 0.5) * 4) ** 2))], // a signal
  [".sofa", (k) => 1 - Math.abs(Math.sin(k * tau * 1.5)) * 1.8],       // a bounce
  ["#work", (k) => Math.tanh(Math.sin(k * tau * 3) * 9) * 0.7],        // windows
  ["#skills", (k) => saw(k * 6) * 0.9],                                // node to node
  ["#journey", (k) => Math.sin(k * tau * 1.1) * (0.2 + k * 0.8)],      // the road, in perspective
  ["#play", (k) => Math.sin(k * tau * (2 + k * 5)) * 0.9],             // gravity, building up
  ["#contact", (k) => Math.sin(k * tau * 2) * (1 - k)],                // coming to rest
];

export default function Thread() {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const paths = [...svg.current!.querySelectorAll("path")], head = svg.current!.querySelector("circle")!;
    const parts = SHAPES.map(([sel, f]) => [document.querySelector<HTMLElement>(sel), f] as const).filter((p): p is readonly [HTMLElement, (k: number) => number] => !!p[0]);
    let raf = 0;
    const draw = () => {
      raf = 0;
      const h = innerHeight, tops = parts.map(([el]) => el.getBoundingClientRect().top);
      let d = "", hx = 0;
      const done = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - h));
      for (let i = 0; i <= N; i++) {
        const k = i / N, y = k * h;
        // each point belongs to the section it is over, blended across the seam
        let at = 0;
        tops.forEach((t, n) => { if (y >= t) at = n; });
        const near = at + 1 < tops.length ? Math.max(0, 1 - (tops[at + 1] - y) / (h * 0.3)) : 0, m = near * near * (3 - 2 * near);
        const x = W / 2 + ((1 - m) * parts[at][1](k) + (m ? m * parts[at + 1][1](k) : 0)) * (W / 2 - 4);
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
        if (k <= done) hx = x;
      }
      paths.forEach((p) => p.setAttribute("d", d));
      svg.current!.style.setProperty("--done", String(done));
      head.setAttribute("cx", hx.toFixed(1)); head.setAttribute("cy", (Math.floor(done * N) / N * h).toFixed(1));
    };
    const queue = () => { raf ||= requestAnimationFrame(draw); };
    draw();
    addEventListener("scroll", queue, { passive: true }); addEventListener("resize", queue);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", queue); removeEventListener("resize", queue); };
  }, []);
  return <svg ref={svg} className="thread" width={W} aria-hidden><path /><path pathLength={1} /><path pathLength={1} /><circle r="5" /></svg>;
}
