import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import AuthShell from "../components/AuthShell";
import FormField from "../components/FormField";
import { ErrorState } from "../components/States";

export default function CreatorLogin() {
  const creatorLogin = useAuthStore((s) => s.creatorLogin);
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await creatorLogin({ email: email.trim(), password });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Creator Studio Login"
      subtitle="Sign in to upload tracks and manage your artist catalog."
      footer={
        <div className="space-y-2">
          <p>
            New artist on SONIQ?{" "}
            <Link to="/creator/register" state={location.state} className="text-neon hover:underline">
              Create a creator account
            </Link>
          </p>
          <p>
            Looking to listen?{" "}
            <Link to="/login" className="text-magenta hover:underline">
              Listener login
            </Link>
          </p>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <ErrorState message={error} />}
        <FormField
          id="creator-email"
          label="Creator Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <FormField
          id="creator-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-neon py-2.5 font-medium text-void shadow-[0_0_16px_rgba(0,229,255,0.3)] transition hover:brightness-110 disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in to Studio"}
        </button>
      </form>
    </AuthShell>
  );
}