import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Disc3 } from "lucide-react";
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
      className="fixed inset-0 z-40 grid place-items-center bg-void/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel relative w-full max-w-sm space-y-5 overflow-hidden rounded-2xl p-6 shadow-[0_0_40px_rgba(0,0,0,0.75)]"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-neon via-magenta to-neon opacity-80"
        />
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-neon/40 bg-neon/10 text-neon">
            <Disc3 size={20} />
          </div>
          <h2 id="login-prompt-title" className="font-display text-lg tracking-wider">
            Log in to continue
          </h2>
        </div>

        <p className="text-sm leading-relaxed text-mute">
          Browsing is open to everyone, but playing music, following artists, saving favourites,
          and making playlists needs a free account.
        </p>

        <div className="flex gap-3">
          <Link
            to="/login"
            state={{ from: location }}
            onClick={close}
            className="flex-1 rounded-full bg-neon py-2.5 text-center text-sm font-semibold text-void shadow-[0_0_16px_rgba(0,229,255,0.35)] transition hover:brightness-110"
          >
            Log in
          </Link>
          <Link
            to="/register"
            state={{ from: location }}
            onClick={close}
            className="flex-1 rounded-full border border-edge bg-void/60 py-2.5 text-center text-sm transition hover:border-neon/60 hover:text-neon"
          >
            Create account
          </Link>
        </div>

        <button onClick={close} className="w-full text-xs text-mute transition hover:text-ink">
          Not now
        </button>
      </div>
    </div>
  );
}