import { create } from "zustand";
import { audio } from "../audio/audioElement";
import { ensureAudioEngine } from "../audio/audioEngine"; // (Stage 3) delete if you haven't done Stage 3
import { useAuthStore } from "./authStore";
import { useUiStore } from "./uiStore";
import { writeVolume } from "../audio/volumeStorage";

export const usePlayerStore = create((set, get) => ({
  queue: [],
  currentIndex: -1,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: audio.volume,
  lastVolume: audio.volume > 0 ? audio.volume : 0.8, // the level to return to when unmuting
  error: null,
  shuffle: false,
  repeat: "off",//"off" | "all" | "one"

  setQueueAndPlay: (tracks, startIndex = 0) => {
    // A friendly prompt instead of a failed request. This is NOT the security
    // check: the server answers 401 to any stream request without a session.
    if (useAuthStore.getState().status !== "authenticated") {
      useUiStore.getState().openLoginPrompt();
      return;
    }
    set({ queue: tracks });
    get().playIndex(startIndex);
  },

  shuffle: false,
  repeat: "off", // "off" | "all" | "one"

  toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),

  cycleRepeat: () =>
    set((s) => ({
      repeat: s.repeat === "off" ? "all" : s.repeat === "all" ? "one" : "off",
    })),

  playIndex: (index) => {
    const track = get().queue[index];
    if (!track) return;
    ensureAudioEngine(); // (Stage 3) delete if you haven't done Stage 3. Must run inside the user's click
    audio.src = track.audio;
    set({ currentIndex: index, currentTime: 0, duration: 0, error: null });
    audio.play().catch(() => {}); // ignore AbortError when skipping quickly
  },

  togglePlay: () => {
    if (!audio.src) return;
    ensureAudioEngine(); // (Stage 3) delete if you haven't done Stage 3
    if (audio.paused) {
      if (audio.error) {
        // The last request failed (e.g. an expired cookie). Reload the file,
        // keeping our place in the song.
        const position = audio.currentTime;
        audio.load();
        audio.currentTime = position;
      }
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  },

  next: (fromEnded = false) => {
    const { currentIndex, queue, playIndex, shuffle, repeat } = get();
    if (queue.length === 0) return;

    if (fromEnded && repeat === "one") {
      audio.currentTime = 0;
      set({ currentTime: 0 });
      audio.play().catch(() => {});
      return;
    }

    if (shuffle && queue.length > 1) {
      let nextIdx = currentIndex;
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * queue.length);
      }
      playIndex(nextIdx);
      return;
    }

    if (currentIndex < queue.length - 1) {
     playIndex(currentIndex + 1);
    } else if (repeat === "all") {
      playIndex(0);
   } else {
      audio.pause(); // end of queue
   }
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
    writeVolume(v);
    set((s) => ({ volume: v, lastVolume: v > 0 ? v : s.lastVolume }));
  },

  toggleMute: () => {
    const { volume, lastVolume, setVolume } = get();
    if (volume > 0) {
      setVolume(0); // lastVolume keeps the level we're leaving
    } else {
      setVolume(lastVolume > 0 ? lastVolume : 0.5);
    }
  },

  // Used on logout or when the session dies: silence and unload everything.
  stop: () => {
    set({ queue: [], currentIndex: -1, isPlaying: false, currentTime: 0, duration: 0, error: null });
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  },
    // Puts a saved queue back WITHOUT starting playback (browsers block autoplay anyway).
  restore: (queue, index, time) => {
    const track = queue[index];
    if (!track) return;
    audio.src = track.audio;
    if (time > 0) {
      audio.addEventListener(
        "loadedmetadata",
        () => {
          audio.currentTime = time;
        },
        { once: true }
      );
    }
    set({ queue, currentIndex: index, currentTime: time, duration: 0, error: null });
  },
}));

// Keep the store in sync with what the audio element is REALLY doing.
// The element is the source of truth for playback state.
audio.addEventListener("play", () => usePlayerStore.setState({ isPlaying: true }));
audio.addEventListener("playing", () => usePlayerStore.setState({ error: null }));
audio.addEventListener("pause", () => usePlayerStore.setState({ isPlaying: false }));
audio.addEventListener("timeupdate", () =>
  usePlayerStore.setState({ currentTime: audio.currentTime })
);
audio.addEventListener("durationchange", () =>
  usePlayerStore.setState({ duration: isFinite(audio.duration) ? audio.duration : 0 })
);
audio.addEventListener("ended", () => usePlayerStore.getState().next(true));
audio.addEventListener("error", () => {
  if (usePlayerStore.getState().queue.length === 0) return; // stop() unloading the element
  usePlayerStore.setState({ isPlaying: false, error: "Couldn't play this track." });
  // A 401 on the stream shows up as a media error. Ask the server whether the
  // session is still alive: if not, this logs out (and stops); if so, the
  // message stays and pressing Play retries.
  useAuthStore.getState().checkSession();
});