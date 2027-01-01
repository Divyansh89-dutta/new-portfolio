// Pure rules of Gravity Rush, so they can be checked without a browser.
export const SHIP_R = 0.42, CRYSTAL_R = 0.45;
export const STAGES = [
  { name: "Zero Gravity", line: "Collect crystals. Learn to drift.", goal: 8, drain: 2, spawn: 3.2, speed: 1.3, wells: 0, bars: 0, rings: 0 },
  { name: "Orbital Chaos", line: "Gravity wells pull, then push. Use them.", goal: 12, drain: 2.8, spawn: 1.7, speed: 2.5, wells: 2, bars: 1, rings: 0 },
  { name: "Hyperdrive", line: "Ride the boost rings. Energy cores count for three.", goal: 18, drain: 3.6, spawn: 1.05, speed: 3.9, wells: 1, bars: 2, rings: 2 },
] as const;

export type Kind = "shield" | "magnet" | "slow" | "repair";
const KINDS: Kind[] = ["shield", "magnet", "slow", "repair"];
type P = { x: number; y: number };
export type Rock = P & { vx: number; vy: number; r: number };
export type Well = P & { cx: number; cy: number; a: number; r: number; pull: number };
export type Bar = P & { a: number; w: number; len: number };
export type State = P & {
  hw: number; hh: number; vx: number; vy: number; face: number;
  stage: number; got: number; health: number; energy: number; score: number; combo: number; comboT: number; time: number;
  safe: number; spawnT: number; powerT: number; coreT: number; boosting: boolean;
  shield: boolean; magnet: number; slow: number;
  crystals: P[]; rocks: Rock[]; wells: Well[]; bars: Bar[]; rings: (P & { cool: number })[]; power: (P & { kind: Kind; t: number }) | null; core: (P & { t: number }) | null; portal: P | null;
  over: boolean; won: boolean; crystalsTotal: number; bestCombo: number;
};
/** Key direction (-1..1) wins; otherwise steer toward the pointer target. */
export type Input = { dx: number; dy: number; boost: boolean; target: P | null };
export type Event = P & { type: "crystal" | "core" | "hit" | "shield" | "power" | "ring" | "portal" | "stage" | "over" | "won"; kind?: Kind };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

/** A free spot away from the ship and from the hearts of wells. */
function spot(s: State, rnd: () => number, away = 2.5): P {
  let p = { x: 0, y: 0 };
  for (let i = 0; i < 12; i++) {
    p = { x: (rnd() * 2 - 1) * (s.hw - 0.9), y: (rnd() * 2 - 1) * (s.hh - 0.9) };
    if (dist(p, s) > away && s.wells.every((w) => dist(p, w) > 1.3)) break;
  }
  return p;
}

function enter(s: State, stage: number, rnd: () => number) {
  const c = STAGES[stage], tall = s.hh > s.hw, k = Math.min(s.hw, s.hh);
  Object.assign(s, { stage, got: 0, x: 0, y: 0, vx: 0, vy: 0, safe: 2, spawnT: 1.5, powerT: 7, coreT: 5, rocks: [], portal: null, power: null, core: null });
  s.wells = Array.from({ length: c.wells }, (_, i) => { const side = i ? 1 : -1, cx = tall ? 0 : side * s.hw * 0.5, cy = tall ? side * s.hh * 0.5 : 0; return { x: cx, y: cy, cx, cy, a: i * 2, r: k * 0.26, pull: 1 }; });
  s.bars = Array.from({ length: c.bars }, (_, i) => { const side = c.bars === 1 ? 0 : i ? 1 : -1; return { x: tall ? 0 : side * s.hw * 0.52, y: (tall ? side * s.hh * 0.52 : 0) + (c.bars === 1 ? k * 0.62 : 0), a: i, w: i ? -1 : 1, len: k * 0.34 }; });
  s.rings = Array.from({ length: c.rings }, (_, i) => ({ x: tall ? 0 : (i ? 1 : -1) * s.hw * 0.22, y: (i ? -1 : 1) * s.hh * 0.45, cool: 0 }));
  s.crystals = Array.from({ length: 5 }, () => spot(s, rnd));
}

export function newGame(rnd = Math.random, hw = 9, hh = 5): State {
  const s = { hw, hh, face: Math.PI / 2, health: 100, energy: 100, score: 0, combo: 1, comboT: 0, time: 0, boosting: false, shield: false, magnet: 0, slow: 0, over: false, won: false, crystalsTotal: 0, bestCombo: 1, wells: [] } as unknown as State;
  enter(s, 0, rnd);
  return s;
}
/** Called once the portal animation has played. */
export const nextStage = (s: State, rnd = Math.random) => enter(s, s.stage + 1, rnd);

function collect(s: State, points: number, count: number, energy: number) {
  s.score += points * s.combo;
  s.combo = Math.min(8, s.combo + 1); s.comboT = 2.6; s.bestCombo = Math.max(s.bestCombo, s.combo);
  s.energy = Math.min(100, s.energy + energy);
  s.got += count; s.crystalsTotal++;
}

function hurt(s: State, at: P, events: Event[]) {
  if (s.safe > 0) return;
  const d = dist(s, at) || 1;
  s.vx += ((s.x - at.x) / d) * 7; s.vy += ((s.y - at.y) / d) * 7;
  s.combo = 1; s.comboT = 0; s.safe = 1.3;
  if (s.shield) { // a breaking shield clears the space around it
    s.shield = false;
    for (const r of s.rocks) { const k = dist(r, s) || 1; if (k < 4) { r.vx = ((r.x - s.x) / k) * 7; r.vy = ((r.y - s.y) / k) * 7; } }
    events.push({ type: "shield", x: s.x, y: s.y });
  } else { s.health = Math.max(0, s.health - 20); events.push({ type: "hit", x: at.x, y: at.y }); }
}

/** Mutates the state by dt seconds and reports what happened. */
export function step(s: State, dt: number, input: Input, rnd = Math.random): Event[] {
  const events: Event[] = [], c = STAGES[s.stage];
  if (s.over || s.won) return events;
  const world = dt * (s.slow > 0 ? 0.4 : 1), ramp = Math.min(1, s.got / c.goal); // pressure rises with progress
  s.time += dt;

  // thrust and inertia
  s.boosting = input.boost && s.energy > 1;
  const top = s.boosting ? 14 : 8.5;
  let ax = input.dx, ay = input.dy;
  const keyed = !!(ax || ay);
  if (!keyed && input.target) { ax = input.target.x - s.x; ay = input.target.y - s.y; }
  const l = Math.hypot(ax, ay);
  if (l > (keyed ? 0 : 0.15)) {
    const want = keyed ? top : Math.min(top, l * 4); // pointer control eases in near the target
    s.vx += ((ax / l) * want - s.vx) * Math.min(1, dt * 4.2); s.vy += ((ay / l) * want - s.vy) * Math.min(1, dt * 4.2);
  } else { const drag = Math.exp(-dt * 0.9); s.vx *= drag; s.vy *= drag; }

  for (const w of s.wells) {
    w.a += world * 0.45;
    w.x = w.cx + Math.cos(w.a) * 1.1; w.y = w.cy + Math.sin(w.a) * 1.1;
    w.pull = Math.cos(s.time * 0.7 + w.cx) > -0.35 ? 1 : -1; // mostly pulls, now and then reverses
    for (const b of [s, ...s.rocks]) {
      const d = dist(w, b), f = (w.pull * (b === s ? 13 : 7)) / Math.max(0.8, d * 0.9);
      if (d < 4.2 && d > 0.05) { b.vx += ((w.x - b.x) / d) * f * world; b.vy += ((w.y - b.y) / d) * f * world; }
    }
  }
  s.x += s.vx * dt; s.y += s.vy * dt;
  const mx = s.hw - SHIP_R, my = s.hh - SHIP_R;
  if (Math.abs(s.x) > mx) { s.x = clamp(s.x, -mx, mx); s.vx *= -0.45; }
  if (Math.abs(s.y) > my) { s.y = clamp(s.y, -my, my); s.vy *= -0.45; }
  if (Math.hypot(s.vx, s.vy) > 0.4) s.face = Math.atan2(s.vy, s.vx);

  // timers and systems
  s.safe = Math.max(0, s.safe - dt); s.magnet = Math.max(0, s.magnet - dt); s.slow = Math.max(0, s.slow - dt);
  if (s.combo > 1 && (s.comboT -= dt) <= 0) s.combo = 1;
  s.energy = Math.max(0, s.energy - dt * (c.drain + (s.boosting ? 16 : 0)));
  if (!s.energy) s.health = Math.max(0, s.health - dt * 9);

  // obstacles
  if ((s.spawnT -= world) <= 0) {
    s.spawnT = c.spawn * (1 - ramp * 0.4);
    const v = c.speed * (1 + ramp * 0.5) * (0.8 + rnd() * 0.5), side = Math.floor(rnd() * 4), r = 0.32 + rnd() * 0.38;
    const x = side === 0 ? -s.hw - 1 : side === 1 ? s.hw + 1 : (rnd() * 2 - 1) * s.hw, y = side === 2 ? -s.hh - 1 : side === 3 ? s.hh + 1 : (rnd() * 2 - 1) * s.hh;
    const a = Math.atan2((rnd() - 0.5) * s.hh - y, (rnd() - 0.5) * s.hw - x);
    s.rocks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r });
  }
  s.rocks = s.rocks.filter((r) => {
    r.x += r.vx * world; r.y += r.vy * world;
    if (dist(r, s) < r.r + SHIP_R * 0.85 && s.safe <= 0) { hurt(s, r, events); return false; }
    return Math.abs(r.x) < s.hw + 2 && Math.abs(r.y) < s.hh + 2;
  });
  for (const b of s.bars) {
    b.a += b.w * world * (0.9 + ramp * 0.5);
    const ux = Math.cos(b.a), uy = Math.sin(b.a), k = clamp((s.x - b.x) * ux + (s.y - b.y) * uy, -b.len, b.len), near = { x: b.x + ux * k, y: b.y + uy * k };
    if (dist(near, s) < SHIP_R * 0.8 + 0.13) hurt(s, near, events);
  }

  // things to pick up
  const reach = CRYSTAL_R + SHIP_R;
  s.crystals = s.crystals.map((p) => {
    const d = dist(p, s);
    if (d < reach) { collect(s, 50, 1, 9); events.push({ type: "crystal", ...p }); return spot(s, rnd); }
    if (s.magnet > 0 && d < 4.5) { p.x += ((s.x - p.x) / d) * 7 * dt; p.y += ((s.y - p.y) / d) * 7 * dt; }
    return p;
  });
  if (s.stage === 2 && !s.core && (s.coreT -= dt) <= 0) { s.core = { ...spot(s, rnd, 3.5), t: 7 }; s.coreT = 6; }
  if (s.core) {
    if (dist(s.core, s) < reach + 0.15) { events.push({ type: "core", x: s.core.x, y: s.core.y }); collect(s, 200, 3, 30); s.core = null; }
    else if ((s.core.t -= dt) <= 0) s.core = null;
  }
  if (!s.power && (s.powerT -= dt) <= 0) { s.power = { ...spot(s, rnd), kind: KINDS[Math.floor(rnd() * 4) % 4], t: 9 }; s.powerT = 9; }
  if (s.power) {
    const { kind } = s.power;
    if (dist(s.power, s) < reach) {
      if (kind === "shield") s.shield = true; else if (kind === "repair") s.health = Math.min(100, s.health + 30); else s[kind] = 6;
      s.score += 100;
      events.push({ type: "power", kind, x: s.power.x, y: s.power.y }); s.power = null;
    } else if ((s.power.t -= dt) <= 0) s.power = null;
  }
  for (const r of s.rings) {
    r.cool = Math.max(0, r.cool - dt);
    if (!r.cool && dist(r, s) < 0.85) {
      const v = Math.hypot(s.vx, s.vy) || 1;
      s.vx = (s.vx / v) * 19; s.vy = (s.vy / v) * 19;
      r.cool = 2.5; s.score += 25; s.safe = Math.max(s.safe, 0.5);
      events.push({ type: "ring", x: r.x, y: r.y });
    }
  }

  if (s.got >= c.goal && !s.portal) { s.portal = spot(s, rnd, 3); events.push({ type: "portal", ...s.portal }); }
  if (s.portal && dist(s.portal, s) < 1) {
    s.score += 500 * (s.stage + 1) + Math.round(s.health + s.energy);
    if (s.stage === STAGES.length - 1) s.won = true;
    events.push({ type: s.won ? "won" : "stage", ...s.portal });
  } else if (s.health <= 0) { s.over = true; events.push({ type: "over", x: s.x, y: s.y }); }
  return events;
}

/** A cutscene in progress; the rules stand still meanwhile. */
export type Hold = { kind: "start" | "stage" | "death"; left: number; total: number } | null;
export const POWER: Record<Kind, [string, string]> = { shield: ["#8fb3e8", "Shield"], magnet: ["#d8a8ff", "Magnet"], slow: ["#F5F2EA", "Slow time"], repair: ["#ff9d5c", "Repair"] };
