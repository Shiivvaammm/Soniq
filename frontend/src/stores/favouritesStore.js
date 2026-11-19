import { create } from "zustand";
import * as api from "../api/libraryApi";
import { useAuthStore } from "./authStore";

// Tracks with a request in flight. A second tap on the same heart is ignored,
// so two quick taps can't send contradictory requests.
const pending = new Set();

const withTrack = (state, track) => ({
  tracks: [track, ...state.tracks.filter((t) => t.id !== track.id)],
  ids: { ...state.ids, [track.id]: true },
});

const withoutTrack = (state, trackId) => {
  const { [trackId]: _removed, ...ids } = state.ids;
  return { tracks: state.tracks.filter((t) => t.id !== trackId), ids };
};

export const useFavouritesStore = create((set, get) => ({
  tracks: [], // most recently added first
  ids: {},    // { [trackId]: true } for instant "is this a favourite?" lookups
  status: "idle", // idle | loading | ready | error

  load: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return;
    set({ status: "loading" });
    try {
      const tracks = await api.fetchFavourites();
      // The user may have logged out or switched while this was loading.
      if (useAuthStore.getState().user?.id !== userId) return;
      set({
        tracks,
        ids: Object.fromEntries(tracks.map((t) => [t.id, true])),
        status: "ready",
      });
    } catch {
      if (useAuthStore.getState().user?.id === userId) set({ status: "error" });
    }
  },

  // Returns true (saved), false (failed and rolled back) or null (ignored: already in flight).
  toggle: async (track) => {
    if (pending.has(track.id)) return null;
    pending.add(track.id);

    const adding = !get().ids[track.id];
    set((s) => (adding ? withTrack(s, track) : withoutTrack(s, track.id))); // optimistic

    try {
      await (adding ? api.addFavourite(track.id) : api.removeFavourite(track.id));
      return true;
    } catch {
      // Undo only this track, so other hearts tapped meanwhile are unaffected.
      set((s) => (adding ? withoutTrack(s, track.id) : withTrack(s, track)));
      return false;
    } finally {
      pending.delete(track.id);
    }
  },

  clear: () => set({ tracks: [], ids: {}, status: "idle" }),
}));