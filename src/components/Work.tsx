"use client";
// Horizontal reel. Each screen is a slab of glass that swings past the camera; its angle comes from where it is on screen.
import { type CSSProperties, type PointerEvent } from "react";
import gsap from "gsap";
import { links, projects } from "@/data/content";
import { reducedMotion } from "@/lib/store";
import { scrubbed, useScene } from "@/lib/motion";
import { goTo } from "./Shell";
import { Browser } from "./Preview";

const light = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType !== "mouse" || reducedMotion()) return;
  const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, s = e.currentTarget.style;
  s.setProperty("--lx", `${x * 100}%`); s.setProperty("--ly", `${y * 100}%`);
  s.setProperty("--rx", `${(0.5 - y) * 10}deg`); s.setProperty("--ry", `${(x - 0.5) * 12}deg`);
};
const unlight = (e: PointerEvent<HTMLElement>) => { const s = e.currentTarget.style; s.removeProperty("--rx"); s.removeProperty("--ry"); };
/** One ripple of liquid distortion when the cursor enters a screen. */
const ripple = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType !== "mouse" || reducedMotion()) return;
  const img = e.currentTarget.querySelector<HTMLElement>(".preview")!;
  img.style.filter = "url(#liquid)";
  gsap.fromTo("#liquid feDisplacementMap", { attr: { scale: 70 } }, { attr: { scale: 0 }, duration: 0.9, ease: "power3.out", overwrite: true, onComplete: () => { img.style.filter = ""; } });
};

export default function Work() {
  const root = useScene<HTMLElement>((el, wide) => {
    const slabs = [...el.querySelectorAll<HTMLElement>(".slab")];
    if (!wide) {
      slabs.forEach((s) => gsap.fromTo(s, { "--swing": "-28deg" }, { "--swing": "0deg", ease: "none", scrollTrigger: { trigger: s, start: "top bottom", end: "top 35%", scrub: 0.6 } }));
      return;
    }
    const track = el.querySelector<HTMLElement>(".track")!, names = [...el.querySelectorAll<HTMLElement>(".big")];
    const pose = () => {
      const at = (n: HTMLElement) => { const r = n.parentElement!.getBoundingClientRect(); return gsap.utils.clamp(-1, 1, (r.left + r.width / 2) / innerWidth - 0.5); };
      slabs.forEach((s) => { s.style.setProperty("--swing", `${at(s) * -52}deg`); s.style.setProperty("--dolly", `${-Math.abs(at(s)) * 260}px`); });
      names.forEach((n) => { n.style.transform = `translateX(${at(n) * 34}vw)`; });
    };
    scrubbed(el).to(track, { x: () => -(track.scrollWidth - innerWidth), onUpdate: pose });
    pose();
    // keyboard users: bring the focused panel into view
    const focus = (e: FocusEvent) => {
      const panel = (e.target as HTMLElement).closest<HTMLElement>(".panel");
      if (!panel || !(e.target as HTMLElement).matches(":focus-visible")) return;
      el.querySelector(".reel")!.scrollLeft = 0; // undo the browser's own scroll into the clipped track
      const k = Math.min(1, panel.offsetLeft / (track.scrollWidth - innerWidth));
      goTo(el.offsetTop + k * (el.offsetHeight - innerHeight));
    };
    el.addEventListener("focusin", focus);
    return () => el.removeEventListener("focusin", focus);
  });
  return (
    <section id="work" className="work" ref={root} tabIndex={-1} aria-labelledby="work-h">
      <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}><filter id="liquid"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G" /></filter></svg>
      <div className="reel">
        <div className="track">
          <header className="panel opener">
            <h2 id="work-h"><span data-sand>Things</span> <span data-sand>I have</span> <span data-sand className="script">shipped</span></h2>
            <p>Three full-stack builds, taken apart: the problem, the architecture, the decisions. Figures are as stated on my résumé.</p>
          </header>
          {projects.map((p) => (
            <article key={p.id} className={`panel project ${p.id}`} data-project style={{ "--bg": p.bg, "--ink": p.ink, "--c": p.color, "--n": p.short.length } as CSSProperties}>
              <h3 className="big" data-sand>{p.short}</h3>
              <div className="slab">
                <Browser p={p} href={`/work/${p.id}`} over onPointerMove={light} onPointerLeave={unlight} onPointerEnter={ripple} />
              </div>
              <div className="brief">
                <p><strong>{p.kind}.</strong> {p.overview}</p>
                <dl>{p.metrics.map(([v, l]) => <div key={l}><dt>{v}</dt><dd>{l}</dd></div>)}</dl>
                <p className="stack">{p.stack.slice(0, 6).map((t) => <span key={t}>{t}</span>)}</p>
                <div className="actions">
                  <a className="btn" href={`/work/${p.id}`} data-morph data-color={p.bg} data-magnetic>Case study</a>
                  {p.links.map((l) => <a key={l.href} className="link" href={l.href} target="_blank" rel="noreferrer">{l.label}</a>)}
                </div>
              </div>
            </article>
          ))}
          <div className="panel more">
            <p>More experiments, clones and coursework live on GitHub.</p>
            <a className="btn" href={links.github} target="_blank" rel="noreferrer" data-magnetic>Browse repositories</a>
          </div>
        </div>
      </div>
    </section>
  );
}
