
export const audio = new Audio();

// Send authentication cookies with cross-origin audio requests.
audio.crossOrigin = "use-credentials";

audio.preload = "metadata";
audio.volume = 0.8;
