import { AlertCircle, Disc3 } from "lucide-react";

export function Loading({ label = "Loading" }) {
  return (
    <div role="status" className="flex items-center gap-3 py-10 text-sm text-mute">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-edge border-t-neon shadow-[0_0_10px_rgba(0,229,255,0.35)]" />
      <span>{label}…</span>
    </div>
  );
}

export function TrackCardSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-panel/70 p-3">
      <div className="skeleton-shimmer aspect-square w-full rounded-lg" />
      <div className="skeleton-shimmer mt-3 h-4 w-3/4 rounded" />
      <div className="skeleton-shimmer mt-2 h-3 w-1/2 rounded" />
    </div>
  );
}

export function TrackGridSkeleton({ count = 10 }) {
  return (
    <div
      role="status"
      aria-label="Loading tracks"
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
    >
      {Array.from({ length: count }).map((_, i) => (
        <TrackCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ErrorState({ message = "Something went wrong." }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-magenta/40 bg-magenta/10 p-4 text-sm text-magenta backdrop-blur"
    >
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="glass-panel flex flex-col items-start gap-2 rounded-xl p-8">
      <Disc3 size={24} className="text-neon/70" />
      <h2 className="font-display text-lg tracking-wide">{title}</h2>
      <div className="text-sm text-mute">{children}</div>
    </div>
  );
}