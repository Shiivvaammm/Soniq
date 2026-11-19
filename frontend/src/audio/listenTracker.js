export const MAX_THRESHOLD = 30; // seconds

// How long someone must listen before it counts as a play.
export function listenThreshold(duration) {
  if (!Number.isFinite(duration) || duration <= 0) return MAX_THRESHOLD;
  return Math.min(MAX_THRESHOLD, duration / 2);
}

// timeupdate fires about 4 times a second, so a normal step is ~0.25s.
// Anything bigger than this is a seek, not listening.
const MAX_STEP = 1.5;

// Counts real listening time (not the playhead position) and says "report it"
// exactly once per listen.
export class ListenTracker {
  constructor() {
    this.reset(null);
  }

  reset(trackId) {
    this.trackId = trackId;
    this.last = null;
    this.listened = 0;
    this.reported = false;
  }

  // Call on every timeupdate while playing. Returns true once, when the threshold is reached.
  tick(currentTime, duration) {
    if (this.trackId == null || this.reported) return false;

    if (this.last !== null) {
      const step = currentTime - this.last;
      if (step > 0 && step <= MAX_STEP) this.listened += step;
    }
    this.last = currentTime;

    if (this.listened >= listenThreshold(duration)) {
      this.reported = true;
      return true;
    }
    return false;
  }

  // A pause or a seek breaks continuity (the next tick just sets a new starting point).
  interrupt() {
    this.last = null;
  }
}