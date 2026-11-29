import { Link, useNavigate } from "react-router-dom";
import { LogOut, User, Mic2 } from "lucide-react";
import { useAuthStore } from "../stores/authStore";

export default function UserMenu() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  if (status === "loading") return <div className="ml-auto h-8 w-24" aria-hidden="true" />;

  if (status === "anonymous") {
    return (
      <div className="ml-auto flex items-center gap-3 text-sm">
        <Link to="/creator/login" className="hidden text-magenta hover:underline sm:inline">
          Creator Portal
        </Link>
        <Link to="/login" className="text-mute hover:text-ink">
          Log in
        </Link>
        <Link to="/register" className="rounded-full bg-neon px-4 py-1.5 font-medium text-void">
          Sign up
        </Link>
      </div>
    );
  }

  const handleLogout = async () => {
    navigate("/"); // leave first, so a protected page doesn't bounce us to /login
    await logout();
  };

  return (
    <div className="ml-auto flex items-center gap-3 text-sm">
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
        className="flex items-center gap-1.5 text-mute hover:text-neon"
      >
        <User size={16} />
        <span className="hidden sm:inline">{user?.username}</span>
      </Link>
      <button onClick={handleLogout} aria-label="Log out" className="text-mute hover:text-neon">
        <LogOut size={18} />
      </button>
    </div>
  );
}