import { useToastStore } from "../stores/toastStore";

export default function Toaster() {
  const toasts = useToastStore((s) => s.toasts);

  // The live region stays mounted even when empty, so screen readers announce new toasts.
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-4 z-40 flex -translate-x-1/2 flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="rounded-lg border border-edge bg-panel px-4 py-2 text-sm shadow-2xl"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}