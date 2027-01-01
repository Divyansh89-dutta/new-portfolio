"use client";
import { useEffect, type CSSProperties } from "react";
import gsap from "gsap";
import { projects, type Project } from "@/data/content";
import { unlock } from "@/lib/store";
import { scrubbed, useScene } from "@/lib/motion";
import Preview, { Browser } from "./Preview";

export default function Case({ p }: { p: Project }) {
  const at = projects.findIndex((x) => x.id === p.id), n = projects.length;
  const prev = projects[(at + n - 1) % n], next = projects[(at + 1) % n];
  useEffect(() => unlock("mission"), []);
  const root = useScene<HTMLElement>((el) => {
    const q = gsap.utils.selector(el);
    scrubbed(q(".case-hero")[0], "top top", "bottom top").to(q(".case-hero .preview"), { scale: 1.12, yPercent: 14 }, 0).to(q(".case-hero h1"), { yPercent: -60 }, 0);
    gsap.from(q(".case-hero h1 span"), { yPercent: 105, duration: 1, ease: "power4.out", delay: 0.35 });
    gsap.fromTo(q(".flow li"), { xPercent: -30, clipPath: "inset(0 100% 0 0)" }, { xPercent: 0, clipPath: "inset(0 0% 0 0)", stagger: 0.25, ease: "none", scrollTrigger: { trigger: q(".flow"), start: "top 85%", end: "top 30%", scrub: 0.5 } });
gsap.fromTo(q(".showcase .browser"), { rotateX: 38, scale: 0.82, transformOrigin: "50% 0%" }, { rotateX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: q(".showcase"), start: "top bottom", end: "top 18%", scrub: 0.5 } });
    gsap.from(q(".techs li"), { clipPath: "inset(0 100% 0 0)", xPercent: -12, stagger: 0.07, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: q(".techs"), start: "top 82%" } });
    q(".split > div").forEach((d) => gsap.from(d, { clipPath: "inset(0 0 100% 0)", y: 40, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: d, start: "top 88%" } }));
  });
  const visit = p.links.map((l) => <a key={l.href} className="btn" href={l.href} target="_blank" rel="noreferrer" data-magnetic>{l.label}</a>);
  return (
    <article className="case" ref={root} style={{ "--bg": p.bg, "--ink": p.ink, "--c": p.color, "--n": p.short.length } as CSSProperties}>
      <header className="case-hero">
        <Preview p={p} eager />
        <h1><span>{p.short}</span></h1>
      </header>
      <div className="case-body" id="case" tabIndex={-1}>
        <section className="case-lead">
          <p>{p.overview}</p>
          <div><p>{p.kind}</p><div className="actions">{visit}</div></div>
        </section>
        <section className="showcase"><Browser p={p} /></section>
        <section className="split"><div><h2>The problem</h2><p>{p.problem}</p></div><div><h2>The solution</h2><p>{p.solution}</p></div></section>
        <section><h2>System architecture</h2><ol className="flow">{p.flow.map(([layer, tech]) => <li key={layer}><small>{layer}</small>{tech}</li>)}</ol></section>
        <section className="split">
          <div><h2>Engineering decisions</h2><ul>{p.decisions.map((d) => <li key={d}>{d}</li>)}</ul></div>
          <div><h2>Key features</h2><ul>{p.features.map((d) => <li key={d}>{d}</li>)}</ul></div>
        </section>
        <section className="split hard"><div><h2>The hard part</h2><p>{p.challenge}</p></div><div><h2>Performance</h2><p>{p.performance}</p></div></section>
        <section><h2>Technologies</h2><ul className="techs">{p.stack.map((t) => <li key={t} data-sand>{t}</li>)}</ul></section>
        <section><h2>Results, as stated on my résumé</h2><dl className="results">{p.metrics.map(([v, l]) => <div key={l}><dt>{v}</dt><dd>{l}</dd></div>)}</dl></section>
        <section className="case-end"><h2>{p.links.length > 1 ? "See it for yourself" : "See the code"}</h2><div className="actions">{visit}</div></section>
      </div>
      <nav className="pager" aria-label="Projects">
        <a href={`/work/${prev.id}`} data-color={prev.bg} style={{ "--bg": prev.bg, "--ink": prev.ink } as CSSProperties}><small>Previous</small>{prev.short}</a>
        <a href="/" className="close" data-cursor="Close"><small>Back to</small>All work</a>
        <a href={`/work/${next.id}`} data-color={next.bg} style={{ "--bg": next.bg, "--ink": next.ink } as CSSProperties}><small>Next</small>{next.short}</a>
      </nav>
    </article>
  );
}
