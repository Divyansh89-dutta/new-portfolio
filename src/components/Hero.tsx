"use client";
import type { ReactNode } from "react";
import gsap from "gsap";
import { scrubbed, useScene } from "@/lib/motion";

/** As the portrait turns to sand, the type around it is carried off too. Markup stays on the server. */
export default function Hero({ children }: { children: ReactNode }) {
  const root = useScene<HTMLElement>((el) => {
    const q = gsap.utils.selector(el);
    scrubbed(el, "top top", "bottom 40%")
      .to(q(".lede"), { x: "-45vw", rotate: -6, duration: 0.5, ease: "power2.in" }, 0.05)
      .to(q(".intro-side"), { x: "45vw", duration: 0.5, ease: "power2.in" }, 0.05)
      .to(q(".title:not(.last)"), { yPercent: -125, duration: 0.6, ease: "power2.in" }, 0.4)
      .fromTo(q(".title.last"), { x: 0, xPercent: -50 }, { x: 0, xPercent: -50, scale: 2.6, transformOrigin: "50% 100%", duration: 0.8, ease: "power2.in" }, 0.2);
  });
  return <section id="hero" className="hero" ref={root} aria-labelledby="name">{children}</section>;
}
