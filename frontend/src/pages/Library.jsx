import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Globe, Lock, Plus, ListMusic, Heart, Clock } from "lucide-react";
import { fetchHistory } from "../api/libraryApi";
import { useAuthStore } from "../stores/authStore";
import { useFavouritesStore } from "../stores/favouritesStore";
import { usePlaylistsStore } from "../stores/playlistsStore";
import { messageFrom } from "../utils/errors";
import TrackGrid from "../components/TrackGrid";
import { ErrorState, Loading, TrackGridSkeleton } from "../components/States";

function Section({ title, icon: Icon, count, children }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-lg tracking-wider">
          {Icon && <Icon size={18} className="text-neon" />}
          {title}
        </h3>
        {typeof count === "number" && (
          <span className="text-xs text-mute">{count}</span>
        )}
      </div>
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
  const [tab, setTab] = useState("all"); // "all" | "playlists" | "favourites" | "history"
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

  const tabBtn = (key, label) => (
    <button
      key={key}
      onClick={() => setTab(key)}
      className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
        tab === key
          ? "border-neon/60 bg-neon/10 text-neon shadow-[0_0_12px_rgba(0,229,255,0.15)]"
          : "border-edge bg-panel/60 text-mute hover:border-neon/30 hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-magenta">Personal Collection</p>
          <h2 className="mt-1 font-display text-2xl tracking-wider md:text-3xl">Your Library</h2>
          <p className="mt-1 text-sm text-mute">
            Signed in as <span className="text-ink">{user?.username}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          <div className="rounded-xl border border-edge bg-void/60 px-4 py-2.5">
            <p className="text-mute">Playlists</p>
            <p className="mt-0.5 font-display text-lg text-neon">{playlists.length}</p>
          </div>
          <div className="rounded-xl border border-edge bg-void/60 px-4 py-2.5">
            <p className="text-mute">Favourites</p>
            <p className="mt-0.5 font-display text-lg text-magenta">{favourites.length}</p>
          </div>
          <div className="rounded-xl border border-edge bg-void/60 px-4 py-2.5">
            <p className="text-mute">Recent</p>
            <p className="mt-0.5 font-display text-lg text-ink">{history.tracks.length}</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabBtn("all", "All")}
        {tabBtn("playlists", `Playlists (${playlists.length})`)}
        {tabBtn("favourites", `Favourites (${favourites.length})`)}
        {tabBtn("history", `Recently Played (${history.tracks.length})`)}
      </div>

      {/* Playlists */}
      {(tab === "all" || tab === "playlists") && (
        <Section title="Your Playlists" icon={ListMusic} count={playlists.length}>
          <form onSubmit={onCreate} className="glass-panel flex max-w-lg gap-2 rounded-xl p-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New playlist name…"
              aria-label="New playlist name"
              maxLength={100}
              className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-sm outline-none placeholder:text-mute"
            />
            <button
              type="submit"
              disabled={creating || !name.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-neon px-4 py-2 text-sm font-medium text-void transition hover:brightness-110 disabled:opacity-50"
            >
              <Plus size={16} />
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
            <p className="text-sm text-mute">No playlists yet. Create your first one above.</p>
          )}
          {playlists.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {playlists.map((p) => (
                <li key={p.id}>
                  <Link
                    to={`/playlist/${p.id}`}
                    className="glass-panel group flex items-center gap-3.5 rounded-xl p-4 transition hover:-translate-y-0.5 hover:border-neon/60"
                  >
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-edge bg-void/70 text-neon transition group-hover:border-neon/40">
                      <ListMusic size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink group-hover:text-neon">
                        {p.name}
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-xs text-mute">
                        {p.is_public ? <Globe size={12} /> : <Lock size={12} />}
                        {p.is_public ? "Public" : "Private"} · {p.track_count}{" "}
                        {p.track_count === 1 ? "track" : "tracks"}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      {/* Favourites */}
      {(tab === "all" || tab === "favourites") && (
        <Section title="Favourites" icon={Heart} count={favourites.length}>
          {favouriteStatus === "loading" && <TrackGridSkeleton count={5} />}
          {favouriteStatus === "error" && (
            <div className="space-y-2">
              <ErrorState message="Couldn't load your favourites." />
              <button onClick={loadFavourites} className="text-sm text-neon hover:underline">
                Try again
              </button>
            </div>
          )}
          {favouriteStatus === "ready" && favourites.length === 0 && (
            <p className="text-sm text-mute">
              Nothing here yet. Tap the heart on any track to save it.
            </p>
          )}
          {favourites.length > 0 && <TrackGrid tracks={favourites} />}
        </Section>
      )}

      {/* Recently Played */}
      {(tab === "all" || tab === "history") && (
        <Section title="Recently Played" icon={Clock} count={history.tracks.length}>
          {history.status === "loading" && <TrackGridSkeleton count={5} />}
          {history.status === "error" && <ErrorState message="Couldn't load your history." />}
          {history.status === "ready" && history.tracks.length === 0 && (
            <p className="text-sm text-mute">Tracks you listen to will show up here.</p>
          )}
          {history.tracks.length > 0 && <TrackGrid tracks={history.tracks} />}
        </Section>
      )}
    </div>
  );
}