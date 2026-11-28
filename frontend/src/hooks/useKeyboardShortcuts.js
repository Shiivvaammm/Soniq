import { useEffect } from "react";
import { usePlayerStore } from "../stores/playerStore";

// Don't hijack keys while the user is typing or focused on an interactive control.
const IGNORED = "input, textarea, select, button, a, [contenteditable='true']";

export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest(IGNORED)) return;

      const s = usePlayerStore.getState(); // read fresh state, no re-renders

      switch (e.code) {
        case "Space":
          e.preventDefault(); // stop the page from scrolling
          s.togglePlay();
          break;
        case "ArrowRight":
          if (!s.duration) return;
          e.preventDefault();
          s.seek(Math.min(s.currentTime + 5, s.duration));
          break;
        case "ArrowLeft":
          if (!s.duration) return;
          e.preventDefault();
          s.seek(Math.max(s.currentTime - 5, 0));
          break;
        case "ArrowUp":
          e.preventDefault();
          s.setVolume(Math.min(s.volume + 0.05, 1));
          break;
        case "ArrowDown":
          e.preventDefault();
          s.setVolume(Math.max(s.volume - 0.05, 0));
          break;
        case "KeyN":
          s.next();
          break;
        case "KeyP":
          s.previous();
          break;
        case "KeyM":
          s.toggleMute();
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}