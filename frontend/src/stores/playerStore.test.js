import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("../audio/audioElement", () => {
  const audio = new EventTarget();
  audio.src = "";
  audio.paused = true;
  audio.currentTime = 0;
  audio.duration = NaN;
  audio.volume = 0.8;
  audio.play = vi.fn(() => {
    audio.paused = false;
    audio.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  audio.pause = vi.fn(() => {
    audio.paused = true;
    audio.dispatchEvent(new Event("pause"));
  });
  audio.removeAttribute = vi.fn(() => {
    audio.src = "";
  });
  audio.load = vi.fn();
  return { audio };
});

import { audio } from "../audio/audioElement";
import { useAuthStore } from "./authStore";
import { usePlayerStore } from "./playerStore";
import { useUiStore } from "./uiStore";

const tracks = [
  { id: 1, title: "A", audio: "/audio/a.mp3" },
  { id: 2, title: "B", audio: "/audio/b.mp3" },
];

beforeEach(() => {
    usePlayerStore.setState({
    queue: [],
    currentIndex: -1,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    error: null,
    shuffle: false,
    repeat: "off",
  });
  // Most tests assume a logged-in listener.
  useAuthStore.setState({
    user: { id: 1, email: "a@b.co", username: "ab", role: "listener" },
    status: "authenticated",
  });
  useUiStore.setState({ loginPromptOpen: false });
  audio.src = "";
  audio.paused = true;
  audio.currentTime = 0;
  vi.clearAllMocks();
});

describe("playerStore", () => {
  it("setQueueAndPlay loads the queue and starts playing", () => {
    usePlayerStore.getState().setQueueAndPlay(tracks, 1);
    const s = usePlayerStore.getState();
    expect(s.currentIndex).toBe(1);
    expect(audio.src).toBe("/audio/b.mp3");
    expect(s.isPlaying).toBe(true);
  });

    it("repeat all wraps from the end of the queue back to index 0", () => {
    usePlayerStore.setState({ repeat: "all" });
    usePlayerStore.getState().setQueueAndPlay(tracks, 1);
    usePlayerStore.getState().next();
    expect(usePlayerStore.getState().currentIndex).toBe(0);
  });

  it("repeat one replays the current track when audio ends", () => {
    usePlayerStore.setState({ repeat: "one" });
    usePlayerStore.getState().setQueueAndPlay(tracks, 0);
    audio.currentTime = 45;
    audio.dispatchEvent(new Event("ended"));
    expect(usePlayerStore.getState().currentIndex).toBe(0);
    expect(audio.currentTime).toBe(0);
  });

  it("toggleShuffle and cycleRepeat update state", () => {
    usePlayerStore.getState().toggleShuffle();
    expect(usePlayerStore.getState().shuffle).toBe(true);
    usePlayerStore.getState().cycleRepeat();
    expect(usePlayerStore.getState().repeat).toBe("all");
    usePlayerStore.getState().cycleRepeat();
    expect(usePlayerStore.getState().repeat).toBe("one");
    usePlayerStore.getState().cycleRepeat();
    expect(usePlayerStore.getState().repeat).toBe("off");
  });

  it("setQueueAndPlay opens the login prompt instead of playing when logged out", () => {
    useAuthStore.setState({ user: null, status: "anonymous" });
    usePlayerStore.getState().setQueueAndPlay(tracks, 0);
    expect(audio.play).not.toHaveBeenCalled();
    expect(usePlayerStore.getState().queue).toEqual([]);
    expect(useUiStore.getState().loginPromptOpen).toBe(true);
  });

  it("togglePlay pauses and resumes", () => {
    usePlayerStore.getState().setQueueAndPlay(tracks, 0);
    usePlayerStore.getState().togglePlay();
    expect(usePlayerStore.getState().isPlaying).toBe(false);
    usePlayerStore.getState().togglePlay();
    expect(usePlayerStore.getState().isPlaying).toBe(true);
  });

  it("togglePlay does nothing when no track is loaded", () => {
    usePlayerStore.getState().togglePlay();
    expect(audio.play).not.toHaveBeenCalled();
  });

  it("next advances through the queue", () => {
    usePlayerStore.getState().setQueueAndPlay(tracks, 0);
    usePlayerStore.getState().next();
    expect(usePlayerStore.getState().currentIndex).toBe(1);
  });

  it("next at the end of the queue pauses instead of wrapping", () => {
    usePlayerStore.getState().setQueueAndPlay(tracks, 1);
    usePlayerStore.getState().next();
    const s = usePlayerStore.getState();
    expect(s.currentIndex).toBe(1);
    expect(s.isPlaying).toBe(false);
  });

  it("previous restarts the track when more than 3s in", () => {
    usePlayerStore.getState().setQueueAndPlay(tracks, 1);
    audio.currentTime = 10;
    usePlayerStore.getState().previous();
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    expect(audio.currentTime).toBe(0);
  });

  it("previous goes to the prior track when within 3s", () => {
    usePlayerStore.getState().setQueueAndPlay(tracks, 1);
    audio.currentTime = 1;
    usePlayerStore.getState().previous();
    expect(usePlayerStore.getState().currentIndex).toBe(0);
  });

  it("setVolume updates the store and the audio element", () => {
    usePlayerStore.getState().setVolume(0.3);
    expect(usePlayerStore.getState().volume).toBe(0.3);
    expect(audio.volume).toBe(0.3);
  });

  it("stop clears the queue and unloads the audio", () => {
    usePlayerStore.getState().setQueueAndPlay(tracks, 0);
    usePlayerStore.getState().stop();
    const s = usePlayerStore.getState();
    expect(s.queue).toEqual([]);
    expect(s.currentIndex).toBe(-1);
    expect(s.isPlaying).toBe(false);
    expect(audio.src).toBe("");
  });
    it("restore loads the queue at a position without starting playback", () => {
    usePlayerStore.getState().restore(tracks, 1, 42);
    const s = usePlayerStore.getState();
    expect(s.queue).toEqual(tracks);
    expect(s.currentIndex).toBe(1);
    expect(s.currentTime).toBe(42);
    expect(s.isPlaying).toBe(false);
    expect(audio.src).toBe("/audio/b.mp3");
    expect(audio.play).not.toHaveBeenCalled();
  });

  it("restore seeks to the saved position once the file's metadata loads", () => {
    usePlayerStore.getState().restore(tracks, 0, 42);
    audio.currentTime = 0;
    audio.dispatchEvent(new Event("loadedmetadata"));
    expect(audio.currentTime).toBe(42);
  });
});
describe("volume", () => {
  beforeEach(() => {
    audio.volume = 0.8;
    usePlayerStore.setState({ volume: 0.8, lastVolume: 0.8 });
  });

  it("toggleMute silences the audio and remembers the level", () => {
    usePlayerStore.getState().setVolume(0.6);
    usePlayerStore.getState().toggleMute();
    const s = usePlayerStore.getState();
    expect(s.volume).toBe(0);
    expect(audio.volume).toBe(0);
    expect(s.lastVolume).toBe(0.6);
  });

  it("toggleMute again restores the previous level", () => {
    usePlayerStore.getState().setVolume(0.6);
    usePlayerStore.getState().toggleMute();
    usePlayerStore.getState().toggleMute();
    expect(usePlayerStore.getState().volume).toBe(0.6);
    expect(audio.volume).toBe(0.6);
  });

  it("unmuting with nothing remembered falls back to 50%", () => {
    usePlayerStore.setState({ volume: 0, lastVolume: 0 });
    usePlayerStore.getState().toggleMute();
    expect(usePlayerStore.getState().volume).toBe(0.5);
  });

  it("dragging the slider to zero keeps the last audible level", () => {
    usePlayerStore.getState().setVolume(0.4);
    usePlayerStore.getState().setVolume(0);
    expect(usePlayerStore.getState().lastVolume).toBe(0.4);
  });
});