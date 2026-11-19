import { Heart } from "lucide-react";
import { useAuthStore } from "../stores/authStore";
import { useFavouritesStore } from "../stores/favouritesStore";
import { useToastStore } from "../stores/toastStore";
import { useUiStore } from "../stores/uiStore";

export default function HeartButton({ track, size = 16, className = "" }) {
  const authenticated = useAuthStore((s) => s.status === "authenticated");
  const active = useFavouritesStore((s) => Boolean(s.ids[track.id]));
  const openLoginPrompt = useUiStore((s) => s.openLoginPrompt);

  const onClick = async () => {
    if (!authenticated) return openLoginPrompt();
    const ok = await useFavouritesStore.getState().toggle(track);
    if (ok === false) {
      useToastStore.getState().push("Couldn't update your favourites. Please try again.");
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={
        active ? `Remove ${track.title} from favourites` : `Add ${track.title} to favourites`
      }
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-void/70 transition hover:text-neon ${
        active ? "text-magenta" : "text-ink"
      } ${className}`}
    >
      <Heart size={size} fill={active ? "currentColor" : "none"} />
    </button>
  );
}