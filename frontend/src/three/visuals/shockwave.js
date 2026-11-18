// A small pool of expanding rings. Each beat reuses the oldest ring.
export class ShockwavePool {
  constructor(size = 4, duration = 1.6) {
    this.duration = duration; // seconds for a ring to expand and fade
    this.waves = Array.from({ length: size }, () => ({ active: false, t: 0 }));
    this.next = 0;
  }

  trigger() {
    const w = this.waves[this.next];
    w.active = true;
    w.t = 0;
    this.next = (this.next + 1) % this.waves.length;
  }

  update(dt) {
    for (const w of this.waves) {
      if (!w.active) continue;
      w.t += dt / this.duration;
      if (w.t >= 1) {
        w.t = 1;
        w.active = false;
      }
    }
  }
}

// Fast expansion that eases out (t: 0..1)
export function shockRadius(t, from = 1.5, to = 9) {
  const eased = 1 - Math.pow(1 - t, 3);
  return from + (to - from) * eased;
}

export function shockOpacity(t) {
  return Math.pow(1 - t, 2) * 0.6;
}