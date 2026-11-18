import { describe, it, expect } from "vitest";
import { ShockwavePool, shockRadius, shockOpacity } from "./shockwave";

describe("ShockwavePool", () => {
  it("trigger activates a wave", () => {
    const pool = new ShockwavePool(2, 1);
    pool.trigger();
    expect(pool.waves[0].active).toBe(true);
    expect(pool.waves[1].active).toBe(false);
  });

  it("a wave finishes after its duration", () => {
    const pool = new ShockwavePool(2, 1);
    pool.trigger();
    pool.update(0.6);
    expect(pool.waves[0].active).toBe(true);
    pool.update(0.5);
    expect(pool.waves[0].active).toBe(false);
  });

  it("reuses the oldest wave when the pool is full", () => {
    const pool = new ShockwavePool(2, 1);
    pool.trigger();
    pool.update(0.5);
    pool.trigger();
    pool.trigger(); // wraps around and overwrites wave 0
    expect(pool.waves[0].t).toBe(0);
    expect(pool.waves[0].active).toBe(true);
  });
});

describe("shock curves", () => {
  it("radius grows from start to end and never shrinks", () => {
    expect(shockRadius(0)).toBeCloseTo(1.5);
    expect(shockRadius(1)).toBeCloseTo(9);
    expect(shockRadius(0.5)).toBeGreaterThan(shockRadius(0.25));
  });

  it("opacity fades from its peak to zero", () => {
    expect(shockOpacity(0)).toBeCloseTo(0.6);
    expect(shockOpacity(1)).toBe(0);
  });
});