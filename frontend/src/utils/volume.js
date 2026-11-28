export const clamp01 = (v) => Math.min(1, Math.max(0, v));

// Rounds to whole percents, so repeated steps never drift to 0.15000000000000002.
export const stepVolume = (v, delta) => Math.round(clamp01(v + delta) * 100) / 100;

export const volumeLevel = (v) => (v <= 0 ? "muted" : v < 0.5 ? "low" : "high");