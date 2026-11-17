import { describe, it, expect } from "vitest";
import { filterTracks, getGenres } from "./search";

const tracks = [
  { id: 1, title: "Neon Drive", artist: "Aria", album: "Night", genre: "Electronic" },
  { id: 2, title: "Slow Tide", artist: "Bo", album: "Shore", genre: "Ambient" },
  { id: 3, title: "Pulse", artist: "Aria", album: "Night", genre: "Electronic" },
];

describe("filterTracks", () => {
  it("returns nothing for an empty or whitespace query", () => {
    expect(filterTracks(tracks, "")).toEqual([]);
    expect(filterTracks(tracks, "   ")).toEqual([]);
  });

  it("matches title, artist and genre case-insensitively", () => {
    expect(filterTracks(tracks, "NEON").map((t) => t.id)).toEqual([1]);
    expect(filterTracks(tracks, "aria").map((t) => t.id)).toEqual([1, 3]);
    expect(filterTracks(tracks, "ambient").map((t) => t.id)).toEqual([2]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(filterTracks(tracks, "zzz")).toEqual([]);
  });
});

describe("getGenres", () => {
  it("returns unique, sorted genres", () => {
    expect(getGenres(tracks)).toEqual(["Ambient", "Electronic"]);
  });
});