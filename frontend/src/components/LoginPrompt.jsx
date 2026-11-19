import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useUiStore } from "../stores/uiStore";

export default function LoginPrompt() {
  const open = useUiStore((s) => s.loginPromptOpen);
  const close = useUiStore((s) => s.closeLoginPrompt);
  const location = useLocation();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-prompt-title"
      onClick={close}
      className="fixed inset-0 z-30 grid place-items-center bg-void/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm space-y-4 rounded-xl border border-edge bg-panel p-6"
      >
        <h2 id="login-prompt-title" className="font-display text-xl tracking-wider">
          Log in to continue
        </h2>
        <p className="text-sm text-mute">
          Browsing is open to everyone, but playing music, saving favourites and making
          playlists needs a free account.
        </p>
        <div className="flex gap-3">
          <Link
            to="/login"
            state={{ from: location }}
            onClick={close}
            className="flex-1 rounded-full bg-neon py-2 text-center text-sm font-medium text-void"
          >
            Log in 
          </Link>
          <Link
            to="/register"
            state={{ from: location }}
            onClick={close}
            className="flex-1 rounded-full border border-edge py-2 text-center text-sm hover:border-neon"
          >
            Create account
          </Link>
        </div>
        <button onClick={close} className="w-full text-xs text-mute hover:text-ink">
          Not now
        </button>
      </div>
    </div>
  );
}