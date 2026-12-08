import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { useToastStore } from "../stores/toastStore";

export default function ShareButton({
  title,
  text,
  url,
  label = "",
  size = 18,
  className = "",
}) {
  const pushToast = useToastStore((s) => s.push);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = url || window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return; // user closed share sheet
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      pushToast("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast("Could not copy link.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={label ? undefined : "Share link"}
      title="Share link"
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-edge bg-void/60 p-2 text-mute transition hover:border-neon/60 hover:text-neon ${
        label ? "px-4 py-2 text-sm" : ""
      } ${className}`}
    >
      {copied ? <Check size={size} className="text-neon" /> : <Share2 size={size} />}
      {label && <span>{copied ? "Copied" : label}</span>}
    </button>
  );
}