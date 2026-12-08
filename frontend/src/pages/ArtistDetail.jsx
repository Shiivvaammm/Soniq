import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Disc, Play, User } from "lucide-react";
import { fetchArtist } from "../api/tracksApi";
import { usePlayerStore } from "../stores/playerStore";
import TrackGrid from "../components/TrackGrid";
import { EmptyState, ErrorState, Loading } from "../components/States";

export default function ArtistDetail() {
  const { id } = useParams();
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const [state, setState] = useState({ status: "loading", artist: null });

  useEffect(() => {
    let cancelled = false;
    fetchArtist(id)
      .then((artist) => !cancelled && setState({ status: "ready", artist }))
      .catch(() => !cancelled && setState({ status: "error", artist: null }));
    return () => {
      cancelled = true;
    };
  }, [id]);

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
              {artist.tracks.length} {artist.tracks.length === 1 ? "track" : "tracks"} ·{" "}
              {artist.total_plays} total plays
            </p>
            {artist.bio && <p className="pt-1 text-sm text-mute">{artist.bio}</p>}
          </div>
        </div>

        <button
          onClick={() => artist.tracks.length > 0 && setQueueAndPlay(artist.tracks, 0)}
          disabled={artist.tracks.length === 0}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-neon px-6 py-2.5 text-sm font-medium text-void shadow-[0_0_18px_var(--color-neon)] transition hover:brightness-110 disabled:opacity-50"
        >
          <Play size={17} className="translate-x-0.5" /> Play all
        </button>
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