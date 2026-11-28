import { readVolume } from "./volumeStorage";

export const audio = new Audio();

// Required so AnalyserNode receives real data (instead of silence).
audio.crossOrigin = "anonymous";
audio.preload = "metadata";
audio.volume = readVolume(); // the level you left it at last time