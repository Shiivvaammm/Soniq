import { useEffect, useRef, useState } from "react";
import { ListMusic, Plus, X } from "lucide-react";
import { addTrackToPlaylist } from "../api/libraryApi";
import { usePlaylistsStore } from "../stores/playlistsStore";
import { useUiStore } from "../stores/uiStore";
import { messageFrom } from "../utils/errors";
import { Loading } from "./States";

export default function AddToPlaylistDialog() {
  const track = useUiStore((s) => s.playlistTrack);
  const close = useUiStore((s) => s.closeAddToPlaylist);
  const { playlists, status, load, create, replace } = usePlaylistsStore();

  const [newName, setNewName] = useState("");
  const [message, setMessage] = useState(null); // { ok, text }
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!track) return;
    setNewName("");
    setMessage(null);
    if (status === "idle" || status === "error") load();
    dialogRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  useEffect(() => {
    if (!track) return;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [track, close]);

  if (!track) return null;

  const addTo = async (playlist) => {
    setBusy(true);
    setMessage(null);
    try {
      replace(await addTrackToPlaylist(playlist.id, track.id));
      setMessage({ ok: true, text: `Added to “${playlist.name}”` });
    } catch (err) {
      setMessage({ ok: false, text: messageFrom(err, "Couldn't add the track. Please try again.") });
    } finally {
      setBusy(false);
    }
  };

  const createAndAdd = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setBusy(true);
    setMessage(null);
    try {
      const created = await create({ name });
      replace(await addTrackToPlaylist(created.id, track.id));
      setNewName("");
      setMessage({ ok: true, text: `Added to “${created.name}”` });
    } catch (err) {
      setMessage({ ok: false, text: messageFrom(err, "Couldn't create the playlist. Please try again.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-playlist-title"
      onClick={close}
      className="fixed inset-0 z-40 grid place-items-center bg-void/80 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="glass-panel relative w-full max-w-sm space-y-4 overflow-hidden rounded-2xl p-5 shadow-[0_0_40px_rgba(0,0,0,0.75)] outline-none"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-neon via-magenta to-neon opacity-80"
        />
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={track.cover}
              alt=""
              className="h-11 w-11 shrink-0 rounded-lg border border-edge object-cover"
            />
            <div className="min-w-0">
              <h2 id="add-playlist-title" className="font-display text-base tracking-wider">
                Add to playlist
              </h2>
              <p className="truncate text-xs text-mute">{track.title}</p>
            </div>
          </div>
          <button onClick={close} aria-label="Close" className="text-mute transition hover:text-ink">
            <X size={18} />
          </button>
        </div>

        {status === "loading" && <Loading label="Loading playlists" />}
        {status === "error" && (
          <p className="text-sm text-magenta">Couldn't load your playlists.</p>
        )}

        {status === "ready" && playlists.length > 0 && (
          <ul className="max-h-56 divide-y divide-edge/60 overflow-y-auto rounded-xl border border-edge bg-void/50">
            {playlists.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => addTo(p)}
                  disabled={busy}
                  className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition hover:bg-neon/10 hover:text-neon disabled:opacity-50"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <ListMusic size={14} className="shrink-0 text-mute" />
                    <span className="truncate">{p.name}</span>
                  </span>
                  <span className="shrink-0 text-xs text-mute">{p.track_count} tracks</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {status === "ready" && playlists.length === 0 && (
          <p className="text-sm text-mute">You don't have any playlists yet. Create one below.</p>
        )}

        <form onSubmit={createAndAdd} className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name…"
            aria-label="New playlist name"
            maxLength={100}
            className="min-w-0 flex-1 rounded-lg border border-edge bg-void px-3 py-2 text-sm outline-none placeholder:text-mute focus:border-neon"
          />
          <button
            type="submit"
            disabled={busy || !newName.trim()}
            className="inline-flex items-center gap-1 rounded-lg bg-neon px-4 py-2 text-sm font-medium text-void transition hover:brightness-110 disabled:opacity-50"
          >
            <Plus size={15} />
            Create
          </button>
        </form>

        {message && (
          <div
            role="status"
            className={`rounded-xl border px-3 py-2 text-xs ${
              message.ok
                ? "border-neon/40 bg-neon/10 text-neon"
                : "border-magenta/40 bg-magenta/10 text-magenta"
            }`}
          >
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
}