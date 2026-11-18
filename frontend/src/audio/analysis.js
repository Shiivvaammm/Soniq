export const FFT_SIZE = 2048; // 1024 frequency bins, ~23 Hz each at 48 kHz

export const BANDS = {
  bass: [20, 150],
  mid: [150, 2000],
  treble: [2000, 8000],
};

// Treble carries less energy in most music, so give it a boost.
export const GAIN = { bass: 1, mid: 1.3, treble: 2 };

// Average level (0..1) of an FFT byte array between two frequencies.
export function bandLevel(data, fromHz, toHz, sampleRate, fftSize = FFT_SIZE) {
  const binWidth = sampleRate / fftSize;
  const lo = Math.max(1, Math.floor(fromHz / binWidth)); // skip bin 0 (DC offset)
  const hi = Math.min(data.length - 1, Math.ceil(toHz / binWidth));
  if (hi < lo) return 0;
  let sum = 0;
  for (let i = lo; i <= hi; i++) sum += data[i];
  return sum / ((hi - lo + 1) * 255);
}

// For a circular visualiser: which FFT bins each bar listens to.
// Log-spaced (matches how we hear), then mirrored so the ring is symmetric.
export function buildBarRanges(
  count,
  sampleRate,
  minHz = 40,
  maxHz = 12000,
  fftSize = FFT_SIZE
) {
  const binWidth = sampleRate / fftSize;
  const maxBin = fftSize / 2 - 1;
  const half = Math.ceil(count / 2);
  const edge = (t) => minHz * Math.pow(maxHz / minHz, t);

  const ranges = [];
  for (let i = 0; i < count; i++) {
    const k = i < half ? i : count - 1 - i; // mirror the second half
    const lo = Math.max(1, Math.floor(edge(k / half) / binWidth));
    const hi = Math.min(
      maxBin,
      Math.max(lo, Math.ceil(edge((k + 1) / half) / binWidth) - 1)
    );
    ranges.push([lo, hi]);
  }
  return ranges;
}

// Detects kick-drum style hits: bass jumping well above its recent average.
export class BeatDetector {
  constructor({
    threshold = 1.25, // must exceed the running average by 25%
    floor = 0.35,     // ...and be at least this loud (ignores quiet noise)
    cooldown = 0.25,  // seconds between beats (max 4 per second)
    avgTime = 0.6,    // seconds of "recent history" for the average
    decay = 6,        // how fast the beat envelope fades
  } = {}) {
    Object.assign(this, { threshold, floor, cooldown, avgTime, decay });
    this.avg = 0;
    this.prev = 0;
    this.sinceBeat = Infinity;
    this.value = 0; // envelope: jumps to 1 on a beat, then fades
  }

  update(bass, dt) {
    this.sinceBeat += dt;
    // Time-based moving average, so it behaves the same at 30 or 144 fps
    this.avg += (bass - this.avg) * (1 - Math.exp(-dt / this.avgTime));

    const rising = bass > this.prev;
    this.prev = bass;

    if (
      rising &&
      bass > this.floor &&
      bass > this.avg * this.threshold &&
      this.sinceBeat > this.cooldown
    ) {
      this.sinceBeat = 0;
      this.value = 1;
      return true;
    }
    this.value *= Math.exp(-dt * this.decay);
    return false;
  }
}

// Waveform sample (-1..1) for point i of a closed loop of `count` points.
// Mirrored like the frequency bars, so the loop has no visible seam.
// `span` = fraction of the buffer to show (a shorter slice = fewer, larger waves).
export function mirroredWaveSample(wave, i, count, span = 0.25) {
  const half = Math.ceil(count / 2);
  const k = i < half ? i : count - 1 - i;
  const idx = Math.min(wave.length - 1, Math.floor((k / half) * wave.length * span));
  return (wave[idx] - 128) / 128;
}