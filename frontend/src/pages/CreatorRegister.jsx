import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import AuthShell from "../components/AuthShell";
import FormField from "../components/FormField";
import { ErrorState } from "../components/States";

export default function CreatorRegister() {
  const creatorRegister = useAuthStore((s) => s.creatorRegister);
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await creatorRegister({ username: username.trim(), email: email.trim(), password });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Become a SONIQ Creator"
      subtitle="Create an artist account to publish music directly to SONIQ."
      footer={
        <div className="space-y-2">
          <p>
            Already have a creator account?{" "}
            <Link to="/creator/login" state={location.state} className="text-neon hover:underline">
              Sign in to Studio
            </Link>
          </p>
          <p>
            Just want to stream music?{" "}
            <Link to="/register" className="text-magenta hover:underline">
              Create a listener account
            </Link>
          </p>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <ErrorState message={error} />}
        <FormField
          id="creator-username"
          label="Artist / Creator Handle"
          autoComplete="username"
          required
          minLength={3}
          maxLength={30}
          pattern="[A-Za-z0-9_]+"
          hint="3-30 letters, numbers or underscores"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <FormField
          id="creator-email"
          label="Email"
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
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
          hint="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-neon py-2.5 font-medium text-void shadow-[0_0_16px_rgba(0,229,255,0.3)] transition hover:brightness-110 disabled:opacity-60"
        >
          {busy ? "Creating Studio…" : "Create Creator Account"}
        </button>
      </form>
    </AuthShell>
  );
}