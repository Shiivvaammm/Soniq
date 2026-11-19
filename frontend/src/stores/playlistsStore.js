import { create } from "zustand";
import * as api from "../api/libraryApi";
import { useAuthStore } from "./authStore";

export const usePlaylistsStore = create((set) => ({
  playlists: [],
  status: "idle", // idle | loading | ready | error

  load: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return;
    set({ status: "loading" });
    try {
      const playlists = await api.fetchPlaylists();
      if (useAuthStore.getState().user?.id !== userId) return;
      set({ playlists, status: "ready" });
    } catch {
      if (useAuthStore.getState().user?.id === userId) set({ status: "error" });
    }
  },

  create: async (data) => {
    const playlist = await api.createPlaylist(data); // errors propagate to the caller's form
    set((s) => ({ playlists: [playlist, ...s.playlists] }));
    return playlist;
  },

  replace: (playlist) =>
    set((s) => ({ playlists: s.playlists.map((p) => (p.id === playlist.id ? playlist : p)) })),

  remove: (id) => set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),

  clear: () => set({ playlists: [], status: "idle" }),
}));