import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Disc, Play, User, UserCheck, UserPlus } from "lucide-react";
import { fetchArtist, followArtist, unfollowArtist } from "../api/tracksApi";
import { useAuthStore } from "../stores/authStore";
import { usePlayerStore } from "../stores/playerStore";
import { useToastStore } from "../stores/toastStore";
import { useUiStore } from "../stores/uiStore";
import { messageFrom } from "../utils/errors";
import TrackGrid from "../components/TrackGrid";
import { EmptyState, ErrorState, Loading } from "../components/States";
import ShareButton from "../components/ShareButton";

export default function ArtistDetail() {
  const { id } = useParams();
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const authStatus = useAuthStore((s) => s.status);
  const openLoginPrompt = useUiStore((s) => s.openLoginPrompt);
  const pushToast = useToastStore((s) => s.push);

  const [state, setState] = useState({ status: "loading", artist: null });
  const [togglingFollow, setTogglingFollow] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchArtist(id)
      .then((artist) => !cancelled && setState({ status: "ready", artist }))
      .catch(() => !cancelled && setState({ status: "error", artist: null }));
    return () => {
      cancelled = true;
    };
  }, [id, authStatus]);

  if (state.status === "loading") return <Loading label="Loading artist" />;
  if (state.status === "error") {
    return (
      <EmptyState title="Artist not found">
        <Link to="/" className="text-neon hover:underline">
          Back to Home
        </Link>
      </EmptyState>
    );
  }

  const artist = state.artist;

  const handleToggleFollow = async () => {
    if (authStatus !== "authenticated") {
      openLoginPrompt();
      return;
    }
    if (togglingFollow) return;
    setTogglingFollow(true);
    try {
      const res = artist.is_following
        ? await unfollowArtist(artist.id)
        : await followArtist(artist.id);
      setState((prev) => ({
        ...prev,
        artist: {
          ...prev.artist,
          is_following: res.following,
          follower_count: res.follower_count,
        },
      }));
      pushToast(res.following ? `Following ${artist.name}` : `Unfollowed ${artist.name}`);
    } catch (err) {
      pushToast(messageFrom(err, "Could not update follow status."));
    } finally {
      setTogglingFollow(false);
    }
  };

  return (
    <div className="space-y-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-mute hover:text-neon">
        <ArrowLeft size={16} /> Back
      </Link>

      <header className="glass-panel flex flex-col justify-between gap-6 rounded-2xl p-6 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-neon/40 bg-gradient-to-br from-neon/20 to-magenta/20 text-neon">
            <User size={28} />
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-xs uppercase tracking-[0.25em] text-magenta">Artist</p>
            <h2 className="truncate font-display text-2xl tracking-wider md:text-3xl">
              {artist.name}
            </h2>
            <p className="text-xs text-mute">
              {artist.follower_count ?? 0}{" "}
              {artist.follower_count === 1 ? "follower" : "followers"} ·{" "}
              {artist.tracks.length} {artist.tracks.length === 1 ? "track" : "tracks"} ·{" "}
              {artist.total_plays} total plays
            </p>
            {artist.bio && <p className="pt-1 text-sm text-mute">{artist.bio}</p>}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <button
            onClick={handleToggleFollow}
            disabled={togglingFollow}
            className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition disabled:opacity-50 ${
              artist.is_following
                ? "border-magenta/50 bg-magenta/10 text-magenta hover:bg-magenta/20"
                : "border-edge bg-void/60 text-ink hover:border-neon/60 hover:text-neon"
            }`}
          >
            {artist.is_following ? <UserCheck size={16} /> : <UserPlus size={16} />}
            {artist.is_following ? "Following" : "Follow"}
          </button>

          <button
            onClick={() => artist.tracks.length > 0 && setQueueAndPlay(artist.tracks, 0)}
            disabled={artist.tracks.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-neon px-6 py-2.5 text-sm font-medium text-void shadow-[0_0_18px_var(--color-neon)] transition hover:brightness-110 disabled:opacity-50"
          >
            <Play size={17} className="translate-x-0.5" /> Play all
          </button>
          <ShareButton 
            title={artist.name} 
            label="Share" 
            size={16} 
          />
        </div>
      </header>

      {artist.albums?.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-lg tracking-wider">Albums</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {artist.albums.map((album) => (
              <Link
                key={album.id}
                to={`/album/${album.id}`}
                className="glass-panel flex items-center gap-3 rounded-xl p-4 transition hover:border-neon/60"
              >
                <Disc size={20} className="shrink-0 text-neon" />
                <span className="truncate font-medium text-ink">{album.title}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h3 className="font-display text-lg tracking-wider">Tracks</h3>
        {artist.tracks.length === 0 ? (
          <ErrorState message="No published tracks for this artist yet." />
        ) : (
          <TrackGrid tracks={artist.tracks} />
        )}
      </section>
    </div>
  );
}