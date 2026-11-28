const KEY = "soniq:volume";
export const DEFAULT_VOLUME = 0.8;

// Never trust stored data: anything that isn't a number from 0 to 1 is ignored.
export function parseVolume(raw) {
  const v = Number.parseFloat(raw);
  return Number.isFinite(v) && v >= 0 && v <= 1 ? v : DEFAULT_VOLUME;
}

// localStorage can throw (private mode, blocked storage), so always guard it.
export function readVolume() {
  try {
    return parseVolume(localStorage.getItem(KEY));
  } catch {
    return DEFAULT_VOLUME;
  }
}

export function writeVolume(v) {
  try {
    localStorage.setItem(KEY, String(v));
  } catch {
    /* ignore */
  }
}