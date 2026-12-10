import { Link } from "react-router-dom";
import { Compass, Disc3, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-12">
      <div className="glass-panel space-y-5 rounded-2xl p-8 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-magenta/40 bg-magenta/10 text-magenta shadow-[0_0_24px_rgba(255,43,214,0.2)]">
          <Disc3 size={30} />
        </div>
        <div className="space-y-1.5">
          <p className="text-xs uppercase tracking-[0.28em] text-magenta">404 · Track Not Found</p>
          <h2 className="font-display text-2xl tracking-wider">Signal Lost</h2>
          <p className="text-sm text-mute">
            This frequency doesn&apos;t exist or may have been moved.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-neon px-5 py-2 text-sm font-medium text-void shadow-[0_0_16px_rgba(0,229,255,0.3)]"
          >
            <Home size={15} />
            Back to Home
          </Link>
          <Link
            to="/browse"
            className="inline-flex items-center gap-2 rounded-full border border-edge bg-void/60 px-5 py-2 text-sm text-ink hover:border-neon/60 hover:text-neon"
          >
            <Compass size={15} />
            Browse
          </Link>
        </div>
      </div>
    </div>
  );
}