import { describe, it, expect } from "vitest";
import { PRESETS, PRESET_LIST } from "./cameraPresets";

describe("cameraPresets", () => {
  it("every preset has a label and 3-number position and target", () => {
    for (const p of Object.values(PRESETS)) {
      expect(typeof p.label).toBe("string");
      expect(p.position).toHaveLength(3);
      expect(p.target).toHaveLength(3);
      expect([...p.position, ...p.target].every(Number.isFinite)).toBe(true);
    }
  });

  it("PRESET_LIST covers every preset", () => {
    expect(PRESET_LIST.map((p) => p.id).sort()).toEqual(Object.keys(PRESETS).sort());
  });
});