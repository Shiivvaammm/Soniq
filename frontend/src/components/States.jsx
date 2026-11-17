export function Loading({ label = "Loading" }) {
  return (
    <div role="status" className="flex items-center gap-3 py-10 text-mute">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-edge border-t-neon" />
      {label}…
    </div>
  );
}

export function ErrorState({ message = "Something went wrong." }) {
  return (
    <div role="alert" className="rounded-lg border border-magenta/40 bg-magenta/5 p-4 text-sm text-magenta">
      {message}
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="space-y-2 py-10">
      <h2 className="font-display text-xl">{title}</h2>
      <div className="text-mute">{children}</div>
    </div>
  );
}