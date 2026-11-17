// A single <audio> element for the whole app.
// In Stage 3 we will connect this SAME element to the Web Audio API,
// so it must exist exactly once.
export const audio = new Audio();

// Required later so AnalyserNode receives real data (instead of silence)
// when audio is served from our FastAPI server on another origin.
audio.crossOrigin = "anonymous";
audio.preload = "metadata";
audio.volume = 0.8;