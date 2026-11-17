import { useTracks } from "../hooks/useTracks";
import TrackGrid from "../components/TrackGrid";
import { Loading, ErrorState } from "../components/States";

export default function Home() {
  const { tracks, loading, error } = useTracks();

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-edge bg-gradient-to-br from-panel to-void p-8">
        <p className="text-xs uppercase tracking-[0.3em] text-magenta">Immersive audio</p>
        <h2 className="mt-2 font-display text-3xl md:text-4xl">Feel the music in 3D</h2>
        <p className="mt-3 max-w-xl text-mute">
          Pick a track below. Soon the vinyl will spin and the room will react to every beat.
        </p>
      </section>

      <section>
        <h3 className="mb-4 font-display text-lg tracking-wider">All tracks</h3>
        {loading && <Loading label="Loading tracks" />}
        {error && <ErrorState message={error} />}
        {!loading && !error && <TrackGrid tracks={tracks} />}
      </section>
    </div>
  );
}