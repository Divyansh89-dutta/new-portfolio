"use client";
// Lives in the root layout: smooth scroll, opening sequence, cursor, navigation and route transitions survive page changes.
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Sand from "./Sand";
import { store, reducedMotion, setSound, soundOn, blip, unlock, ACHIEVEMENTS } from "@/lib/store";

const World = dynamic(() => import("./World"), { ssr: false });

/** If WebGL fails the static portrait in the page simply stays visible. */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { document.documentElement.classList.remove("gl", "intro"); return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

let lenis: Lenis | null = null;
export const goTo = (target: string | number, instant = false) => {
  if (target === Math.round(scrollY)) return; // a no-op jump would make Lenis swallow the next real scroll event
  if (lenis) lenis.scrollTo(target, instant ? { immediate: true, force: true } : { duration: 1.4 });
  else if (typeof target === "number") scrollTo(0, target);
  else document.querySelector(target)?.scrollIntoView();
};

const NAV = [["about", "About"], ["work", "Work"], ["skills", "Skills"], ["journey", "Journey"], ["play", "Play"], ["contact", "Contact"]];
const COVER = ["M0 100 Q50 100 100 100 L100 100 L0 100Z", "M0 60 Q50 0 100 60 L100 100 L0 100Z", "M0 0 Q50 0 100 0 L100 100 L0 100Z"];
const LEAVE = ["M0 0 L100 0 L100 100 Q50 100 0 100Z", "M0 0 L100 0 L100 45 Q50 100 0 45Z", "M0 0 L100 0 L100 0 Q50 0 0 0Z"];

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), router = useRouter();
  const [gl, setGl] = useState(false);
  const [sound, setSoundState] = useState(false);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState("");
  const dot = useRef<HTMLDivElement>(null), liquid = useRef<SVGPathElement>(null);
  const homeY = useRef(0), leaving = useRef<null | (() => void)>(null), popped = useRef(false), first = useRef(true);

  // ---------- route transitions ----------
  const go = useCallback((href: string, from?: HTMLElement | null, color = "#FFCC29") => {
    if (leaving.current) return;
    if (location.pathname === "/") homeY.current = scrollY;
    if (reducedMotion()) { leaving.current = () => {}; return router.push(href); }
    if (from) { // the clicked preview itself grows into the case study's cover
      const r = from.getBoundingClientRect(), ghost = from.cloneNode(true) as HTMLElement;
      ghost.classList.add("morph");
      ghost.style.setProperty("--bg", color);
      document.body.append(ghost);
      leaving.current = () => gsap.to(ghost, { opacity: 0, duration: 0.45, delay: 0.1, onComplete: () => ghost.remove() });
      gsap.fromTo(ghost, { left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: 14 },
        { left: 0, top: 0, width: innerWidth, height: innerHeight, borderRadius: 0, duration: 0.85, ease: "expo.inOut", onComplete: () => router.push(href) });
      return;
    }
    const el = liquid.current!;
    el.style.fill = color;
    leaving.current = () => gsap.timeline().set(el, { attr: { d: LEAVE[0] } }).to(el, { attr: { d: LEAVE[1] }, duration: 0.35, ease: "power2.in" }).to(el, { attr: { d: LEAVE[2] }, duration: 0.35, ease: "power2.out" });
    gsap.timeline({ onComplete: () => router.push(href) }).set(el, { attr: { d: COVER[0] } })
      .to(el, { attr: { d: COVER[1] }, duration: 0.32, ease: "power2.in" }).to(el, { attr: { d: COVER[2] }, duration: 0.32, ease: "power2.out" });
  }, [router]);

  useEffect(() => {
    const pop = () => { popped.current = true; };
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, []);

  // after the new page has mounted: place the scroll, then lift the cover
  useEffect(() => {
    setMenu(false);
    const was = first.current;
    first.current = false;
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      lenis?.resize();
      if (/^#[a-z]+$/.test(location.hash) && !(popped.current && homeY.current)) goTo(location.hash, true);
      else if (!was) goTo(path === "/" ? homeY.current : 0, true);
      popped.current = false;
      leaving.current?.();
      leaving.current = null;
    });
    return () => cancelAnimationFrame(id);
  }, [path]);

  // ---------- opening sequence ----------
  const introTl = useRef<gsap.core.Timeline | null>(null);
  const finish = useCallback(() => {
    introTl.current?.kill();
    store.intro = 3;
    document.documentElement.classList.remove("intro", "named");
    try { sessionStorage.setItem("dd-intro", "1"); } catch {}
  }, []);
  const ready = useCallback(() => {
    const html = document.documentElement;
    html.classList.add("gl");
    if (!html.classList.contains("intro")) { store.intro = 3; return; }
    introTl.current = gsap.timeline({ onComplete: finish })
      .fromTo(store, { intro: 0 }, { intro: 1, duration: 1, ease: "power2.inOut" })
      .add(() => html.classList.add("named"), "-=0.1") // the DOM letters take over exactly where the grains landed
      .to(store, { intro: 2, duration: 1, ease: "power2.inOut" }, "+=0.15")
      .to(store, { intro: 3, duration: 1.25, ease: "power2.inOut" }, "+=0.2");
  }, [finish]);

  useEffect(() => {
    const html = document.documentElement;
    if (html.classList.contains("intro")) store.intro = 0;
    const c = document.createElement("canvas");
    setGl(!!c.getContext("webgl2"));
    // never hold the page hostage: a slow or missing GPU goes straight to the finished hero
    const bail = setTimeout(() => { if (!html.classList.contains("gl")) finish(); }, 3000);
    const skip = () => { if (html.classList.contains("intro")) finish(); };
    addEventListener("wheel", skip, { passive: true }); addEventListener("keydown", skip); addEventListener("pointerdown", skip);
    return () => { clearTimeout(bail); removeEventListener("wheel", skip); removeEventListener("keydown", skip); removeEventListener("pointerdown", skip); };
  }, [finish]);

  // ---------- page-wide input ----------
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    history.scrollRestoration = "manual";
    const still = reducedMotion(), root = document.documentElement;
    let tick: ((t: number) => void) | undefined;
    if (!still) {
      lenis = new Lenis({ lerp: 0.11 });
      lenis.on("scroll", ScrollTrigger.update);
      tick = (t) => lenis?.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    document.fonts.ready.then(() => ScrollTrigger.refresh());

    // the nav steps aside while reading down and returns on the way up
    let lastY = scrollY;
    const away = () => {
      if (Math.abs(scrollY - lastY) < 6) return;
      root.classList.toggle("down", scrollY > lastY && scrollY > innerHeight * 0.5);
      lastY = scrollY;
    };
    addEventListener("scroll", away, { passive: true });

    let magnet: HTMLElement | null = null, lx = 0, ly = 0;
    const move = (e: PointerEvent) => {
      store.px = (e.clientX / innerWidth) * 2 - 1;
      store.py = -((e.clientY / innerHeight) * 2 - 1);
      store.speed = Math.min(1.4, store.speed + Math.hypot(e.clientX - lx, e.clientY - ly) / 260);
      lx = e.clientX; ly = e.clientY;
      root.style.setProperty("--px", store.px.toFixed(3));
      root.style.setProperty("--py", store.py.toFixed(3));
      if (e.pointerType !== "mouse") return;
      const t = e.target as HTMLElement, d = dot.current;
      if (d) {
        d.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
        const label = t.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "";
        if (d.dataset.label !== label) d.dataset.label = label;
        d.classList.toggle("hot", !label && !!t.closest("a,button"));
        d.classList.toggle("text", !!t.closest("[data-sand]"));
      }
      const m = still ? null : t.closest<HTMLElement>("[data-magnetic]");
      if (magnet && magnet !== m) magnet.style.translate = "";
      magnet = m;
      if (m) {
        const r = m.getBoundingClientRect(), x = e.clientX - r.x, y = e.clientY - r.y;
        m.style.translate = `${(x - r.width / 2) * 0.22}px ${(y - r.height / 2) * 0.35}px`;
        m.style.setProperty("--bx", `${x}px`); m.style.setProperty("--by", `${y}px`);
      }
    };
    const click = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("a,button")) blip(520);
      else if (t.closest("#hero")) { store.shockAt = performance.now() / 1000; blip(120, 0.4); unlock("shock"); }
      const a = t.closest("a");
      if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      setMenu(false);
      if (a.pathname === location.pathname && a.hash) {
        goTo(a.hash);
        history.replaceState(history.state, "", a.hash);
        document.querySelector<HTMLElement>(a.hash)?.focus({ preventScroll: true });
      } else if (a.pathname !== location.pathname) go(a.pathname + a.hash, a.dataset.morph !== undefined ? a.closest("[data-project]")?.querySelector<HTMLElement>("[data-cover]") : null, a.dataset.color);
    };
    addEventListener("pointermove", move, { passive: true });
    // capture: runs before next/link's own handler, so every internal link gets the transition
    addEventListener("click", click, true);

    let toastId: ReturnType<typeof setTimeout>;
    const ach = (e: Event) => { setToast(ACHIEVEMENTS[(e as CustomEvent).detail]); clearTimeout(toastId); toastId = setTimeout(() => setToast(""), 3500); };
    const heard = () => setSoundState(soundOn);
    addEventListener("ag-ach", ach); addEventListener("ag-sound", heard);
    return () => {
      removeEventListener("scroll", away); removeEventListener("pointermove", move); removeEventListener("click", click, true); removeEventListener("ag-ach", ach); removeEventListener("ag-sound", heard);
      clearTimeout(toastId);
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy(); lenis = null;
    };
  }, [go]);

  const href = (id: string) => (path === "/" ? `#${id}` : `/#${id}`);
  return (
    <>
      <a className="skip" href={path === "/" ? "#about" : "#case"}>Skip to content</a>
      <div className="world" aria-hidden>{gl && <Guard><World path={path} onReady={ready} /></Guard>}</div>

      <header className="nav">
        <a href={path === "/" ? "#hero" : "/"} className="logo" data-magnetic aria-label="Divyansh Duttaroy, home">DD</a>
        <nav aria-label="Primary">{NAV.map(([id, label]) => <a key={id} href={href(id)}>{label}</a>)}</nav>
        <div>
          <button aria-pressed={sound} onClick={() => setSound(!sound)}>Sound {sound ? "on" : "off"}</button>
          <button className="menu-btn" aria-expanded={menu} aria-controls="menu" onClick={() => { setMenu(!menu); dispatchEvent(new Event("ag-pause")); }}>{menu ? "Close" : "Menu"}</button>
        </div>
      </header>
      <nav id="menu" className={`menu ${menu ? "open" : ""}`} aria-label="Mobile" inert={!menu}>{NAV.map(([id, label]) => <a key={id} href={href(id)}>{label}</a>)}</nav>
      <button className="skip-intro" onClick={finish}>Skip intro</button>

      <main>{children}</main>

      <Sand back />
      <Sand />
      <svg className="liquid" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path ref={liquid} d={COVER[0]} /></svg>
      <div ref={dot} className="cursor" aria-hidden />
      <div className="toast" role="status">{toast && <span>Unlocked: {toast}</span>}</div>
    </>
  );
}
