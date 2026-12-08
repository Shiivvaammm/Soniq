import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Disc3, Play } from "lucide-react";
import { fetchAlbum } from "../api/tracksApi";
import { usePlayerStore } from "../stores/playerStore";
import TrackRow from "../components/TrackRow";
import { EmptyState, Loading } from "../components/States";
import ShareButton from "../components/ShareButton";

export default function AlbumDetail() {
  const { id } = useParams();
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const [state, setState] = useState({ status: "loading", album: null });

  useEffect(() => {
    let cancelled = false;
    fetchAlbum(id)
      .then((album) => !cancelled && setState({ status: "ready", album }))
      .catch(() => !cancelled && setState({ status: "error", album: null }));
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state.status === "loading") return <Loading label="Loading album" />;
  if (state.status === "error") {
    return (
      <EmptyState title="Album not found">
        <Link to="/" className="text-neon hover:underline">
          Back to Home
        </Link>
      </EmptyState>
    );
  }

  const album = state.album;
  const cover = album.tracks[0]?.cover || "/placeholder-cover.svg";

  return (
    <div className="space-y-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-mute hover:text-neon">
        <ArrowLeft size={16} /> Back
      </Link>

      <header className="glass-panel flex flex-col justify-between gap-6 rounded-2xl p-6 md:flex-row md:items-center">
        <div className="flex items-center gap-5">
          <img
            src={cover}
            alt=""
            className="h-24 w-24 shrink-0 rounded-xl border border-edge object-cover"
          />
          <div className="min-w-0 space-y-1">
            <p className="text-xs uppercase tracking-[0.25em] text-neon">Album</p>
            <h2 className="truncate font-display text-2xl tracking-wider md:text-3xl">
              {album.title}
            </h2>
            <p className="text-sm text-mute">
              <Link to={`/artist/${album.artist.id}`} className="text-ink hover:text-neon hover:underline">
                {album.artist.name}
              </Link>
              {album.release_year ? ` · ${album.release_year}` : ""}
              {` · ${album.tracks.length} ${album.tracks.length === 1 ? "track" : "tracks"}`}
            </p>
          </div>
        </div>

        <button
          onClick={() => album.tracks.length > 0 && setQueueAndPlay(album.tracks, 0)}
          disabled={album.tracks.length === 0}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-neon px-6 py-2.5 text-sm font-medium text-void shadow-[0_0_18px_var(--color-neon)] transition hover:brightness-110 disabled:opacity-50"
        >
          <Play size={17} className="translate-x-0.5" /> Play album
        </button>
        <ShareButton 
          title={album.title} 
          label="Share" 
          size={16} 
        />
      </header>

      {album.tracks.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-mute">
          <Disc3 size={24} className="mx-auto mb-2 text-neon/70" />
          No published tracks in this album yet.
        </div>
      ) : (
        <ul className="glass-panel divide-y divide-edge overflow-hidden rounded-2xl">
          {album.tracks.map((t, i) => (
            <TrackRow key={t.id} track={t} queue={album.tracks} index={i} />
          ))}
        </ul>
      )}
    </div>
  );
}