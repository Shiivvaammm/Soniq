import { NavLink } from "react-router-dom";
import { Home, LayoutGrid, Search, Library, Disc3, Mic2 } from "lucide-react";
import { useAuthStore } from "../stores/authStore";

export const navItems = [
  { to: "/", label: "Home", icon: Home },
  { to: "/browse", label: "Browse", icon: LayoutGrid },
  { to: "/search", label: "Search", icon: Search },
  { to: "/stage", label: "3D Stage", icon: Disc3 },
  { to: "/library", label: "Library", icon: Library },
];

export default function Sidebar() {
  const role = useAuthStore((s) => s.user?.role);

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-edge bg-panel/80 p-5 backdrop-blur-xl md:flex">
      <div className="mb-8 flex items-center gap-2.5">
        <Disc3 size={24} className="text-neon drop-shadow-[0_0_8px_rgba(0,229,255,0.6)]" />
        <h1 className="font-display text-2xl tracking-[0.28em] text-neon">SONIQ</h1>
      </div>

      <nav className="flex flex-col gap-1.5">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "border border-neon/30 bg-neon/10 text-neon shadow-[0_0_16px_rgba(0,229,255,0.1)]"
                  : "border border-transparent text-mute hover:bg-edge/50 hover:text-ink"
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}

        {role === "creator" && (
          <NavLink
            to="/creator"
            className={({ isActive }) =>
              `mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "border border-magenta/40 bg-magenta/10 text-magenta shadow-[0_0_16px_rgba(255,43,214,0.12)]"
                  : "border border-transparent text-mute hover:bg-edge/50 hover:text-ink"
              }`
            }
          >
            <Mic2 size={18} />
            Creator Studio
          </NavLink>
        )}
      </nav>

      <div className="mt-auto rounded-xl border border-edge bg-void/60 p-3 text-xs text-mute">
        <p className="font-display text-[10px] uppercase tracking-widest text-neon">
          3D Audio Engine
        </p>
        <p className="mt-1 leading-relaxed">
          Open any track to launch the audio-reactive vinyl deck.
        </p>
      </div>
    </aside>
  );
}