"use client";
import { useState, type CSSProperties, type PointerEventHandler } from "react";
import type { Project } from "@/data/content";

/** Drawn views for the chat project, which has no public screenshot. Always labelled as a concept where it is shown. */
const CONCEPT = ["Channel", "Poll", "Call"];
function Concept({ view }: { view: number }) {
  return (
    <div className="mock" role="img" aria-label={`Concept illustration of the team chat: ${["a channel with a threaded conversation", "a poll inside a channel", "a group video call"][view]}`}>
      <ul className="rail">{["general", "engineering", "launches", "design"].map((c, i) => <li key={c} className={i === (view === 1 ? 2 : 1) ? "on" : ""}># {c}</li>)}</ul>
      {view === 0 && <ul className="msgs">{[["A", "Build is green. Shipping the thread view."], ["M", "Reconnect logic reviewed, one note on retries."], ["me", "Fixed. Messages now replay in order."], ["A", "Merging."]].map(([who, text], i) => <li key={text} className={who === "me" ? "mine" : ""} style={{ "--i": i } as CSSProperties}>{who !== "me" && <b>{who}</b>}<span>{text}{i === 2 && <em>👍 3</em>}</span></li>)}</ul>}
      {view === 1 && <div className="poll"><p>When do we release?</p>{[["Thursday morning", 62], ["Friday", 12], ["Next sprint", 26]].map(([t, v]) => <div key={t} style={{ "--v": `${v}%` } as CSSProperties}><span>{t}</span><i /></div>)}<small>Anonymous poll</small></div>}
      {view === 2 && <div className="call">{["A", "M", "S", "D"].map((p) => <i key={p}>{p}</i>)}</div>}
    </div>
  );
}

/** A project's visual: real captures where they exist, otherwise the concept drawing. */
export default function Preview({ p, view = 0, eager }: { p: Project; view?: number; eager?: boolean }) {
  return (
    <div className={`preview ${p.shots.length ? "" : "concept"}`} data-cover style={{ "--c": p.color } as CSSProperties}>
      {p.shots.length ? p.shots.map((s, i) => <img key={s.src} src={s.src} alt={i === view ? s.alt : ""} aria-hidden={i !== view} className={i === view ? "on" : ""} width={2000} height={1250} loading={eager && !i ? "eager" : "lazy"} />) : <Concept view={view} />}
    </div>
  );
}

/** The same visual inside a desktop browser frame, with tabs that switch between views. */
export function Browser({ p, href, over, ...on }: { p: Project; href?: string; over?: boolean; onPointerMove?: PointerEventHandler<HTMLElement>; onPointerLeave?: PointerEventHandler<HTMLElement>; onPointerEnter?: PointerEventHandler<HTMLElement> }) {
  const [view, setView] = useState(0), tabs = p.shots.length ? p.shots.map((s) => s.label) : CONCEPT, live = p.links.find((l) => l.label === "Live demo");
  return (
    <div className="browser" data-over={over || undefined} {...on}>
      <div className="bar">
        {tabs.length > 1 ? <div role="group" aria-label={`${p.name} views`}>{tabs.map((t, i) => <button key={t} aria-pressed={i === view} onClick={() => setView(i)}>{t}</button>)}</div> : <span>{tabs[0]}</span>}
        {p.site && live ? <a href={live.href} target="_blank" rel="noreferrer">{p.site}</a> : <span>Concept visual, not a screenshot</span>}
      </div>
      {href ? <a href={href} data-morph data-color={p.bg} data-cursor="Open" aria-label={`Open the ${p.name} case study`}><Preview p={p} view={view} /></a> : <Preview p={p} view={view} />}
    </div>
  );
}
