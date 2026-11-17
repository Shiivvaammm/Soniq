import TrackCard from "./TrackCard";

export default function TrackGrid({ tracks }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {tracks.map((track, i) => (
        <TrackCard key={track.id} track={track} queue={tracks} index={i} />
      ))}
    </div>
  );
}