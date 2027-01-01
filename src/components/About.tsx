"use client";
import { useScene, scrubbed } from "@/lib/motion";
import gsap from "gsap";
import { practice, stats } from "@/data/content";

/** The scooter photo, split into environment / headline / rider. A lens of colour follows the cursor, then scroll opens it fully. */
export function Ride() {
  const root = useScene<HTMLElement>((el) => {
    const q = gsap.utils.selector(el), stage = q(".stage-ride")[0] as HTMLElement;
    scrubbed(el, "top bottom", "top top").fromTo(stage, { clipPath: "inset(18% 30% 0% 30% round 24px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)" });
    scrubbed(el)
      .fromTo(q(".env"), { scale: 1.05 }, { scale: 1, duration: 1 }, 0)
      .fromTo(q(".rider"), { scale: 1.06, yPercent: 0.5 }, { scale: 1.08, yPercent: 1.5, duration: 1 }, 0)
      .fromTo(stage, { "--lens": "13vmax" }, { "--lens": "130vmax", duration: 0.5, ease: "power2.in" }, 0.25)
      .fromTo(q(".l1"), { xPercent: 8 }, { xPercent: -3, duration: 1 }, 0)
      .fromTo(q(".l2"), { xPercent: -22 }, { xPercent: 0, duration: 1 }, 0)
      .fromTo(q(".caption"), { yPercent: 160 }, { yPercent: 0, duration: 0.2, ease: "power3.out" }, 0.66);
    const move = (e: PointerEvent) => { const r = stage.getBoundingClientRect(); gsap.to(stage, { "--mx": `${e.clientX - r.left}px`, "--my": `${e.clientY - r.top}px`, duration: 0.5, overwrite: "auto" }); };
    el.addEventListener("pointermove", move);
    return () => el.removeEventListener("pointermove", move);
  });
  return (
    <section id="about" className="ride" ref={root} tabIndex={-1} aria-labelledby="about-h">
      <div className="stage-ride">
        <img className="env grey" src="/me/ride-bg.webp" srcSet="/me/ride-bg-s.webp 1280w, /me/ride-bg.webp 2880w" sizes="max(100vw, 100svh)" alt="" loading="lazy" width={2880} height={2880} />
        <div className="lens"><img className="env" src="/me/ride-bg.webp" srcSet="/me/ride-bg-s.webp 1280w, /me/ride-bg.webp 2880w" sizes="max(100vw, 100svh)" alt="" loading="lazy" width={2880} height={2880} /></div>
        <h2 id="about-h"><span className="l1">The person</span><span className="sr-only"> behind the code</span></h2>
        <img className="rider" src="/me/ride-fg.webp" srcSet="/me/ride-fg-s.webp 1280w, /me/ride-fg.webp 2880w" sizes="max(100vw, 100svh)" alt="Divyansh leaning on a yellow scooter on a palm-lined road, in a sage green shirt, bucket hat and sunglasses" loading="lazy" width={2880} height={2880} />
        <p className="l2" aria-hidden data-sand>behind the code</p>
        <div className="caption-box"><p className="caption">Full stack by profession. Based in Bhopal, working with teams remotely and in Pune.</p></div>
      </div>
    </section>
  );
}

export function About() {
  const root = useScene<HTMLElement>((el) => {
    const q = gsap.utils.selector(el);
    const p = q(".statement")[0], text = p.textContent!;
    p.innerHTML = text.split(" ").map((w) => `<span>${w}</span>`).join(" ");
    gsap.fromTo(p.children, { color: "#F5F2EA33" }, { color: "#F5F2EA", stagger: 0.05, ease: "none", scrollTrigger: { trigger: p, start: "top 82%", end: "bottom 45%", scrub: true } });
    gsap.from(q(".practice details"), { clipPath: "inset(0 100% 0 0)", stagger: 0.12, duration: 0.9, ease: "power3.inOut", scrollTrigger: { trigger: q(".practice")[0], start: "top 75%" } });
    q(".figures > div").forEach((row) => {
      const num = row.querySelector<HTMLElement>("dt span")!, end = Number(num.dataset.v), at = { v: 0 };
      num.style.minWidth = `${num.offsetWidth}px`; // the label never moves while the number counts
      gsap.timeline({ scrollTrigger: { trigger: row, start: "top 82%" }, onComplete: () => { num.style.minWidth = ""; } })
        .from(row.querySelector("dt"), { clipPath: "inset(100% 0 0 0)", yPercent: 18, duration: 0.8, ease: "power4.out" }, 0)
        .to(at, { v: end, duration: 1.3, ease: "power3.out", onUpdate: () => { num.textContent = Math.round(at.v).toLocaleString("en-US"); } }, 0)
        .from(row.querySelector("dd"), { clipPath: "inset(0 100% 0 0)", duration: 0.8, ease: "power3.inOut" }, 0.25);
    });
    return () => { p.textContent = text; };
  });
  return (
    <section className="about" ref={root} aria-label="Profile">
      <p className="statement">Full Stack Software Engineer with 1+ year of building responsive, production-grade web applications in React, Redux and Node.js, and mobile apps in React Native, published on Google Play and the App Store.</p>
      <div className="practice">
        <h3>What I work on</h3>
        <div>
          {practice.map(([title, line, detail, path], i) => (
            <details key={title} name="practice" open={i === 0}>
              <summary data-sand>{title}<small>{line}</small></summary>
              <div>
                <p>{detail}</p>
                <ol className="path" aria-label={`${title}: the path`}>{path.map((s) => <li key={s}>{s}</li>)}</ol>
              </div>
            </details>
          ))}
        </div>
      </div>
      <dl className="figures">
        {stats.map(([v, suffix, label, how]) => <div key={label}><dt><span data-v={v}>{v.toLocaleString("en-US")}</span>{suffix}</dt><dd><strong>{label}</strong>{how}</dd></div>)}
      </dl>
    </section>
  );
}
