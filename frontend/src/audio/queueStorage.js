const KEY = "soniq:player:v1";
const MAX_QUEUE = 500;

// What we save: the user, the track ids, the position in the queue, and whole seconds.
export function buildSnapshot(userId, { queue, currentIndex, currentTime }) {
  if (!userId || queue.length === 0 || currentIndex < 0 || currentIndex >= queue.length) {
    return null;
  }
  return {
    u: userId,
    q: queue.map((t) => t.id),
    i: currentIndex,
    t: Math.max(0, Math.floor(currentTime || 0)),
  };
}

// Never trust stored data: validate its shape, and refuse another user's snapshot.
export function parseSnapshot(raw, userId) {
  try {
    const d = JSON.parse(raw);
    if (!d || d.u !== userId) return null;
    if (!Array.isArray(d.q) || d.q.length === 0 || d.q.length > MAX_QUEUE) return null;
    if (!d.q.every(Number.isInteger)) return null;
    if (!Number.isInteger(d.i) || d.i < 0 || d.i >= d.q.length) return null;
    return { q: d.q, i: d.i, t: Number.isFinite(d.t) && d.t >= 0 ? d.t : 0 };
  } catch {
    return null;
  }
}

// Match saved ids against the live catalogue. Deleted tracks are dropped.
export function resolveSnapshot(snapshot, tracks) {
  const byId = new Map(tracks.map((t) => [t.id, t]));
  const currentId = snapshot.q[snapshot.i];
  if (!byId.has(currentId)) return null;

  const queue = snapshot.q.map((id) => byId.get(id)).filter(Boolean);
  return {
    queue,
    index: queue.findIndex((t) => t.id === currentId),
    time: snapshot.t,
  };
}

// localStorage can throw (private mode, blocked storage), so always guard it.
export function readSaved() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function writeSaved(snapshot) {
  try {
    if (snapshot) localStorage.setItem(KEY, JSON.stringify(snapshot));
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export const clearSaved = () => writeSaved(null);