import { create } from "zustand";
import { audio } from "../audio/audioElement";
import { ensureAudioEngine } from "../audio/audioEngine";

export const usePlayerStore = create((set, get) => ({
  queue: [],
  currentIndex: -1,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: audio.volume,

  setQueueAndPlay: (tracks, startIndex = 0) => {
    set({ queue: tracks });
    get().playIndex(startIndex);
  },

  playIndex: (index) => {
    const track = get().queue[index];
    if (!track) return;
    ensureAudioEngine(); // must run inside the user's click
    audio.src = track.audio;
    set({ currentIndex: index, currentTime: 0, duration: 0 });
    audio.play().catch(() => {}); // ignore AbortError when skipping quickly
  },

  togglePlay: () => {
    if (!audio.src) return;
    ensureAudioEngine();
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  },

  next: () => {
    const { currentIndex, queue, playIndex } = get();
    if (currentIndex < queue.length - 1) playIndex(currentIndex + 1);
    else audio.pause(); // end of queue
  },

  previous: () => {
    const { currentIndex, playIndex } = get();
    // Standard behaviour: restart the song if we're >3s in
    if (audio.currentTime > 3 || currentIndex <= 0) audio.currentTime = 0;
    else playIndex(currentIndex - 1);
  },

  seek: (seconds) => {
    audio.currentTime = seconds;
    set({ currentTime: seconds });
  },

  setVolume: (v) => {
    audio.volume = v;
    set({ volume: v });
  },
}));

// Keep the store in sync with what the audio element is REALLY doing.
// The element is the source of truth for playback state.
audio.addEventListener("play", () => usePlayerStore.setState({ isPlaying: true }));
audio.addEventListener("pause", () => usePlayerStore.setState({ isPlaying: false }));
audio.addEventListener("timeupdate", () =>
  usePlayerStore.setState({ currentTime: audio.currentTime })
);
audio.addEventListener("durationchange", () =>
  usePlayerStore.setState({ duration: isFinite(audio.duration) ? audio.duration : 0 })
);
audio.addEventListener("ended", () => usePlayerStore.getState().next());