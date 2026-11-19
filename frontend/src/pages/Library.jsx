import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Globe, Lock } from "lucide-react";
import { fetchHistory } from "../api/libraryApi";
import { useAuthStore } from "../stores/authStore";
import { useFavouritesStore } from "../stores/favouritesStore";
import { usePlaylistsStore } from "../stores/playlistsStore";
import { messageFrom } from "../utils/errors";
import TrackGrid from "../components/TrackGrid";
import { ErrorState, Loading } from "../components/States";

function Section({ title, children }) {
  return (
    <section className="space-y-4">
      <h3 className="font-display text-lg tracking-wider">{title}</h3>
      {children}
    </section>
  );
}

export default function Library() {
  const user = useAuthStore((s) => s.user);

  const { playlists, status: playlistStatus, load: loadPlaylists, create } = usePlaylistsStore();
  const { tracks: favourites, status: favouriteStatus, load: loadFavourites } =
    useFavouritesStore();

  const [history, setHistory] = useState({ status: "loading", tracks: [] });
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchHistory(12)
      .then((tracks) => !cancelled && setHistory({ status: "ready", tracks }))
      .catch(() => !cancelled && setHistory({ status: "error", tracks: [] }));
    return () => {
      cancelled = true;
    };
  }, []);

  const onCreate = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setCreating(true);
    setCreateError("");
    try {
      await create({ name: trimmed });
      setName("");
    } catch (err) {
      setCreateError(messageFrom(err, "Couldn't create the playlist. Please try again."));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-10">
      <div>
        <h2 className="font-display text-2xl tracking-wider">Your Library</h2>
        <p className="text-sm text-mute">
          Signed in as <span className="text-ink">{user?.username}</span>
        </p>
      </div>

      <Section title="Your playlists">
        <form onSubmit={onCreate} className="flex max-w-md gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New playlist name"
            aria-label="New playlist name"
            maxLength={100}
            className="min-w-0 flex-1 rounded-md border border-edge bg-panel px-3 py-2 text-sm outline-none placeholder:text-mute focus:border-neon"
          />
          <button
            type="submit"
            disabled={creating || !name.trim()}
            className="rounded-full bg-neon px-5 py-2 text-sm font-medium text-void disabled:opacity-50"
          >
            Create
          </button>
        </form>
        {createError && <ErrorState message={createError} />}

        {playlistStatus === "loading" && <Loading label="Loading playlists" />}
        {playlistStatus === "error" && (
          <div className="space-y-2">
            <ErrorState message="Couldn't load your playlists." />
            <button onClick={loadPlaylists} className="text-sm text-neon hover:underline">
              Try again
            </button>
          </div>
        )}
        {playlistStatus === "ready" && playlists.length === 0 && (
          <p className="text-mute">No playlists yet. Create your first one above.</p>
        )}
        {playlists.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {playlists.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/playlist/${p.id}`}
                  className="block rounded-lg border border-edge bg-panel p-4 transition hover:border-neon/60"
                >
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="mt-1 flex items-center gap-2 text-xs text-mute">
                    {p.is_public ? <Globe size={12} /> : <Lock size={12} />}
                    {p.is_public ? "Public" : "Private"} · {p.track_count}{" "}
                    {p.track_count === 1 ? "track" : "tracks"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Favourites">
        {favouriteStatus === "loading" && <Loading label="Loading favourites" />}
        {favouriteStatus === "error" && (
          <div className="space-y-2">
            <ErrorState message="Couldn't load your favourites." />
            <button onClick={loadFavourites} className="text-sm text-neon hover:underline">
              Try again
            </button>
          </div>
        )}
        {favouriteStatus === "ready" && favourites.length === 0 && (
          <p className="text-mute">Nothing here yet. Tap the heart on any track to save it.</p>
        )}
        {favourites.length > 0 && <TrackGrid tracks={favourites} />}
      </Section>

      <Section title="Recently played">
        {history.status === "loading" && <Loading label="Loading history" />}
        {history.status === "error" && <ErrorState message="Couldn't load your history." />}
        {history.status === "ready" && history.tracks.length === 0 && (
          <p className="text-mute">Tracks you listen to will show up here.</p>
        )}
        {history.tracks.length > 0 && <TrackGrid tracks={history.tracks} />}
      </Section>
    </div>
  );
}