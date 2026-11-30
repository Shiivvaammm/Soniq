import { useState } from "react";
import { MailWarning } from "lucide-react";
import { resendVerification } from "../api/authApi";
import { useAuthStore } from "../stores/authStore";
import { useToastStore } from "../stores/toastStore";
import { messageFrom } from "../utils/errors";

export default function VerificationBanner() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const [sending, setSending] = useState(false);

  if (!user || user.is_verified !== false) return null;

  const handleResend = async () => {
    setSending(true);
    try {
      const res = await resendVerification();
      pushToast(res.message);
    } catch (err) {
      pushToast(messageFrom(err, "Could not send verification email."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="status"
      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-magenta/40 bg-magenta/10 px-4 py-3 text-sm"
    >
      <div className="flex items-center gap-2.5 text-ink">
        <MailWarning size={18} className="shrink-0 text-magenta" />
        <span>
          Please verify your email (<span className="text-neon">{user.email}</span>) using the
          link we sent you.
        </span>
      </div>
      <button
        onClick={handleResend}
        disabled={sending}
        className="rounded-full border border-magenta/50 bg-void/60 px-4 py-1.5 text-xs font-medium text-magenta transition hover:bg-magenta/20 disabled:opacity-50"
      >
        {sending ? "Sending…" : "Resend email"}
      </button>
    </div>
  );
}