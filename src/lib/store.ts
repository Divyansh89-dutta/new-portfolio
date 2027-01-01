// Mutable bus between DOM and the WebGL loop — read per frame, never triggers React renders.
export const store = {
  intro: 3, // opening timeline: 0 dust, 1 name, 2 monogram, 3 portrait
  px: 0, py: 0, // pointer, -1..1
  speed: 0, // pointer speed, decays in the render loop
  shockAt: -10, // performance.now()/1000 of last shockwave
};

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let audio: AudioContext | null = null;
export let soundOn = false;
/** One switch for the whole site; the nav and the game both listen to "ag-sound". */
export const setSound = (v: boolean) => { soundOn = v; if (v) { audio ??= new AudioContext(); audio.resume(); blip(660); } dispatchEvent(new Event("ag-sound")); };
export const audioContext = () => (soundOn ? audio : null);
export const blip = (freq = 440, dur = 0.12) => {
  if (!soundOn || !audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * 1.6, t + dur);
  g.gain.setValueAtTime(0.06, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + dur);
};

export const ACHIEVEMENTS: Record<string, string> = {
  shock: "Gravity breaker — scatter the portrait",
  mission: "Insider — open a case study",
  stars: "Cartographer — inspect 5 skills",
  pilot: "Pilot — clear the first stage of Gravity Rush",
  ace: "Ace — come out of Hyperdrive",
};
export const unlocked = (): string[] => { try { return JSON.parse(localStorage.getItem("ag-ach") || "[]"); } catch { return []; } };
export const unlock = (id: string) => {
  const have = unlocked();
  if (have.includes(id)) return;
  try { localStorage.setItem("ag-ach", JSON.stringify([...have, id])); } catch {}
  dispatchEvent(new CustomEvent("ag-ach", { detail: id }));
};
