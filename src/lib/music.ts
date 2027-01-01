// A small generative loop for the game, played only while the site's sound is on. Later stages are faster and fuller.
import { audioContext } from "./store";

const ROOTS = [55, 65.41, 49, 58.27], ARP = [0, 7, 12, 15, 19, 15, 12, 7];
let timer: ReturnType<typeof setInterval> | undefined, next = 0, beat = 0;

function voice(a: AudioContext, type: OscillatorType, freq: number, at: number, dur: number, vol: number, cut: number) {
  const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
  o.type = type; o.frequency.value = freq; f.type = "lowpass"; f.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(f).connect(g).connect(a.destination);
  o.start(at); o.stop(at + dur + 0.02);
}

/** Pass the stage to play, or null to stop. */
export function music(stage: number | null) {
  clearInterval(timer);
  timer = undefined;
  if (stage === null) return;
  const len = 60 / (96 + stage * 16) / 2;
  timer = setInterval(() => {
    const a = audioContext();
    if (!a) { next = 0; return; }
    if (next < a.currentTime) next = a.currentTime + 0.05;
    while (next < a.currentTime + 0.3) {
      const root = ROOTS[Math.floor(beat / 16) % 4], semi = ARP[(beat * (stage === 2 ? 3 : 1)) % 8];
      if (beat % (stage ? 2 : 4) === 0) voice(a, "triangle", root, next, len * 1.8, 0.09, 400);
      voice(a, "sawtooth", root * 4 * 2 ** (semi / 12), next, len * 1.4, 0.016 + stage * 0.005, 700 + stage * 500 + Math.sin(beat / 9) * 300);
      if (stage && beat % 4 === 2) voice(a, "square", 1900, next, 0.03, 0.008, 6000);
      next += len; beat++;
    }
  }, 120);
}
