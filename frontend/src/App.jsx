import { tracks } from "./data/tracks";
import { usePlayerStore } from "./stores/playerStore";
import PlayerBar from "./components/PlayerBar";

export default function App() {
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);

  return (
    <div className="min-h-full pb-28">
      <main className="mx-auto max-w-6xl p-6">
        <h1 className="mb-6 font-display text-3xl tracking-widest text-neon">SONIQ</h1>

        <ul className="divide-y divide-edge rounded-lg border border-edge bg-panel">
          {tracks.map((t, i) => (
            <li key={t.id}>
              <button
                onClick={() => setQueueAndPlay(tracks, i)}
                className="flex w-full items-center gap-4 p-3 text-left hover:bg-edge/40"
              >
                <img src={t.cover} alt="" className="h-12 w-12 rounded object-cover" />
                <div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-sm text-mute">{t.artist} · {t.genre}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </main>
      <PlayerBar />
    </div>
  );
}