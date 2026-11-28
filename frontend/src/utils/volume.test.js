import { describe, it, expect } from "vitest";
import { stepVolume, volumeLevel } from "./volume";

describe("stepVolume", () => {
  it("adds the step", () => {
    expect(stepVolume(0.5, 0.05)).toBe(0.55);
  });

  it("never goes above 1 or below 0", () => {
    expect(stepVolume(0.98, 0.05)).toBe(1);
    expect(stepVolume(0.02, -0.05)).toBe(0);
  });

  it("rounds away floating-point drift", () => {
    expect(stepVolume(0.1, 0.05)).toBe(0.15);
  });
});

describe("volumeLevel", () => {
  it.each([
    [0, "muted"],
    [0.3, "low"],
    [0.8, "high"],
  ])("%s is %s", (value, expected) => {
    expect(volumeLevel(value)).toBe(expected);
  });
});