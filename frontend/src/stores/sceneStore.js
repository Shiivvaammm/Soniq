import { create } from "zustand";

// localStorage can throw (private mode, blocked storage), so always guard it.
const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
};

const matches = (query) =>
  typeof window !== "undefined" && !!window.matchMedia?.(query).matches;

function initialQuality() {
  const saved = read("soniq:quality");
  if (saved === "high" || saved === "low") return saved;
  // Touch devices usually have weaker GPUs, so start them on Low.
  return matches("(pointer: coarse)") ? "low" : "high";
}

function initialReduceMotion() {
  const saved = read("soniq:reduceMotion");
  if (saved === "true" || saved === "false") return saved === "true";
  return matches("(prefers-reduced-motion: reduce)");
}

export const useSceneStore = create((set, get) => ({
  quality: initialQuality(),
  reduceMotion: initialReduceMotion(),
  preset: "overview",
  presetNonce: 0, // bumps on every click so choosing the same view again re-triggers it

  selectPreset: (id) => set((s) => ({ preset: id, presetNonce: s.presetNonce + 1 })),

  toggleQuality: () => {
    const next = get().quality === "high" ? "low" : "high";
    write("soniq:quality", next);
    set({ quality: next });
  },

  toggleReduceMotion: () => {
    const next = !get().reduceMotion;
    write("soniq:reduceMotion", String(next));
    set({ reduceMotion: next });
  },
}));