import { refreshSession, setSessionExpiredHandler } from "../api/client";
import { useAuthStore } from "./authStore";
import { useFavouritesStore } from "./favouritesStore";
import { startListening } from "./listening";
import { startPersistence } from "./persistence";
import { usePlayerStore } from "./playerStore";
import { usePlaylistsStore } from "./playlistsStore";

const REFRESH_EVERY_MS = 10 * 60 * 1000; // access cookie lives 15 minutes
let started = false;

export function startSession() {
  if (started) return;
  started = true;

  // The API client reports "the server refused to refresh" here.
  setSessionExpiredHandler(() => useAuthStore.getState().expireSession());

  // When a user appears, load their library. When one disappears (logout,
  // expiry, deleted account), stop the music and wipe everything of theirs.
  useAuthStore.subscribe((state, previous) => {
    if (!previous.user && state.user) {
      useFavouritesStore.getState().load();
      usePlaylistsStore.getState().load();
    }
    if (previous.user && !state.user) {
      usePlayerStore.getState().stop();
      useFavouritesStore.getState().clear();
      usePlaylistsStore.getState().clear();
    }
  });

  startPersistence();
  startListening();

  // The <audio> element can't refresh cookies itself, so keep them fresh while
  // the app is open, and when the tab comes back (timers pause in sleeping tabs).
  const keepFresh = async () => {
    if (useAuthStore.getState().status !== "authenticated") return;
    const ok = await refreshSession();
    if (ok === false) useAuthStore.getState().expireSession();
  };
  setInterval(keepFresh, REFRESH_EVERY_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") keepFresh();
  });

  // Ask the server who we are.
  useAuthStore.getState().checkSession();
}