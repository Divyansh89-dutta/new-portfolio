"use client";
import { useEffect, useState } from "react";
import { links } from "@/data/content";

const ROOMS = [["about", "About"], ["work", "Work"], ["skills", "Skills"], ["journey", "Journey"], ["play", "Play"]];

/** World.tsx draws the cables and the sand monogram inside .core; the links around it are where the cables end. */
export default function Contact() {
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(""), 2600); return () => clearTimeout(id); }, [copied]);
  const copy = () => navigator.clipboard ? navigator.clipboard.writeText(links.email).then(() => setCopied("yes"), () => setCopied("no")) : setCopied("no");
  return (
    <section id="contact" className="contact" tabIndex={-1} aria-labelledby="contact-h">
      <div className="stage-end">
        <h2 id="contact-h"><span data-sand>Good things</span> <span data-sand>start with a</span> <span data-sand className="gold">connection.</span></h2>
        <div className="core">
          <p className="title closing" data-grain="end" aria-hidden>DD</p>
          <nav aria-label="Back to a section">{ROOMS.map(([id, label], i) => <a key={id} href={`#${id}`} style={{ "--a": `${i * 72 - 90}deg` } as React.CSSProperties}>{label}</a>)}</nav>
        </div>
        <div className="reach">
          <p>Have a product to build, or a team to join? Write to me.</p>
          <div className="actions">
            <a className="btn" href={`mailto:${links.email}`} data-magnetic>Email me</a>
            <button className="btn ghost" onClick={copy} data-magnetic>{copied === "yes" ? "Copied" : "Copy email address"}</button>
            <a className="btn ghost" href={links.linkedin} target="_blank" rel="noreferrer" data-magnetic>LinkedIn</a>
            <a className="btn ghost" href={links.github} target="_blank" rel="noreferrer" data-magnetic>GitHub</a>
            <a className="btn ghost" href={links.resume} download data-magnetic>Download résumé</a>
          </div>
          <p className="mail" role="status">{copied === "no" ? `Copying is blocked here. The address is ${links.email}` : links.email}</p>
        </div>
        <footer><span>© {new Date().getFullYear()} Divyansh Duttaroy, Bhopal, India</span><a className="link" href="#hero">Back to top</a></footer>
      </div>
    </section>
  );
}
