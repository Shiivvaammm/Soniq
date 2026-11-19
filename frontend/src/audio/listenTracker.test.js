import { describe, it, expect } from "vitest";
import { ListenTracker, listenThreshold } from "./listenTracker";

// Simulates `seconds` of continuous playback, one timeupdate every 0.25s.
// Returns how many times the tracker said "report this play".
function listen(tracker, seconds, { duration = 200, from = 0 } = {}) {
  let fired = 0;
  for (let t = 0.25; t <= seconds; t += 0.25) {
    if (tracker.tick(from + t, duration)) fired++;
  }
  return fired;
}

function fresh(id = 1) {
  const tracker = new ListenTracker();
  tracker.reset(id);
  return tracker;
}

describe("listenThreshold", () => {
  it("is 30 seconds for normal-length tracks", () => {
    expect(listenThreshold(180)).toBe(30);
  });

  it("is half the track for short ones", () => {
    expect(listenThreshold(40)).toBe(20);
  });

  it("falls back to 30 when the duration is unknown", () => {
    expect(listenThreshold(0)).toBe(30);
    expect(listenThreshold(NaN)).toBe(30);
    expect(listenThreshold(Infinity)).toBe(30);
  });
});

describe("ListenTracker", () => {
  it("fires once after enough continuous listening", () => {
    expect(listen(fresh(), 40)).toBe(1);
  });

  it("does not fire before the threshold", () => {
    expect(listen(fresh(), 29)).toBe(0);
  });

  it("uses half the length for short tracks", () => {
    expect(listen(fresh(), 25, { duration: 40 })).toBe(1);
    expect(listen(fresh(), 15, { duration: 40 })).toBe(0);
  });

  it("does not count a big jump as listening", () => {
    const tracker = fresh();
    tracker.tick(0, 200);
    expect(tracker.tick(100, 200)).toBe(false);
    expect(tracker.listened).toBe(0);
  });

  it("a pause breaks continuity, but listening can resume", () => {
    const tracker = fresh();
    expect(listen(tracker, 20)).toBe(0);
    tracker.interrupt();
    expect(listen(tracker, 20, { from: 20 })).toBe(1);
  });

  it("reset starts a fresh listen", () => {
    const tracker = fresh(1);
    expect(listen(tracker, 40)).toBe(1);
    tracker.reset(2);
    expect(listen(tracker, 40)).toBe(1);
  });

  it("never fires when no track is loaded", () => {
    expect(listen(new ListenTracker(), 60)).toBe(0);
  });
});