import { Play, Pause, ArrowLeft, ExternalLink } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useTracks } from "../hooks/useTracks";
import { usePlayerStore } from "../stores/playerStore";
import { formatTime } from "../utils/formatTime";

import { Loading, ErrorState, EmptyState } from "../components/States";
import SceneViewport from "../components/SceneViewport";
import HeartButton from "../components/HeartButton";
import AddToPlaylistButton from "../components/AddToPlaylistButton";

import ShareButton from "../components/ShareButton";

export default function TrackDetail() {
  const { id } = useParams();
  const { tracks, loading, error } = useTracks();

  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const navigate = useNavigate();
  const prevCurrentIdRef = useRef(currentId);

  useEffect(() => {
    const prevId = prevCurrentIdRef.current;
    prevCurrentIdRef.current = currentId;

    if (currentId && currentId !== prevId && String(currentId) !== id) {
     navigate(`/track/${currentId}`, { replace: true });
   }
  }, [currentId, id, navigate]);

  if (loading) return <Loading label="Loading track" />;
  if (error) return <ErrorState message={error} />;

  const index = tracks.findIndex((t) => String(t.id) === id);
  const track = tracks[index];

  if (!track) {
    return (
      <EmptyState title="Track not found">
        <Link to="/" className="text-neon hover:underline">
          Back to Home
        </Link>
      </EmptyState>
    );
  }

  const active = currentId === track.id;
  const showPause = active && isPlaying;

  const handlePlay = () => (active ? togglePlay() : setQueueAndPlay(tracks, index));

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm text-mute transition hover:text-neon"
      >
        <ArrowLeft size={16} />
        Back
      </Link>

      <SceneViewport track={track} />

      <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate font-display text-xl tracking-wide text-ink md:text-2xl">
              {track.title}
            </h2>
            {track.genre && (
              <span className="rounded-full border border-neon/30 bg-neon/10 px-2.5 py-0.5 text-xs text-neon">
                {track.genre}
              </span>
            )}
          </div>

          <p className="text-sm text-mute">
            {track.artistId ? (
              <Link to={`/artist/${track.artistId}`} className="hover:text-neon hover:underline">
                {track.artist}
              </Link>
            ) : (
              track.artist
            )}
            {track.album && (
              <>
                {" · "}
                {track.albumId ? (
                  <Link to={`/album/${track.albumId}`} className="hover:text-neon hover:underline">
                    {track.album}
                  </Link>
                ) : (
                  track.album
                )}
              </>
            )}
            {track.duration ? ` · ${formatTime(track.duration)}` : ""}
          </p>

        </div>

        <div className="flex shrink-0 items-center gap-3">
          <HeartButton track={track} size={20} className="border border-edge" />
          <AddToPlaylistButton track={track} size={20} className="border border-edge" />
          <ShareButton
            title={`${track.title} — ${track.artist}`}
            text={`Listen to "${track.title}" by ${track.artist} on SONIQ`}
            size={20}
          />
          <button
            onClick={handlePlay}
            className="inline-flex items-center gap-2 rounded-full bg-neon px-6 py-2.5 font-medium text-void shadow-[0_0_18px_var(--color-neon)] transition hover:brightness-110"
          >
            {showPause ? <Pause size={18} /> : <Play size={18} className="translate-x-0.5" />}
            {showPause ? "Pause" : "Play"}
          </button>
        </div>
      </div>

      <div className="glass-panel space-y-3 rounded-xl p-4 text-sm">
        {track.description && (
          <p className="leading-relaxed text-ink/90">{track.description}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-edge/60 pt-3 first:border-t-0 first:pt-0">
          <div className="flex flex-wrap items-center gap-4 text-mute">
            <span>
              Licence: <span className="text-ink">{track.license || "Not specified"}</span>
            </span>
            <span>
              Plays: <span className="text-ink tabular-nums">{track.playCount}</span>
            </span>
          </div>

          {track.sourceUrl && (
            <a
              href={track.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-neon hover:underline"
            >
              Source
              <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}