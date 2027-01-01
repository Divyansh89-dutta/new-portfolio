"use client";
// Gravity Rush: phases, input and HUD. Rules live in lib/game.ts, drawing in lib/arena.ts (loaded when the section is near).
import { useEffect, useRef, useState } from "react";
import { goTo } from "./Shell";
import { newGame, nextStage, POWER, STAGES, step, type Hold, type State } from "@/lib/game";
import { music } from "@/lib/music";
import { ACHIEVEMENTS, blip, setSound, soundOn, unlock, unlocked } from "@/lib/store";

type Phase = "idle" | "playing" | "paused" | "over";
const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1],
};
const BOOST = ["Space", "ShiftLeft", "ShiftRight"], BEST = "ag-rush-best-v2";
/** The arena takes the proportions of its frame: portrait on phones, wide on desktops. */
const arena = (el: HTMLElement) => (el.clientWidth < el.clientHeight ? newGame(Math.random, 4.6, 7) : newGame(Math.random, Math.max(7, Math.min(10.5, (el.clientWidth / el.clientHeight) * 4.7)), 5));
const read = (s: State) => ({ score: s.score, combo: s.combo, stage: s.stage, got: Math.min(s.got, STAGES[s.stage].goal), open: !!s.portal, health: Math.round(s.health), energy: Math.round(s.energy), shield: s.shield, magnet: Math.ceil(s.magnet), slow: Math.ceil(s.slow) });
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

export default function Game() {
  const wrap = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const state = useRef<State>(newGame()), hold = useRef<Hold>(null);
  const held = useRef(new Set<string>()), target = useRef<{ x: number; y: number } | null>(null), thumb = useRef(false);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const live = useRef<Phase>("idle");
  const setPhase = (p: Phase) => { live.current = p; setPhaseState(p); };
  const [hud, setHud] = useState(() => read(newGame()));
  const [banner, setBanner] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [best, setBest] = useState(0), [fresh, setFresh] = useState(false);
  const [near, setNear] = useState(false), [noGl, setNoGl] = useState(false);
  const [found, setFound] = useState<string[]>([]), [sound, setSoundState] = useState(false);

  useEffect(() => {
    try { setBest(Number(localStorage.getItem(BEST)) || 0); } catch {}
    const sync = () => setFound(unlocked()), heard = () => setSoundState(soundOn);
    sync();
    addEventListener("ag-ach", sync); addEventListener("ag-sound", heard);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { state.current = arena(box.current!); setNear(true); io.disconnect(); } }, { rootMargin: "400px" });
    io.observe(box.current!);
    return () => { io.disconnect(); removeEventListener("ag-ach", sync); removeEventListener("ag-sound", heard); };
  }, []);

  useEffect(() => { music(phase === "playing" ? hud.stage : null); return () => music(null); }, [phase, hud.stage]);
  useEffect(() => { if (!note) return; const id = setTimeout(() => setNote(""), 1400); return () => clearTimeout(id); }, [note]);

  useEffect(() => {
    if (!near) return;
    const el = box.current!, keys = held.current;
    let dead = false, view: { canvas: HTMLCanvasElement; aim(e: PointerEvent): { x: number; y: number } | null; destroy(): void } | undefined, shown = "";

    const finish = () => {
      const s = state.current;
      let prev = 0;
      try { prev = Number(localStorage.getItem(BEST)) || 0; if (s.score > prev) localStorage.setItem(BEST, String(s.score)); } catch {}
      setFresh(s.score > prev); setBest(Math.max(prev, s.score));
      keys.clear(); target.current = null;
      setPhase("over");
    };
    const wait = (kind: "start" | "stage" | "death", t: number) => { hold.current = { kind, left: t, total: t }; };
    const tick = (dt: number) => {
      const s = state.current, h = hold.current;
      if (live.current !== "playing") return [];
      if (h) { // cutscene: the rules stand still
        if ((h.left -= dt) > 0) return [];
        hold.current = null; setBanner(null);
        if (s.over || s.won) finish();
        return [];
      }
      let dx = 0, dy = 0;
      keys.forEach((k) => { if (KEYS[k]) { dx += KEYS[k][0]; dy += KEYS[k][1]; } });
      const events = step(s, dt, { dx, dy, boost: thumb.current || BOOST.some((k) => keys.has(k)), target: target.current });
      for (const e of events) {
        if (e.type === "crystal") blip(520 + s.combo * 70);
        else if (e.type === "core") { blip(330, 0.5); setNote("Energy core"); }
        else if (e.type === "power") { blip(700, 0.3); setNote(POWER[e.kind!][1]); }
        else if (e.type === "ring") blip(240, 0.4);
        else if (e.type === "portal") { blip(440, 0.8); setNote("Portal open"); }
        else if (e.type === "hit" || e.type === "shield") { blip(90, 0.25); if (e.type === "shield") setNote("Shield lost"); }
        else if (e.type === "over") { blip(60, 0.9); wait("death", 1.5); }
        else if (e.type === "won") { blip(660, 1); unlock("ace"); wait("stage", 1.2); }
        else if (e.type === "stage") { blip(300, 0.9); unlock("pilot"); nextStage(s); setBanner(s.stage); wait("stage", 2.4); }
      }
      const now = read(s), key = JSON.stringify(now);
      if (key !== shown) { shown = key; setHud(now); }
      return events;
    };

    const down = (e: KeyboardEvent) => {
      const p = live.current;
      if ((e.code === "KeyP" || e.code === "Escape") && (p === "playing" || p === "paused")) { e.preventDefault(); keys.clear(); setPhase(p === "playing" ? "paused" : "playing"); }
      else if (p === "playing" && (KEYS[e.code] || BOOST.includes(e.code)) && !(e.target as HTMLElement).closest("button, a")) { e.preventDefault(); keys.add(e.code); if (KEYS[e.code]) target.current = null; }
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const pause = () => { keys.clear(); thumb.current = false; if (live.current === "playing") setPhase("paused"); };
    const hidden = () => { if (document.hidden) pause(); };
    addEventListener("ag-pause", pause); addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hidden);
    const io = new IntersectionObserver(([e]) => { if (e.intersectionRatio < 0.35) pause(); }, { threshold: [0, 0.35] });
    io.observe(el);

    import("@/lib/arena").then(({ mountArena }) => {
      if (dead) return;
      try { view = mountArena(el, { state: () => state.current, phase: () => live.current, hold: () => hold.current, tick }); } catch { setNoGl(true); return; }
      const aim = (e: PointerEvent) => { target.current = view!.aim(e); };
      view.canvas.addEventListener("pointermove", aim); view.canvas.addEventListener("pointerdown", aim);
    });
    return () => {
      dead = true; view?.destroy(); io.disconnect();
      removeEventListener("ag-pause", pause); removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", hidden);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- everything live is read through refs
  }, [near]);

  const start = () => {
    state.current = arena(box.current!);
    target.current = null; held.current.clear();
    hold.current = { kind: "start", left: 2.8, total: 2.8 };
    setHud(read(state.current)); setFresh(false); setNote(""); setBanner(0); setPhase("playing");
    (document.activeElement as HTMLElement | null)?.blur();
    blip(180, 0.9);
    goTo(wrap.current!.getBoundingClientRect().top + scrollY - Math.max(12, (innerHeight - wrap.current!.offsetHeight) / 2)); // whole arena in view before anything moves
  };
  const exit = () => { state.current = arena(box.current!); hold.current = null; setBanner(null); setHud(read(state.current)); setPhase("idle"); };

  const running = phase === "playing" || phase === "paused", s = state.current, goal = STAGES[hud.stage].goal;
  const rank = s.won ? "Hyperdrive pilot" : ["Drifter", "Orbit breaker", "Hyperdrive rookie"][hud.stage];
  return (
    <section id="play" className="play" tabIndex={-1} aria-labelledby="play-h">
      <div className="play-head">
        <h2 id="play-h"><span data-sand>Gravity</span> <span data-sand className="script">rush</span></h2>
        <ol className="stages">{STAGES.map((x, i) => <li key={x.name} className={running && hud.stage === i ? "on" : ""}><strong>{x.name}</strong>{x.line}</li>)}</ol>
      </div>
      <div className="game-wrap" ref={wrap}>
        <div className="hud">
          <span className="score"><b>{hud.score.toLocaleString("en-US")}</b>{hud.combo > 1 && <em key={hud.combo}>×{hud.combo}</em>}</span>
          <span className="goal"><i style={{ "--v": hud.got / goal } as React.CSSProperties} />{hud.open ? "Reach the portal" : `${hud.got} of ${goal} collected`}</span>
          <span className="meters">
            <label>Health <meter min={0} max={100} low={30} high={60} optimum={100} value={hud.health} /></label>
            <label>Energy <meter className="energy" min={0} max={100} low={25} high={50} optimum={100} value={hud.energy} /></label>
          </span>
          <span className="controls">
            {running && <><button onClick={() => setPhase(phase === "paused" ? "playing" : "paused")}>{phase === "paused" ? "Resume" : "Pause"}</button><button onClick={start}>Restart</button></>}
            <button aria-pressed={sound} onClick={() => setSound(!sound)}>{sound ? "Mute" : "Sound"}</button>
          </span>
        </div>
        <div className={`game ${phase}`} ref={box} data-lenis-prevent-touch={phase === "playing" ? "" : undefined}>
          {phase === "playing" && (
            <>
              {banner !== null && <div className="banner" key={banner}><p>Stage {banner + 1}</p><p className="result">{STAGES[banner].name}</p><p>{STAGES[banner].line}</p></div>}
              <p className="note" role="status">{note && <span key={note}>{note}</span>}</p>
              <p className="active">{hud.shield && <span style={{ color: POWER.shield[0] }}>Shield</span>}{hud.magnet > 0 && <span style={{ color: POWER.magnet[0] }}>Magnet {hud.magnet}</span>}{hud.slow > 0 && <span>Slow {hud.slow}</span>}</p>
              <button className="thumb" onPointerDown={(e) => { e.preventDefault(); thumb.current = true; }} onPointerUp={() => { thumb.current = false; }} onPointerCancel={() => { thumb.current = false; }} onPointerLeave={() => { thumb.current = false; }}>Boost</button>
            </>
          )}
          {phase !== "playing" && (
            <div className="overlay">
              {phase === "paused" && <p className="result">Paused</p>}
              {phase === "over" && (
                <div className="tally" role="status">
                  <p className="script">{s.won ? "You made it through" : s.energy ? "Ship destroyed" : "Out of energy"}</p>
                  <p className="result">{s.score.toLocaleString("en-US")}</p>
                  <p><strong>{rank}.</strong> {fresh ? "New personal best." : `Personal best: ${best.toLocaleString("en-US")}.`}</p>
                  <dl>{[["Stage", `${hud.stage + 1} of 3`], ["Collected", s.crystalsTotal], ["Best combo", `×${s.bestCombo}`], ["Time", clock(s.time)]].map(([k, v]) => <div key={k}><dd>{v}</dd><dt>{k}</dt></div>)}</dl>
                </div>
              )}
              {noGl && <p>This game needs WebGL, which is unavailable in this browser.</p>}
              <div className="actions">
                {phase === "paused" ? <button className="btn" onClick={() => setPhase("playing")}>Resume</button>
                  : !noGl && <button className="btn" onClick={start} data-magnetic>{phase === "over" ? "Play again" : "Start game"}</button>}
                {phase !== "idle" && <button className="link" onClick={exit}>Exit</button>}
              </div>
              {phase !== "over" && <p className="how"><span className="keys">Steer with WASD, arrow keys or the mouse. Hold Space or Shift to boost. P or Esc pauses.</span><span className="touch">Drag to steer. Hold Boost for speed.</span>{best > 0 && ` Personal best: ${best.toLocaleString("en-US")}.`}</p>}
            </div>
          )}
        </div>
        <details className="achievements">
          <summary>Hidden achievements, {found.length} of {Object.keys(ACHIEVEMENTS).length} found</summary>
          <ul>{Object.entries(ACHIEVEMENTS).map(([id, label]) => <li key={id} className={found.includes(id) ? "got" : ""}>{found.includes(id) ? label : "Undiscovered"}</li>)}</ul>
        </details>
      </div>
    </section>
  );
}
