import { audio } from "./audioElement";
import { FFT_SIZE } from "./analysis";

// The graph is stored ON the audio element. That way, if Vite hot-reloads this
// file in development, we never try to wrap the same element twice
// (which would throw and leave the music silent).
let failed = false;

function createGraph() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();

  const analyser = ctx.createAnalyser();
  analyser.fftSize = FFT_SIZE;
  analyser.smoothingTimeConstant = 0.7; // 0 = jittery, 1 = sluggish
  analyser.minDecibels = -90;
  analyser.maxDecibels = -10;

  // Do the "point of no return" step last: once the element is wrapped,
  // all its sound flows through this graph.
  const source = ctx.createMediaElementSource(audio);
  source.connect(analyser);
  analyser.connect(ctx.destination);

  audio.addEventListener("play", () => {
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  });

  return { ctx, analyser };
}

// Call this from a user gesture (a click on Play). Safe to call repeatedly.
export function ensureAudioEngine() {
  if (failed) return;
  if (typeof window === "undefined" || !(window.AudioContext || window.webkitAudioContext)) {
    return; // e.g. under test, or a very old browser
  }

  if (!audio.__soniqGraph) {
    try {
      audio.__soniqGraph = createGraph();
    } catch (err) {
      failed = true;
      console.error("Audio analysis unavailable:", err);
      return;
    }
  }

  const { ctx } = audio.__soniqGraph;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}

export const getAnalyser = () => audio.__soniqGraph?.analyser ?? null;
export const getSampleRate = () => audio.__soniqGraph?.ctx.sampleRate ?? 48000;