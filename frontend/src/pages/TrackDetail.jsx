
import { Link, useParams } from "react-router-dom";
import { Play, Pause, ArrowLeft, ExternalLink } from "lucide-react";

import { useTracks } from "../hooks/useTracks";
import { usePlayerStore } from "../stores/playerStore";

import { Loading, ErrorState, EmptyState } from "../components/States";
import SceneViewport from "../components/SceneViewport";
import HeartButton from "../components/HeartButton";
import AddToPlaylistButton from "../components/AddToPlaylistButton";

export default function TrackDetail() {
  const { id } = useParams();

  const { tracks, loading, error } = useTracks();

  const setQueueAndPlay = usePlayerStore(
    (s) => s.setQueueAndPlay
  );
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const currentId = usePlayerStore(
    (s) => s.queue[s.currentIndex]?.id
  );
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  if (loading) {
    return <Loading label="Loading track" />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  const index = tracks.findIndex(
    (t) => String(t.id) === id
  );

  const track = tracks[index];

  if (!track) {
    return (
      <EmptyState title="Track not found">
        <Link
          to="/"
          className="text-neon hover:underline"
        >
          Back to Home
        </Link>
      </EmptyState>
    );
  }

  const active = currentId === track.id;
  const showPause = active && isPlaying;

  const handlePlay = () =>
    active
      ? togglePlay()
      : setQueueAndPlay(tracks, index);

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm text-mute hover:text-neon"
      >
        <ArrowLeft size={16} />
        Back
      </Link>

      <SceneViewport track={track} />

      <div className="flex items-center gap-3">
        <HeartButton
          track={track}
          size={20}
          className="border border-edge"
        />

        <AddToPlaylistButton
          track={track}
          size={20}
          className="border border-edge"
        />

        <button
          onClick={handlePlay}
          className="inline-flex items-center gap-2 rounded-full bg-neon px-6 py-2.5 font-medium text-void shadow-[0_0_16px_var(--color-neon)]"
        >
          {showPause ? (
            <Pause size={18} />
          ) : (
            <Play size={18} />
          )}

          {showPause ? "Pause" : "Play"}
        </button>
      </div>

      <div className="rounded-lg border border-edge bg-panel p-4 text-sm">
        <p className="text-mute">
          Licence:{" "}
          <span className="text-ink">
            {track.license}
          </span>
        </p>

        {track.sourceUrl && (
          <a
            href={track.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-neon hover:underline"
          >
            Source
            <ExternalLink size={14} />
          </a>
        )}
      </div>
    </div>
  );
}
