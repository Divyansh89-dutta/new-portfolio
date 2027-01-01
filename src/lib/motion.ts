"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** Scroll choreography scoped to one section; never runs under reduced motion, reverts on unmount. */
export function useScene<T extends HTMLElement>(build: (root: T, wide: boolean) => void | (() => void)) {
  const root = useRef<T>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);
    mm.add({ move: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 901px)" }, (c) => {
      if (c.conditions!.move) return build(root.current!, !!c.conditions!.wide);
    });
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a scene is built once per mount
  }, []);
  return root;
}

/** Timeline scrubbed across a tall section whose content is position:sticky (no pin spacers, so scroll restoration works). */
export const scrubbed = (trigger: Element, start = "top top", end = "bottom bottom") =>
  gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger, start, end, scrub: 0.6 } });
