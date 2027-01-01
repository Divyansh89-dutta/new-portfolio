// Self-check: game rules + data integrity. Run: npm test
import assert from "node:assert";
import fs from "node:fs";
import ts from "typescript";
const load = async (f) => import("data:text/javascript," + encodeURIComponent(ts.transpileModule(fs.readFileSync(f, "utf8"), { compilerOptions: { module: 99 } }).outputText));

const g = await load("src/lib/game.ts");
const idle = { dx: 0, dy: 0, boost: false, target: null };
const types = (e) => e.map((x) => x.type);
let s = g.newGame(() => 0.9);
s.crystals = []; s.spawnT = s.powerT = 99;
g.step(s, 0.1, { ...idle, dx: 1 });
const v = s.vx;
assert(v > 0 && s.x > 0, "keys thrust");
g.step(s, 0.1, idle);
assert(s.vx > 0 && s.vx < v, "inertia: keeps drifting, slowly losing speed");
g.step(s, 0.1, { ...idle, target: { x: 0, y: 3 } });
assert(s.vy > 0, "pointer steers");
const e0 = s.energy; g.step(s, 0.1, { ...idle, dx: 1, boost: true });
assert(e0 - s.energy > 1, "boost burns energy");
s.crystals = [{ x: s.x, y: s.y }, { x: s.x, y: s.y }];
assert.deepEqual(types(g.step(s, 0.001, idle)), ["crystal", "crystal"]);
assert.equal(s.score, 150, "combo multiplies: 50 + 2 x 50");
const rock = () => [{ x: s.x, y: s.y, vx: 0, vy: 0, r: 0.5 }];
s.crystals = []; s.safe = 0; s.shield = true; s.rocks = rock();
assert.deepEqual(types(g.step(s, 0.001, idle)), ["shield"]); assert.equal(s.health, 100);
s.safe = 0; s.rocks = rock();
assert.deepEqual(types(g.step(s, 0.001, idle)), ["hit"]); assert.equal(s.health, 80); assert.equal(s.combo, 1);
for (const stage of [0, 1, 2]) {
  s.got = 99; s.crystals = []; s.safe = 9; s.portal = null;
  assert(types(g.step(s, 0.001, idle)).includes("portal"), "goal opens the portal");
  s.portal = { x: s.x, y: s.y };
  assert(types(g.step(s, 0.001, idle)).includes(stage === 2 ? "won" : "stage"));
  if (stage < 2) { g.nextStage(s, () => 0.3); assert.equal(s.stage, stage + 1); assert.equal(s.wells.length, g.STAGES[stage + 1].wells); }
}
assert(s.won);
s = g.newGame(); g.nextStage(s); s.crystals = []; s.bars = []; s.spawnT = s.powerT = 99; s.safe = 99; s.wells.length = 1; s.x = s.wells[0].cx + 2.5; s.y = 0;
g.step(s, 0.05, idle); assert(s.vx < 0, "wells pull the ship");
s = g.newGame(); s.energy = 0; s.health = 0.1; s.crystals = []; s.powerT = 99;
assert(types(g.step(s, 0.05, idle)).includes("over") && s.over, "no energy, no health, no run");
// a long random run keeps every number finite and every piece in bounds
s = g.newGame();
for (let i = 0; i < 60000; i++) {
  s.health = 100; s.energy = 100;
  const ev = types(g.step(s, 1 / 60, { dx: Math.sign(Math.sin(i / 37)), dy: Math.sign(Math.cos(i / 53)), boost: i % 400 < 60, target: null }));
  assert([s.x, s.y, s.vx, s.vy, s.score].every(Number.isFinite) && Math.abs(s.x) <= s.hw && Math.abs(s.y) <= s.hh && s.rocks.length < 60);
  if (ev.includes("stage")) g.nextStage(s);
  if (s.won) s = g.newGame();
}

const d = await load("src/data/content.ts");
const names = d.skillGroups.flatMap((g) => g.skills.map((s) => s[1]));
assert.equal(new Set(names).size, names.length, "duplicate skill");
for (const g of d.skillGroups) for (const [, n, , rel] of g.skills) for (const r of rel) assert(names.includes(r), `${n} -> unknown ${r}`);
for (const p of d.projects) for (const s of p.shots) assert(fs.existsSync("public" + s.src), s.src);
assert(fs.existsSync("public" + d.links.resume));
const ids = d.system.map((n) => n.id), pids = d.projects.map((p) => p.id);
for (const [a, b] of d.cables) assert(ids.includes(a) && ids.includes(b), `cable ${a}-${b}`);
for (const n of d.system) { assert(d.cables.some((c) => c.includes(n.id)), `${n.id} unplugged`); n.projects.forEach((p) => assert(pids.includes(p), p)); }
console.log("ok");
