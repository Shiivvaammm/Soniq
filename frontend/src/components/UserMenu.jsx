import { Link, useNavigate } from "react-router-dom";
import { LogOut, Mic2 } from "lucide-react";
import { useAuthStore } from "../stores/authStore";

export default function UserMenu() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  if (status === "loading") return <div className="ml-auto h-8 w-28" aria-hidden="true" />;

  if (status === "anonymous") {
    return (
      <div className="ml-auto flex items-center gap-2.5 text-sm">
        <Link
          to="/creator/login"
          className="hidden rounded-full border border-magenta/40 bg-magenta/10 px-3 py-1 text-xs font-medium text-magenta transition hover:bg-magenta/20 sm:inline-flex"
        >
          Creator Portal
        </Link>
        <Link to="/login" className="px-2 text-mute transition hover:text-ink">
          Log in
        </Link>
        <Link
          to="/register"
          className="rounded-full bg-neon px-4 py-1.5 font-medium text-void shadow-[0_0_14px_rgba(0,229,255,0.3)] transition hover:brightness-110"
        >
          Sign up
        </Link>
      </div>
    );
  }

  const handleLogout = async () => {
    navigate("/"); // leave first, so a protected page doesn't bounce us to /login
    await logout();
  };

  const initial = (user?.username?.[0] || "U").toUpperCase();

  return (
    <div className="ml-auto flex items-center gap-2.5 text-sm">
      {user?.role === "creator" && (
        <Link
          to="/creator"
          className="inline-flex items-center gap-1.5 rounded-full border border-magenta/40 bg-magenta/10 px-3 py-1 text-xs font-medium text-magenta transition hover:bg-magenta/20"
        >
          <Mic2 size={13} />
          <span className="hidden sm:inline">Studio</span>
        </Link>
      )}
      <Link
        to="/profile"
        aria-label="Your profile"
        className="flex items-center gap-2 rounded-full border border-edge bg-panel/80 py-1 pl-1 pr-3 text-mute transition hover:border-neon/50 hover:text-neon"
      >
        <span className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-neon/25 to-magenta/25 font-display text-[11px] text-neon">
          {initial}
        </span>
        <span className="hidden text-xs font-medium text-ink sm:inline">{user?.username}</span>
      </Link>
      <button
        onClick={handleLogout}
        aria-label="Log out"
        title="Log out"
        className="rounded-full border border-transparent p-2 text-mute transition hover:border-edge hover:bg-panel hover:text-neon"
      >
        <LogOut size={16} />
      </button>
    </div>
  );
}