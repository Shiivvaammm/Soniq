import { readVolume } from "./volumeStorage";

export const audio = new Audio();

// "use-credentials" sends the HttpOnly session cookie on cross-origin
// Vercel -> Render stream requests AND allows AnalyserNode to read frequency data.
audio.crossOrigin = "use-credentials";
audio.preload = "metadata";
audio.volume = readVolume(); // the level you left it at last time