import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Mic2, ShieldCheck } from "lucide-react";
import { fetchProfile, saveProfile } from "../api/profileApi";
import { BIO_MAX, isDirty, phoneProblem, toForm, toPayload } from "../utils/profileForm";
import { messageFrom } from "../utils/errors";
import FormField from "../components/FormField";
import { ErrorState, Loading } from "../components/States";

export default function Profile() {
  const [state, setState] = useState({ status: "loading", profile: null });
  const [form, setForm] = useState(toForm(null));
  const [attempt, setAttempt] = useState(0); // bumping this reloads the profile
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { ok, text }

  useEffect(() => {
    let cancelled = false;
    fetchProfile()
      .then((profile) => {
        if (cancelled) return;
        setState({ status: "ready", profile });
        setForm(toForm(profile));
      })
      .catch(() => !cancelled && setState({ status: "error", profile: null }));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const saved = toForm(state.profile);
  const dirty = state.profile ? isDirty(form, saved) : false;
  const phoneError = phoneProblem(form.phone);

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setMessage(null);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (phoneError || saving) return;
    setSaving(true);
    setMessage(null);
    try {
      const profile = await saveProfile(toPayload(form));
      setState({ status: "ready", profile });
      setForm(toForm(profile)); // shows the cleaned-up phone number the server stored
      setMessage({ ok: true, text: "Profile saved." });
    } catch (err) {
      setMessage({
        ok: false,
        text: messageFrom(err, "Couldn't save your details. Please try again."),
      });
    } finally {
      setSaving(false);
    }
  };

  if (state.status === "loading") return <Loading label="Loading your profile" />;
  if (state.status === "error") {
    return (
      <div className="space-y-2">
        <ErrorState message="Couldn't load your profile." />
        <button
          onClick={() => setAttempt((n) => n + 1)}
          className="text-sm text-neon hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const p = state.profile;
  const initial = (p.username?.[0] || "U").toUpperCase();
  const isCreator = p.role === "creator";

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {/* Identity Header */}
      <section className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-neon/40 bg-gradient-to-br from-neon/20 to-magenta/20 font-display text-2xl text-neon shadow-[0_0_20px_rgba(0,229,255,0.2)]">
            {initial}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-display text-2xl tracking-wider">{p.username}</h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] uppercase tracking-wider ${
                  isCreator
                    ? "border-magenta/40 bg-magenta/10 text-magenta"
                    : "border-neon/40 bg-neon/10 text-neon"
                }`}
              >
                <ShieldCheck size={12} />
                {p.role}
              </span>
            </div>
            <p className="mt-1 truncate text-sm text-mute">{p.email}</p>
          </div>
        </div>

        {isCreator && (
          <Link
            to="/creator"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-magenta/40 bg-magenta/10 px-4 py-2 text-xs font-medium text-magenta transition hover:bg-magenta/20"
          >
            <Mic2 size={14} />
            Open Creator Studio
          </Link>
        )}
      </section>

      {/* Personal Details Form */}
      <form onSubmit={onSubmit} className="glass-panel space-y-5 rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base tracking-wider">Personal Details</h3>
            <p className="text-xs text-mute">Only you can see these details.</p>
          </div>
          {dirty && (
            <span className="rounded-full border border-magenta/40 bg-magenta/10 px-3 py-1 text-[11px] text-magenta">
              Unsaved changes
            </span>
          )}
        </div>

        <FormField
          id="full_name"
          label="Full name"
          autoComplete="name"
          maxLength={100}
          value={form.full_name}
          onChange={change("full_name")}
        />
        <FormField
          id="phone"
          label="Phone number"
          type="tel"
          autoComplete="tel"
          maxLength={30}
          placeholder="+91 98765 43210"
          hint="Include the country code. Optional."
          error={phoneError}
          value={form.phone}
          onChange={change("phone")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="country"
            label="Country"
            autoComplete="country-name"
            maxLength={100}
            value={form.country}
            onChange={change("country")}
          />
          <FormField
            id="city"
            label="City"
            autoComplete="address-level2"
            maxLength={100}
            value={form.city}
            onChange={change("city")}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="bio" className="text-sm text-mute">
            About you
          </label>
          <textarea
            id="bio"
            rows={4}
            maxLength={BIO_MAX}
            value={form.bio}
            onChange={change("bio")}
            placeholder="Share a little about your music taste or studio setup…"
            className="w-full rounded-md border border-edge bg-panel px-3 py-2 text-sm outline-none transition focus:border-neon"
          />
          <p className="text-right text-xs text-mute">
            {form.bio.length}/{BIO_MAX}
          </p>
        </div>

        {message && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-2.5 text-sm ${
              message.ok
                ? "border-neon/40 bg-neon/10 text-neon"
                : "border-magenta/40 bg-magenta/10 text-magenta"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="flex items-center gap-4 pt-1">
          <button
            type="submit"
            disabled={!dirty || saving || Boolean(phoneError)}
            className="rounded-full bg-neon px-6 py-2.5 text-sm font-medium text-void shadow-[0_0_16px_rgba(0,229,255,0.3)] transition hover:brightness-110 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
          {dirty && (
            <button
              type="button"
              onClick={() => {
                setForm(saved);
                setMessage(null);
              }}
              className="text-sm text-mute hover:text-ink"
            >
              Discard changes
            </button>
          )}
        </div>
      </form>
    </div>
  );
}