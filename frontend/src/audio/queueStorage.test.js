import { describe, it, expect } from "vitest";
import { buildSnapshot, parseSnapshot, resolveSnapshot } from "./queueStorage";

const tracks = [
  { id: 1, title: "A" },
  { id: 2, title: "B" },
  { id: 3, title: "C" },
];

describe("buildSnapshot", () => {
  it("stores ids, position and whole seconds", () => {
    expect(buildSnapshot(7, { queue: tracks, currentIndex: 1, currentTime: 42.9 })).toEqual({
      u: 7,
      q: [1, 2, 3],
      i: 1,
      t: 42,
    });
  });

  it("returns null when nothing sensible is loaded", () => {
    expect(buildSnapshot(7, { queue: [], currentIndex: -1, currentTime: 0 })).toBeNull();
    expect(buildSnapshot(7, { queue: tracks, currentIndex: 5, currentTime: 0 })).toBeNull();
    expect(buildSnapshot(null, { queue: tracks, currentIndex: 0, currentTime: 0 })).toBeNull();
  });
});

describe("parseSnapshot", () => {
  it("accepts a valid snapshot for the same user", () => {
    const raw = JSON.stringify({ u: 1, q: [1, 2], i: 1, t: 42.9 });
    expect(parseSnapshot(raw, 1)).toEqual({ q: [1, 2], i: 1, t: 42.9 });
  });

  it("rejects a snapshot saved by a different user", () => {
    const raw = JSON.stringify({ u: 1, q: [1, 2], i: 0, t: 0 });
    expect(parseSnapshot(raw, 2)).toBeNull();
  });

  it.each([
    [null],
    ["not json at all"],
    [JSON.stringify({ u: 1 })],
    [JSON.stringify({ u: 1, q: [], i: 0, t: 0 })],
    [JSON.stringify({ u: 1, q: [1, 2], i: 5, t: 0 })],
    [JSON.stringify({ u: 1, q: [1, "x"], i: 0, t: 0 })],
  ])("rejects bad data: %s", (raw) => {
    expect(parseSnapshot(raw, 1)).toBeNull();
  });
});

describe("resolveSnapshot", () => {
  it("maps ids back to tracks, drops missing ones and finds the new index", () => {
    expect(resolveSnapshot({ q: [1, 99, 3], i: 2, t: 10 }, tracks)).toEqual({
      queue: [tracks[0], tracks[2]],
      index: 1,
      time: 10,
    });
  });

  it("gives up when the track that was playing no longer exists", () => {
    expect(resolveSnapshot({ q: [1, 99], i: 1, t: 0 }, tracks)).toBeNull();
  });
});