import { useEffect, useState } from "react";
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
    setState({ status: "loading", profile: null });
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
      setMessage({ ok: true, text: "Saved." });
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

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div>
        <h2 className="font-display text-2xl tracking-wider">Your profile</h2>
        <p className="text-sm text-mute">Only you can see these details.</p>
      </div>

      <section className="space-y-3 rounded-lg border border-edge bg-panel p-4">
        <h3 className="font-display text-sm tracking-wider text-mute">Account</h3>
        <dl className="grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
          <dt className="text-mute">Username</dt>
          <dd>{p.username}</dd>
          <dt className="text-mute">Email</dt>
          <dd className="break-all">{p.email}</dd>
        </dl>
      </section>

      <form onSubmit={onSubmit} className="space-y-4">
        <h3 className="font-display text-sm tracking-wider text-mute">Personal details</h3>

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
            className="w-full rounded-md border border-edge bg-panel px-3 py-2 text-sm outline-none focus:border-neon"
          />
          <p className="text-right text-xs text-mute">
            {form.bio.length}/{BIO_MAX}
          </p>
        </div>

        {message && (
          <p role="status" className={`text-sm ${message.ok ? "text-neon" : "text-magenta"}`}>
            {message.text}
          </p>
        )}

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={!dirty || saving || Boolean(phoneError)}
            className="rounded-full bg-neon px-6 py-2.5 font-medium text-void disabled:opacity-50"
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