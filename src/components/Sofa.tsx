"use client";
import gsap from "gsap";
import { useScene, scrubbed } from "@/lib/motion";

/** "Level up life" is printed on the T-shirt in the photo; the whole section is built around it. */
export default function Sofa() {
  const root = useScene<HTMLElement>((el, wide) => {
    const q = gsap.utils.selector(el);
    scrubbed(el, "top bottom", "top top").fromTo(el, { "--dome": "50% 22vh" }, { "--dome": "0% 0vh" });
    scrubbed(el)
      .fromTo(q(".w1"), { xPercent: -30 }, { xPercent: 4, duration: 1 }, 0)
      .fromTo(q(".w2"), { xPercent: 45 }, { xPercent: -4, duration: 1 }, 0)
      .fromTo(q(".w3"), { yPercent: 130, rotate: 9 }, { yPercent: 0, rotate: -4, duration: 0.45, ease: "power3.out" }, 0.3)
      .fromTo(q(".zoom"), { scale: wide ? 0.62 : 0.7, rotate: -13, yPercent: 16 }, { scale: 1.08, rotate: 3, yPercent: 0, duration: 1 }, 0)
      .fromTo(q(".fact"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", stagger: 0.12, duration: 0.18 }, 0.42);
  });
  return (
    <section className="sofa" ref={root} aria-labelledby="sofa-h">
      <div className="stage-sofa">
        <h2 id="sofa-h" className="sr-only">Level up life</h2>
        <p className="word w1" aria-hidden>Level</p>
        <p className="word w2" aria-hidden>up</p>
        <div className="zoom"><div className="tilt"><img className="floaty" src="/me/sofa.webp" srcSet="/me/sofa-s.webp 1000w, /me/sofa.webp 2100w" sizes="(max-width: 759px) 56svh, 78svh" alt="Divyansh lounging mid-air with arms out, one sneaker towards the camera" loading="lazy" width={2100} height={2800} /></div></div>
        <p className="word w3 script" aria-hidden>life</p>
        <ul className="facts">
          <li className="fact"><strong>Level 1</strong> No code, just curiosity: a kid in Bhopal.</li>
          <li className="fact"><strong>Level 2</strong> Second year of college. C. The first compile.</li>
          <li className="fact"><strong>Level 3</strong> From C to the web, front to back.</li>
          <li className="fact"><strong>Level 4</strong> Then I turned around and taught.</li>
        </ul>
      </div>
    </section>
  );
}
