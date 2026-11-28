import { describe, it, expect } from "vitest";
import { DEFAULT_VOLUME, parseVolume } from "./volumeStorage";

describe("parseVolume", () => {
  it("accepts a valid saved level", () => {
    expect(parseVolume("0.35")).toBe(0.35);
    expect(parseVolume("0")).toBe(0);
  });

  it("falls back to the default for missing or garbage values", () => {
    expect(parseVolume(null)).toBe(DEFAULT_VOLUME);
    expect(parseVolume("loud")).toBe(DEFAULT_VOLUME);
  });

  it("falls back to the default for out-of-range numbers", () => {
    expect(parseVolume("7")).toBe(DEFAULT_VOLUME);
    expect(parseVolume("-1")).toBe(DEFAULT_VOLUME);
  });
});