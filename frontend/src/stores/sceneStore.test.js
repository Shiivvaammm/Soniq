import { describe, it, expect } from "vitest";
import { useSceneStore } from "./sceneStore";

describe("sceneStore", () => {
  it("selectPreset sets the preset and bumps the nonce, even for the same preset", () => {
    const { selectPreset } = useSceneStore.getState();

    selectPreset("top");
    const first = useSceneStore.getState();
    expect(first.preset).toBe("top");

    selectPreset("top");
    expect(useSceneStore.getState().presetNonce).toBe(first.presetNonce + 1);
  });

  it("toggleQuality flips between high and low", () => {
    const before = useSceneStore.getState().quality;
    useSceneStore.getState().toggleQuality();
    expect(useSceneStore.getState().quality).toBe(before === "high" ? "low" : "high");
    useSceneStore.getState().toggleQuality();
    expect(useSceneStore.getState().quality).toBe(before);
  });

  it("toggleReduceMotion flips the flag", () => {
    const before = useSceneStore.getState().reduceMotion;
    useSceneStore.getState().toggleReduceMotion();
    expect(useSceneStore.getState().reduceMotion).toBe(!before);
  });
});