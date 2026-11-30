import { useState } from "react";
import { Link } from "react-router-dom";
import { forgotPassword } from "../api/authApi";
import { messageFrom } from "../utils/errors";
import AuthShell from "../components/AuthShell";
import FormField from "../components/FormField";
import { ErrorState } from "../components/States";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSent("");
    setBusy(true);
    try {
      const res = await forgotPassword(email.trim());
      setSent(res.message);
    } catch (err) {
      setError(messageFrom(err, "Could not process request. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Forgot Password"
      subtitle="Enter your email and we'll send you a reset link."
      footer={
        <Link to="/login" className="text-neon hover:underline">
          Back to Log in
        </Link>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <ErrorState message={error} />}
        {sent && (
          <div role="status" className="rounded-xl border border-neon/40 bg-neon/10 p-3 text-sm text-neon">
            {sent}
          </div>
        )}
        <FormField
          id="reset-email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-neon py-2.5 font-medium text-void transition hover:brightness-110 disabled:opacity-60"
        >
          {busy ? "Sending…" : "Send Reset Link"}
        </button>
      </form>
    </AuthShell>
  );
}