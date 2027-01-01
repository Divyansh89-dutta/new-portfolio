"use client";
// Two instances run: one above the page, one (back) between the hero title and the portrait.
// Words in [data-sand] elements crumble into particles under the mouse and reassemble.
// One shared 2D canvas. The DOM text is never touched (stays selectable); it is only painted
// transparent through the CSS Custom Highlight API while its particles are airborne.
import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/store";

type P = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; s: number };
type Word = { range: Range; color: string; parts: P[]; size: number; ink: HTMLCanvasElement; over: Element | null };

const PAD = 8;
const dpr = () => Math.min(devicePixelRatio, 2);

const words = (el: HTMLElement) => {
  // poster-size type crumbles letter by letter, which keeps the grains fine and the count bounded
  const big = parseFloat(getComputedStyle(el).fontSize) > 110;
  const out: Range[] = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode())
    for (const m of n.textContent!.matchAll(big ? /\S/g : /\S+/g)) {
      const r = document.createRange();
      r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
      out.push(r);
    }
  return out;
};

function build(range: Range): Word | null {
  const host = range.startContainer.parentElement!, cs = getComputedStyle(host), r = range.getBoundingClientRect();
  if (!r.width) return null;
  const c = document.createElement("canvas"), pad = PAD;
  c.width = Math.ceil(r.width) + pad * 2; c.height = Math.ceil(r.height) + pad * 2;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const font = (px: number) => `${cs.fontStyle} ${cs.fontWeight} ${px}px ${cs.fontFamily}`, px = parseFloat(cs.fontSize);
  g.font = font(px);
  g.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
  let text = range.toString();
  if (cs.textTransform === "uppercase") text = text.toUpperCase();
  // scroll scenes scale headings with transforms, which the computed font size does not know about
  const zoom = r.width / g.measureText(text).width;
  if (Math.abs(zoom - 1) > 0.03) { g.font = font(px * zoom); g.letterSpacing = "0px"; }
  const m = g.measureText(text);
  const base = pad + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
  g.fillText(text, pad, base, r.width);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  // grain spacing grows with the word so the particle count stays bounded
  const size = Math.max(1.6, Math.sqrt((r.width * r.height) / 14000));
  const parts: P[] = [];
  for (let y = 0; y < c.height; y += size)
    for (let x = 0; x < c.width; x += size)
      if (data[((y | 0) * c.width + (x | 0)) * 4 + 3] > 120) {
        const hx = x - pad, hy = y - pad;
        parts.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, s: size * (0.45 + Math.random() * 0.5) });
      }
  // gradient/transparent text has no usable colour
  const color = /(, 0\)|transparent)/.test(cs.color) ? "#F5F2EA" : cs.color;
  // the same glyphs at device resolution: grains at rest are this drawing, so edges stay as crisp as the page text
  const ink = document.createElement("canvas"), d = dpr(), k = ink.getContext("2d")!;
  ink.width = c.width * d; ink.height = c.height * d;
  k.scale(d, d); k.font = g.font; k.letterSpacing = g.letterSpacing; k.fillStyle = color; k.fillText(text, pad, base, r.width);
  return { range, color, parts, size, ink, over: host.closest("[data-sand]")!.parentElement!.querySelector("[data-over]") };
}

export default function Sand({ back }: { back?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (reducedMotion() || !("highlights" in CSS) || !matchMedia("(pointer: fine)").matches) return;
    const c = canvas.current!, g = c.getContext("2d")!;
    const mark = new Highlight(), scratch = document.createElement("canvas"), sg = scratch.getContext("2d")!;
    const name = back ? "sand-back" : "sand", targets = back ? "[data-sand=back]" : "[data-sand]:not([data-sand=back])";
    CSS.highlights.set(name, mark);
    const live = new Map<string, Word>();
    let mx = -999, my = -999, mvx = 0, mvy = 0, raf = 0;
    const keys = new WeakMap<HTMLElement, number>();
    let ids = 0;

    const inside = (r: DOMRect, m = 0) => mx >= r.left - m && mx <= r.right + m && my >= r.top && my <= r.bottom;
    const frame = () => {
      const d = dpr();
      if (c.width !== Math.round(innerWidth * d) || c.height !== Math.round(innerHeight * d)) { c.width = innerWidth * d; c.height = innerHeight * d; }
      g.setTransform(d, 0, 0, d, 0, 0);
      // fade instead of clear = short trails
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, 0, innerWidth, innerHeight);
      g.globalCompositeOperation = "source-over";
      const speed = Math.min(40, Math.hypot(mvx, mvy)), clock = performance.now() / 600;
      for (const [key, w] of live) {
        const r = w.range.getBoundingClientRect(), hot = inside(r, w.parts.length > 2500 ? 50 : 0);
        let moving = hot;
        g.fillStyle = w.color;
        g.save();
        if (w.over) { // the element in front of this word stays in front of its grains
          const o = w.over.getBoundingClientRect();
          g.beginPath(); g.rect(0, 0, innerWidth, innerHeight); g.rect(o.left, o.top, o.width, o.height); g.clip("evenodd");
        }
        if (scratch.width < w.ink.width) scratch.width = w.ink.width;
        if (scratch.height < w.ink.height) scratch.height = w.ink.height;
        sg.setTransform(1, 0, 0, 1, 0, 0);
        sg.clearRect(0, 0, scratch.width, scratch.height);
        sg.drawImage(w.ink, 0, 0);
        sg.setTransform(d, 0, 0, d, 0, 0);
        for (const p of w.parts) {
          const dx = p.x + r.left - mx, dy = p.y + r.top - my, dist = Math.hypot(dx, dy) || 1;
          if (hot && dist < 90) {
            const f = (1 - dist / 90) * (0.6 + speed * 0.09);
            p.vx += (dx / dist) * f + mvx * f * 0.04 + (Math.random() - 0.5) * 0.7;
            p.vy += (dy / dist) * f + mvy * f * 0.04 + (Math.random() - 0.5) * 0.7 + 0.08; // gravity
          }
          if (hot) { // airborne grains ride a slow turbulent field
            const loose = Math.min(1, (Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy)) / 30);
            p.vx += Math.sin(p.y * 0.03 + clock) * 0.22 * loose; p.vy += Math.cos(p.x * 0.03 - clock) * 0.22 * loose;
          }
          const k = hot ? 0.012 : 0.07; // weak pull while disturbed, firm on release
          p.vx = (p.vx + (p.hx - p.x) * k) * 0.86; p.vy = (p.vy + (p.hy - p.y) * k) * 0.86;
          p.x += p.vx; p.y += p.vy;
          if (Math.abs(p.x - p.hx) > 0.6 || Math.abs(p.vx) > 0.15 || Math.abs(p.y - p.hy) > 0.6) moving = true;
          const off = Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy);
          if (off < 0.9) continue; // at rest: already in the crisp drawing
          const loose = Math.min(1, off / 14), s = (w.size + 0.6) * (1 - loose) + p.s * loose;
          sg.clearRect(p.hx + PAD, p.hy + PAD, w.size + 0.4, w.size + 0.4);
          g.fillRect(p.x + r.left, p.y + r.top, s, s);
        }
        g.drawImage(scratch, 0, 0, w.ink.width, w.ink.height, r.left - PAD, r.top - PAD, w.ink.width / d, w.ink.height / d);
        g.restore();
        if (!moving) { mark.delete(w.range); live.delete(key); }
      }
      mvx *= 0.8; mvy *= 0.8;
      if (live.size) raf = requestAnimationFrame(frame);
      else { raf = 0; g.clearRect(0, 0, innerWidth, innerHeight); }
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mvx = mx < -900 ? 0 : e.clientX - mx; mvy = my < -900 ? 0 : e.clientY - my;
      mx = e.clientX; my = e.clientY;
      if (e.buttons) return; // don't fight text selection
      for (const el of document.querySelectorAll<HTMLElement>(targets)) {
        if (!inside(el.getBoundingClientRect())) continue;
        if (!keys.has(el)) keys.set(el, ++ids);
        words(el).forEach((range, i) => {
          const key = `${keys.get(el)}:${i}`;
          if (live.has(key) || !inside(range.getBoundingClientRect(), parseFloat(getComputedStyle(el).fontSize) > 110 ? 50 : 0)) return;
          const w = build(range);
          if (!w) return;
          live.set(key, w);
          mark.add(range);
          if (!raf) raf = requestAnimationFrame(frame);
        });
      }
    };
    addEventListener("pointermove", move, { passive: true });
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(raf); CSS.highlights.delete(name); };
  }, [back]);
  return <canvas ref={canvas} className={back ? "sand back" : "sand"} aria-hidden />;
}
