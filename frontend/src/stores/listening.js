import { audio } from "../audio/audioElement";
import { ListenTracker } from "../audio/listenTracker";
import { recordPlay } from "../api/libraryApi";
import { useAuthStore } from "./authStore";
import { usePlayerStore } from "./playerStore";

const currentTrackId = () => {
  const { queue, currentIndex } = usePlayerStore.getState();
  return queue[currentIndex]?.id ?? null;
};

export function startListening() {
  const tracker = new ListenTracker();
  tracker.reset(currentTrackId());

  // A different track loaded: start a fresh listen.
  usePlayerStore.subscribe((state, previous) => {
    const id = state.queue[state.currentIndex]?.id ?? null;
    const previousId = previous.queue[previous.currentIndex]?.id ?? null;
    if (id !== previousId) tracker.reset(id);
  });

  audio.addEventListener("timeupdate", () => {
    if (audio.paused) return;
    if (!tracker.tick(audio.currentTime, audio.duration)) return;
    if (useAuthStore.getState().status !== "authenticated") return;
    // Best-effort: a failed report must never interrupt the music.
    recordPlay(tracker.trackId).catch(() => {});
  });

  audio.addEventListener("pause", () => tracker.interrupt());
  audio.addEventListener("seeking", () => tracker.interrupt());
  // Listening to the same track again after it ends counts as a new listen.
  audio.addEventListener("ended", () => tracker.reset(currentTrackId()));
}