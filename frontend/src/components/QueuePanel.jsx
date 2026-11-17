import { X } from "lucide-react";
import { usePlayerStore } from "../stores/playerStore";
import { useUiStore } from "../stores/uiStore";

export default function QueuePanel() {
  const open = useUiStore((s) => s.queueOpen);
  const close = useUiStore((s) => s.closeQueue);
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const playIndex = usePlayerStore((s) => s.playIndex);

  if (!open) return null;

  return (
    <aside
      aria-label="Play queue"
      className="fixed bottom-36 right-4 z-20 max-h-[60vh] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-lg border border-edge bg-panel shadow-2xl md:bottom-28"
    >
      <div className="sticky top-0 flex items-center justify-between border-b border-edge bg-panel px-4 py-3">
        <h3 className="font-display text-sm tracking-wider">Queue</h3>
        <button onClick={close} aria-label="Close queue" className="text-mute hover:text-ink">
          <X size={16} />
        </button>
      </div>

      {queue.length === 0 ? (
        <p className="p-4 text-sm text-mute">Nothing queued. Play a track to start.</p>
      ) : (
        <ol>
          {queue.map((t, i) => (
            <li key={t.id}>
              <button
                onClick={() => playIndex(i)}
                className={`flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-edge/40 ${
                  i === currentIndex ? "text-neon" : ""
                }`}
              >
                <span className="w-5 text-xs text-mute">{i + 1}</span>
                <img src={t.cover} alt="" className="h-9 w-9 rounded object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-sm">{t.title}</span>
                  <span className="block truncate text-xs text-mute">{t.artist}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}