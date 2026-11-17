export default function FlatCover({ track, note }) {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden bg-panel">
      <img
        src={track.cover}
        alt=""
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl"
      />
      <img
        src={track.cover}
        alt={`${track.title} cover art`}
        className="relative h-2/3 rounded-lg shadow-2xl"
      />
      {note && <p className="absolute bottom-2 left-3 text-xs text-mute">{note}</p>}
    </div>
  );
}