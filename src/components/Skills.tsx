"use client";
// System map: three draws the nodes and cables (lib/network.ts), this file owns selection, labels and the panel.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { cables, layers, projects, skillGroups, system } from "@/data/content";
import type { View } from "@/lib/network";
import { unlock } from "@/lib/store";

const byId = new Map(system.map((n) => [n.id, n]));
/** One request, hop by hop. Every pair is a real cable on the map. */
const TRACE: [string, string][] = [
  ["react", "Someone presses save. The component sends the change."],
  ["rest", "It becomes a JSON request to a REST endpoint."],
  ["auth", "The token is verified and the role is checked before anything runs."],
  ["express", "Middleware validates the body and picks the handler."],
  ["node", "Application code does the work, next to sockets and AI calls."],
  ["mongo", "An indexed write stores it, and the answer travels back."],
];

export default function Skills() {
  const [sel, setSel] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [layer, setLayer] = useState<string | null>(null);
  const [hop, setHop] = useState(-1);
  const [list, setList] = useState(false);
  const host = useRef<HTMLDivElement>(null), net = useRef<{ show(v: View): void; destroy(): void } | null>(null), seen = useRef(new Set<string>());
  const focus = hover ?? sel, tracing = hop >= 0 && !focus;
  const current = focus ? byId.get(focus)! : null;

  const view = useMemo<View>(() => {
    const pick = (test: (a: string, b: string) => boolean) => new Set(cables.flatMap(([a, b], i) => (test(a, b) ? [i] : [])));
    if (focus) {
      const wires = pick((a, b) => a === focus || b === focus);
      return { nodes: new Set([focus, ...[...wires].flatMap((i) => cables[i])]), cables: wires, zoom: focus === sel ? sel : null };
    }
    if (hop >= 0) {
      const path = TRACE.slice(0, hop + 1).map(([id]) => id);
      return { nodes: new Set(path), cables: pick((a, b) => path.includes(a) && path.indexOf(b) === path.indexOf(a) + 1), zoom: path[hop] };
    }
    if (layer) {
      const own = (id: string) => byId.get(id)!.layer === layer;
      return { nodes: new Set(system.filter((n) => own(n.id)).map((n) => n.id)), cables: pick((a, b) => own(a) || own(b)), zoom: null };
    }
    return null;
  }, [focus, sel, hop, layer]);
  const latest = useRef(view);
  latest.current = view;

  // the scene is fetched and built only when the section is close
  useEffect(() => {
    const el = host.current;
    if (!el || list) return;
    let dead = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import("@/lib/network").then(({ mountNetwork }) => {
        if (dead) return;
        try { net.current = mountNetwork(el, [...el.querySelectorAll<HTMLElement>(".node")]); net.current.show(latest.current); }
        catch { setList(true); } // no WebGL: the same content as a list
      });
    }, { rootMargin: "500px" });
    io.observe(el);
    return () => { dead = true; io.disconnect(); net.current?.destroy(); net.current = null; };
  }, [list]);
  useEffect(() => net.current?.show(view), [view]);

  useEffect(() => {
    if (!tracing || hop >= TRACE.length - 1) return;
    const id = setTimeout(() => setHop(hop + 1), 2600);
    return () => clearTimeout(id);
  }, [hop, tracing]);

  const choose = (id: string | null) => {
    setHop(-1); setLayer(null); setHover(null);
    setSel(sel === id ? null : id);
    if (id) { seen.current.add(id); if (seen.current.size >= 5) unlock("stars"); }
  };
  const linked = current ? [...new Set(cables.filter((c) => c.includes(current.id)).map(([a, b]) => (a === current.id ? b : a)))].map((id) => byId.get(id)!) : [];

  return (
    <section id="skills" className="skills" tabIndex={-1} aria-labelledby="skills-h">
      <header>
        <h2 id="skills-h"><span data-sand>Everything</span> <span data-sand className="script">connects</span></h2>
        <div>
          <p>How a product I build fits together: interfaces on one side, data on the other, and the services, security and infrastructure between them.</p>
          <div className="actions">
            {!list && <button className="btn" data-magnetic onClick={() => { setSel(null); setHover(null); setLayer(null); setHop(hop >= 0 ? -1 : 0); }}>{hop >= 0 ? "Stop trace" : "Trace a request"}</button>}
            <button className="link" aria-pressed={list} onClick={() => { setList(!list); choose(null); }}>{list ? "Show the system" : "Full skill list"}</button>
          </div>
        </div>
      </header>
      {list ? (
        <div className="skill-list">
          {skillGroups.map((g) => (
            <div key={g.name}><h3 style={{ color: g.color }}>{g.name}</h3><ul>{g.skills.map(([, n, info]) => <li key={n}><strong>{n}</strong> {info}</li>)}</ul></div>
          ))}
        </div>
      ) : (
        <div className="system">
          <div className="net" ref={host}>
            {system.map((n) => (
              <button key={n.id} className="node" style={{ "--c": n.color } as CSSProperties} aria-pressed={sel === n.id}
                onClick={() => choose(n.id)} onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHover(n.id)} onBlur={() => setHover(null)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHover(n.id)} onPointerLeave={() => setHover(null)}>
                <i aria-hidden /><span>{n.name}</span>
              </button>
            ))}
          </div>
          <aside className="node-info" aria-live="polite">
            {current ? (
              <div key={current.id} style={{ "--c": current.color } as CSSProperties}>
                <p className="layer">{current.layer}</p>
                <h3>{current.name}</h3>
                <p>{current.expertise}</p>
                <h4>Used for</h4>
                <ul>{current.uses.map((u) => <li key={u}>{u}</li>)}</ul>
                <h4>Connects to</h4>
                <p className="chips">{linked.map((n) => <button key={n.id} style={{ "--c": n.color } as CSSProperties} onClick={() => choose(n.id)}>{n.name}</button>)}</p>
                {current.projects.length > 0 && <><h4>See it in</h4><p className="chips">{current.projects.map((id) => { const p = projects.find((x) => x.id === id)!; return <a key={id} href={`/work/${id}`}>{p.short}</a>; })}</p></>}
              </div>
            ) : tracing ? (
              <div style={{ "--c": byId.get(TRACE[hop][0])!.color } as CSSProperties}>
                <p className="layer">Step {hop + 1} of {TRACE.length}</p>
                <h3>{byId.get(TRACE[hop][0])!.name}</h3>
                <ol className="hops">{TRACE.slice(0, hop + 1).map(([id, text], i) => <li key={id} className={i === hop ? "now" : ""}>{text}</li>)}</ol>
              </div>
            ) : (
              <div>
                <p>Choose a technology to see where I have used it. Drag to turn the system.</p>
                <h4>Layers</h4>
                <div className="legend" role="group" aria-label="Highlight a layer">
                  {layers.map(([name, color]) => <button key={name} aria-pressed={layer === name} style={{ "--c": color } as CSSProperties} onClick={() => setLayer(layer === name ? null : name)}>{name}</button>)}
                </div>
              </div>
            )}
            {(sel || layer) && !hover && <button className="link" onClick={() => choose(null)}>Show everything</button>}
          </aside>
        </div>
      )}
    </section>
  );
}
