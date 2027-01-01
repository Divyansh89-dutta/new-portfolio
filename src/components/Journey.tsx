"use client";
// A drive. Without motion or WebGL it is a plain ordered list; `drive` turns the same markup into a pinned scene.
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { journey } from "@/data/content";
import { reducedMotion } from "@/lib/store";
import { goTo } from "./Shell";

const n = journey.length;
/** Which picture stands by the road at each stop; 0 is the opening frame. */
const scene = (i: number) => (i === 3 ? "sofa" : i === 5 ? "builds" : "rider");

export default function Journey() {
  const root = useRef<HTMLElement>(null), view = useRef<HTMLDivElement>(null);
  const [drive, setDrive] = useState(false);
  const [at, setAt] = useState(0);

  useEffect(() => { setDrive(!reducedMotion()); }, []);
  useEffect(() => {
    if (!drive) return;
    gsap.registerPlugin(ScrollTrigger);
    const el = root.current!;
    let road: { go(s: number): void; destroy(): void } | null = null, dead = false;
    const st = ScrollTrigger.create({
      trigger: el, start: "top top", end: "bottom bottom",
      onUpdate: (s) => {
        const k = s.progress * n;
        road?.go(k);
        setAt(Math.round(k));
        el.style.setProperty("--k", s.progress.toFixed(4));
        el.style.setProperty("--open", gsap.utils.clamp(0, 1, k / 0.55).toFixed(3));
      },
    });
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import("@/lib/road").then(({ mountRoad }) => {
        if (dead) return;
        try { road = mountRoad(view.current!, n); road.go(st.progress * n); } catch { /* the sky gradient and photo still carry the scene */ }
      });
    }, { rootMargin: "600px" });
    io.observe(el);
    ScrollTrigger.refresh(); // the section just changed height
    return () => { dead = true; io.disconnect(); st.kill(); road?.destroy(); };
  }, [drive]);

  const jump = (i: number) => { const el = root.current!; goTo(el.offsetTop + (i / n) * (el.offsetHeight - innerHeight)); };
  const show = scene(at);
  return (
    <section id="journey" className={`journey ${drive ? "drive" : ""}`} ref={root} tabIndex={-1} aria-labelledby="journey-h" style={{ "--stops": n } as React.CSSProperties}>
      <div className="stage-road">
        <div className="road-view" ref={view} aria-hidden />
        <h2 id="journey-h"><span data-sand>The road</span> <span className="script" data-sand>so far</span></h2>
        <div className="by-road">
          <figure className={`rider-photo ${show === "rider" ? "in" : ""}`}><img src="/me/rider.webp" srcSet="/me/rider-s.webp 950w, /me/rider.webp 1900w" sizes="(max-width: 860px) 100vw, 60vw" alt="Divyansh leaning on a yellow scooter, in a sage green shirt, bucket hat and sunglasses" width={1900} height={1843} loading="lazy" /><i aria-hidden /></figure>
          {drive && <img className={`sofa-photo ${show === "sofa" ? "in" : ""}`} src="/me/sofa-s.webp" srcSet="/me/sofa-s.webp 1000w, /me/sofa.webp 2100w" sizes="(max-width: 860px) 60vw, 40vw" alt="" width={2100} height={2800} loading="lazy" />}
          {drive && <div className={`build-photos ${show === "builds" ? "in" : ""}`} aria-hidden>{["/dentwise-pricing.webp", "/yoom-signin.webp", "/dentwise.webp"].map((s) => <img key={s} src={s} alt="" width={2000} height={1250} loading="lazy" />)}</div>}
        </div>
        <ol className="stops">
          {journey.map((j, i) => (
            <li key={j.org} className={at === i + 1 ? "on" : at > i + 1 ? "past" : ""}>
              <p className="when">{j.when}</p>
              <h3>{j.org}</h3>
              <p className="role">{j.role}</p>
              <ul>{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <p className="tech">{j.tech.map((t) => <span key={t}>{t}</span>)}</p>
              {j.links && <p className="tech">{j.links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}</p>}
            </li>
          ))}
        </ol>
        {drive && <nav className="mileposts" aria-label="Journey stops">{journey.map((j, i) => <button key={j.org} aria-current={at === i + 1 ? "step" : undefined} aria-label={`${j.org}, ${j.when}`} onClick={() => jump(i + 1)}>{j.tag}</button>)}</nav>}
      </div>
    </section>
  );
}
