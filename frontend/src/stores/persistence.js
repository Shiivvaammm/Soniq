import { fetchTracks } from "../api/tracksApi";
import {
  buildSnapshot,
  clearSaved,
  parseSnapshot,
  readSaved,
  resolveSnapshot,
  writeSaved,
} from "../audio/queueStorage";
import { useAuthStore } from "./authStore";
import { usePlayerStore } from "./playerStore";

const SAVE_EVERY_MS = 5000;

export function startPersistence() {
  // Saving is switched off until the restore attempt finishes. Otherwise the
  // empty queue at page load would overwrite the saved one before we read it.
  let ready = false;

  const save = () => {
    const userId = useAuthStore.getState().user?.id;
    if (!ready || !userId) return;
    const { queue, currentIndex, currentTime } = usePlayerStore.getState();
    writeSaved(buildSnapshot(userId, { queue, currentIndex, currentTime }));
  };

  const restore = async (userId) => {
    try {
      const saved = parseSnapshot(readSaved(), userId);
      if (saved && usePlayerStore.getState().queue.length === 0) {
        const tracks = await fetchTracks();
        if (useAuthStore.getState().user?.id !== userId) return;
        const resolved = resolveSnapshot(saved, tracks);
        if (resolved && usePlayerStore.getState().queue.length === 0) {
          usePlayerStore.getState().restore(resolved.queue, resolved.index, resolved.time);
        }
      }
    } catch {
      /* a failed restore just means we start with an empty player */
    } finally {
      if (useAuthStore.getState().user?.id === userId) ready = true;
    }
  };

  useAuthStore.subscribe((state, previous) => {
    if (!previous.user && state.user) restore(state.user.id);
    if (previous.user && !state.user) {
      ready = false;
      clearSaved(); // logging out must not leave your queue behind on a shared computer
    }
  });

  // Save when the queue or the current track changes, every few seconds while
  // playing (for the position), and when the tab is hidden or closed.
  usePlayerStore.subscribe((state, previous) => {
    if (state.queue !== previous.queue || state.currentIndex !== previous.currentIndex) save();
  });
  setInterval(() => {
    if (usePlayerStore.getState().isPlaying) save();
  }, SAVE_EVERY_MS);
  window.addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") save();
  });
}