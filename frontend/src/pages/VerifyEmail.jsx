import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { verifyEmail } from "../api/authApi";
import { useAuthStore } from "../stores/authStore";
import { messageFrom } from "../utils/errors";
import AuthShell from "../components/AuthShell";
import { ErrorState, Loading } from "../components/States";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const checkSession = useAuthStore((s) => s.checkSession);

  const [status, setStatus] = useState(token ? "loading" : "error");
  const [message, setMessage] = useState(
    token ? "" : "Verification token is missing from the URL."
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    verifyEmail(token)
      .then(async (res) => {
        if (cancelled) return;
        await checkSession();
        if (cancelled) return;
        setStatus("ready");
        setMessage(res.message);
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus("error");
        setMessage(messageFrom(err, "Verification link is invalid or has expired."));
      });
    return () => {
      cancelled = true;
    };
  }, [token, checkSession]);

  return (
    <AuthShell
      title="Email Verification"
      subtitle="Confirming your SONIQ account email address."
      footer={
        <Link to="/" className="text-neon hover:underline">
          Back to Home
        </Link>
      }
    >
      {status === "loading" && <Loading label="Verifying your email" />}
      {status === "error" && <ErrorState message={message} />}
      {status === "ready" && (
        <div role="status" className="space-y-4">
          <div className="flex items-center gap-2.5 rounded-xl border border-neon/40 bg-neon/10 p-3 text-sm text-neon">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>{message}</span>
          </div>
          <Link
            to="/"
            className="block w-full rounded-full bg-neon py-2.5 text-center font-medium text-void"
          >
            Continue to SONIQ
          </Link>
        </div>
      )}
    </AuthShell>
  );
}