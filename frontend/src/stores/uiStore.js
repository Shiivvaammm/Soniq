import { create } from "zustand";

export const useUiStore = create((set) => ({
  queueOpen: false,
  toggleQueue: () => set((s) => ({ queueOpen: !s.queueOpen })),
  closeQueue: () => set({ queueOpen: false }),

  loginPromptOpen: false,
  openLoginPrompt: () => set({ loginPromptOpen: true }),
  closeLoginPrompt: () => set({ loginPromptOpen: false }),

  // The track currently being added to a playlist (null = dialog closed).
  playlistTrack: null,
  openAddToPlaylist: (track) => set({ playlistTrack: track }),
  closeAddToPlaylist: () => set({ playlistTrack: null }),
}));