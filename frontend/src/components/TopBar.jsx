import { NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { navItems } from "./Sidebar";
import UserMenu from "./UserMenu";

export default function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const onSearchPage = location.pathname === "/search";
  const query = onSearchPage ? params.get("q") ?? "" : "";

  const handleChange = (e) => {
    const value = e.target.value;
    // The URL is the single source of truth for the query,
    // so searches can be refreshed and shared.
    navigate(`/search?q=${encodeURIComponent(value)}`, { replace: onSearchPage });
  };

  return (
    <header className="sticky top-0 z-20 border-b border-edge bg-void/80 backdrop-blur-xl">
      <div className="flex items-center gap-4 px-4 py-3 md:px-6">
        <span className="font-display text-lg tracking-[0.25em] text-neon md:hidden">
          SONIQ
        </span>
        <div className="relative max-w-md flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
          <input
            type="search"
            value={query}
            onChange={handleChange}
            placeholder="Search tracks, artists, genres"
            aria-label="Search"
            className="w-full rounded-full border border-edge bg-panel/80 py-2 pl-10 pr-4 text-sm outline-none transition placeholder:text-mute focus:border-neon focus:shadow-[0_0_16px_rgba(0,229,255,0.18)]"
          />
        </div>
        <UserMenu />
      </div>

      {/* Mobile nav (the sidebar is hidden below md) */}
      <nav className="flex justify-around border-t border-edge md:hidden">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            aria-label={label}
            className={({ isActive }) =>
              `flex-1 border-b-2 py-2.5 text-center transition ${
                isActive ? "border-neon text-neon" : "border-transparent text-mute"
              }`
            }
          >
            <Icon size={20} className="mx-auto" />
          </NavLink>
        ))}
      </nav>
    </header>
  );
}