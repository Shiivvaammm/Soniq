import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { resetPassword } from "../api/authApi";
import { messageFrom } from "../utils/errors";
import AuthShell from "../components/AuthShell";
import FormField from "../components/FormField";
import { ErrorState } from "../components/States";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!token) {
      setError("Reset token is missing from the URL.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const res = await resetPassword({ token, new_password: password });
      setDone(res.message);
    } catch (err) {
      setError(messageFrom(err, "Reset link is invalid or has expired."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Set New Password"
      subtitle="Choose a strong password for your SONIQ account."
      footer={
        <Link to="/login" className="text-neon hover:underline">
          Go to Log in
        </Link>
      }
    >
      {done ? (
        <div role="status" className="space-y-4">
          <div className="rounded-xl border border-neon/40 bg-neon/10 p-3 text-sm text-neon">
            {done}
          </div>
          <Link
            to="/login"
            className="block w-full rounded-full bg-neon py-2.5 text-center font-medium text-void"
          >
            Log in now
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <ErrorState message={error} />}
          <FormField
            id="new-password"
            label="New Password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
            hint="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <FormField
            id="confirm-password"
            label="Confirm Password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-neon py-2.5 font-medium text-void transition hover:brightness-110 disabled:opacity-60"
          >
            {busy ? "Updating…" : "Update Password"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}