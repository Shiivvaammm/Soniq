import { describe, it, expect } from "vitest";
import { bandLevel, buildBarRanges, BeatDetector, BANDS, mirroredWaveSample } from "./analysis";

const SR = 48000; // bin width = 48000 / 2048 = 23.4375 Hz

describe("bandLevel", () => {
  it("is 0 for silence", () => {
    const data = new Uint8Array(1024);
    expect(bandLevel(data, ...BANDS.bass, SR)).toBe(0);
  });

  it("is ~1 when every bin in the band is at full scale", () => {
    const data = new Uint8Array(1024);
    data.fill(255, 1, 8); // bins 1..7 cover ~23-164 Hz, the whole bass band
    expect(bandLevel(data, ...BANDS.bass, SR)).toBeCloseTo(1);
  });

  it("keeps bass energy out of the treble band", () => {
    const data = new Uint8Array(1024);
    data.fill(255, 1, 8);
    expect(bandLevel(data, ...BANDS.treble, SR)).toBe(0);
  });
});

describe("buildBarRanges", () => {
  const ranges = buildBarRanges(128, SR);

  it("returns one valid range per bar", () => {
    expect(ranges).toHaveLength(128);
    for (const [lo, hi] of ranges) {
      expect(lo).toBeGreaterThanOrEqual(1);
      expect(hi).toBeGreaterThanOrEqual(lo);
      expect(hi).toBeLessThanOrEqual(1023);
    }
  });

  it("is mirrored so the ring is symmetric", () => {
    for (let i = 0; i < 128; i++) {
      expect(ranges[i]).toEqual(ranges[127 - i]);
    }
  });

  it("moves up in frequency across the first half", () => {
    for (let i = 1; i < 64; i++) {
      expect(ranges[i][0]).toBeGreaterThanOrEqual(ranges[i - 1][0]);
    }
  });
});

describe("BeatDetector", () => {
  const dt = 1 / 60;
  const run = (det, level, seconds) => {
    let hits = 0;
    for (let i = 0; i < seconds * 60; i++) if (det.update(level, dt)) hits++;
    return hits;
  };

  it("ignores steady bass once its average has settled", () => {
    const d = new BeatDetector();
    run(d, 0.5, 3); // warm-up
    expect(run(d, 0.5, 2)).toBe(0);
  });

  it("fires on a sudden jump and sets the envelope to 1", () => {
    const d = new BeatDetector();
    run(d, 0.5, 3);
    expect(d.update(0.95, dt)).toBe(true);
    expect(d.value).toBe(1);
  });

  it("does not fire twice inside the cooldown", () => {
    const d = new BeatDetector();
    run(d, 0.5, 3);
    d.update(0.95, dt);
    d.update(0.2, dt);
    expect(d.update(1.0, dt)).toBe(false);
  });

  it("fades the envelope back to ~0 after a beat", () => {
    const d = new BeatDetector();
    run(d, 0.5, 3);
    d.update(0.95, dt);
    run(d, 0.5, 1);
    expect(d.value).toBeLessThan(0.05);
  });
});

describe("mirroredWaveSample", () => {
  it("is 0 for a silent waveform (all 128)", () => {
    const wave = new Uint8Array(2048).fill(128);
    expect(mirroredWaveSample(wave, 10, 256)).toBe(0);
  });

  it("is mirrored so the loop closes without a seam", () => {
    const wave = Uint8Array.from({ length: 2048 }, (_, i) => (i * 7) % 256);
    for (let i = 0; i < 256; i++) {
      expect(mirroredWaveSample(wave, i, 256)).toBe(mirroredWaveSample(wave, 255 - i, 256));
    }
  });

  it("stays within -1..1 and reflects loud samples", () => {
    const wave = new Uint8Array(2048).fill(255);
    const s = mirroredWaveSample(wave, 5, 256);
    expect(s).toBeGreaterThan(0.9);
    expect(s).toBeLessThanOrEqual(1);
  });
});