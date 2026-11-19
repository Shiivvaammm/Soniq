import { ListPlus } from "lucide-react";
import { useAuthStore } from "../stores/authStore";
import { useUiStore } from "../stores/uiStore";

export default function AddToPlaylistButton({ track, size = 16, className = "" }) {
  const authenticated = useAuthStore((s) => s.status === "authenticated");
  const openLoginPrompt = useUiStore((s) => s.openLoginPrompt);
  const openAddToPlaylist = useUiStore((s) => s.openAddToPlaylist);

  return (
    <button
      type="button"
      onClick={() => (authenticated ? openAddToPlaylist(track) : openLoginPrompt())}
      aria-label={`Add ${track.title} to a playlist`}
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-void/70 text-ink transition hover:text-neon ${className}`}
    >
      <ListPlus size={size} />
    </button>
  );
}