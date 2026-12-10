import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useToastStore } from "../stores/toastStore";

export default function Toaster() {
  const toasts = useToastStore((s) => s.toasts);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-4 z-50 flex -translate-x-1/2 flex-col items-center gap-2"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="glass-panel flex items-center gap-2 rounded-full border-neon/40 px-4 py-2 text-sm text-ink shadow-[0_0_24px_rgba(0,229,255,0.2)]"
          >
            <Sparkles size={14} className="shrink-0 text-neon" />
            <span>{t.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}