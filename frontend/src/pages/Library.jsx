import { useAuthStore } from "../stores/authStore";

export default function Library() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="space-y-3">
      <h2 className="font-display text-2xl tracking-wider">Your Library</h2>
      <p className="text-sm text-mute">
        Signed in as <span className="text-ink">{user?.username}</span>
      </p>
      <p className="max-w-lg text-mute">
        Favourites and playlists will appear here in the next stage.
      </p>
    </div>
  );
}