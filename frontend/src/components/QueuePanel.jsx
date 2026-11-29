import { Disc3, X } from "lucide-react";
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
      className="glass-panel fixed bottom-36 right-4 z-30 max-h-[60vh] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl shadow-[0_0_32px_rgba(0,0,0,0.7)] md:bottom-28"
    >
      <div className="sticky top-0 flex items-center justify-between border-b border-edge bg-panel/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-sm tracking-wider">Queue</h3>
          {queue.length > 0 && (
            <span className="rounded-full border border-edge bg-void px-2 py-0.5 text-[10px] text-mute">
              {queue.length}
            </span>
          )}
        </div>
        <button onClick={close} aria-label="Close queue" className="text-mute transition hover:text-ink">
          <X size={16} />
        </button>
      </div>

      {queue.length === 0 ? (
        <p className="p-4 text-sm text-mute">Nothing queued. Play a track to start.</p>
      ) : (
        <ol className="divide-y divide-edge/50">
          {queue.map((t, i) => {
            const active = i === currentIndex;
            return (
              <li key={`${t.id}-${i}`}>
                <button
                  onClick={() => playIndex(i)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition ${
                    active
                      ? "border-l-2 border-neon bg-neon/10 text-neon"
                      : "hover:bg-edge/40"
                  }`}
                >
                  <span className="w-5 shrink-0 text-xs text-mute">
                    {active ? <Disc3 size={14} className="animate-spin text-neon" /> : i + 1}
                  </span>
                  <img src={t.cover} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{t.title}</span>
                    <span className="block truncate text-xs text-mute">{t.artist}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </aside>
  );
}