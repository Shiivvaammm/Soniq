import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Globe,
  ListMusic,
  Lock,
  Pencil,
  Play,
  Trash2,
  X,
} from "lucide-react";
import { ApiError } from "../api/client";
import {
  deletePlaylist,
  fetchPlaylist,
  removeTrackFromPlaylist,
  reorderPlaylist,
  updatePlaylist,
} from "../api/libraryApi";
import { usePlayerStore } from "../stores/playerStore";
import { usePlaylistsStore } from "../stores/playlistsStore";
import { useToastStore } from "../stores/toastStore";
import { messageFrom } from "../utils/errors";
import { moveItem } from "../utils/moveItem";
import FormField from "../components/FormField";
import TrackRow from "../components/TrackRow";
import { EmptyState, ErrorState, Loading } from "../components/States";
import ShareButton from "../components/ShareButton";

const iconButton =
  "grid h-8 w-8 place-items-center rounded-full text-mute transition hover:bg-void/60 hover:text-neon disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-mute";

const toast = (message) => useToastStore.getState().push(message);

function EditForm({ playlist, busy, onSave, onCancel }) {
  const [name, setName] = useState(playlist.name);
  const [description, setDescription] = useState(playlist.description ?? "");
  const [isPublic, setIsPublic] = useState(playlist.is_public);

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), description: description.trim(), is_public: isPublic });
  };

  return (
    <form onSubmit={submit} className="glass-panel space-y-4 rounded-2xl p-5">
      <FormField
        id="playlist-name"
        label="Name"
        required
        maxLength={100}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="space-y-1.5">
        <label htmlFor="playlist-description" className="text-sm text-mute">
          Description
        </label>
        <textarea
          id="playlist-description"
          rows={3}
          maxLength={500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-md border border-edge bg-panel px-3 py-2 text-sm outline-none transition focus:border-neon"
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
          className="h-4 w-4 accent-neon"
        />
        Public (any signed-in listener can view it)
      </label>
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-neon px-5 py-2 text-sm font-medium text-void transition hover:brightness-110 disabled:opacity-60"
        >
          Save
        </button>
        <button type="button" onClick={onCancel} className="text-sm text-mute hover:text-ink">
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function PlaylistDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);

  const [state, setState] = useState({ status: "loading", playlist: null });
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchPlaylist(id)
      .then((playlist) => {
        if (cancelled) return;
        setEditing(false);
        setConfirmingDelete(false);
        setState({ status: "ready", playlist });
      })
      .catch((err) => {
        if (cancelled) return;
        // 404: it doesn't exist, or it's someone else's private playlist (we can't tell, by design).
        const missing = err instanceof ApiError && (err.status === 404 || err.status === 422);
        setState({ status: missing ? "missing" : "error", playlist: null });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state.status === "loading") return <Loading label="Loading playlist" />;
  if (state.status === "error") return <ErrorState message="Couldn't load this playlist." />;
  if (state.status === "missing") {
    return (
      <EmptyState title="Playlist not found">
        <Link to="/library" className="text-neon hover:underline">
          Back to your library
        </Link>
      </EmptyState>
    );
  }

  const p = state.playlist;
  const patch = (changes) =>
    setState((s) => ({ ...s, playlist: { ...s.playlist, ...changes } }));

  const saveEdits = async (values) => {
    setBusy(true);
    try {
      const updated = await updatePlaylist(p.id, values);
      patch({
        name: updated.name,
        description: updated.description,
        is_public: updated.is_public,
      });
      usePlaylistsStore.getState().replace(updated);
      setEditing(false);
    } catch (err) {
      toast(messageFrom(err, "Couldn't save your changes."));
    } finally {
      setBusy(false);
    }
  };

  const removePlaylist = async () => {
    setBusy(true);
    try {
      await deletePlaylist(p.id);
      usePlaylistsStore.getState().remove(p.id);
      toast("Playlist deleted");
      navigate("/library", { replace: true });
    } catch (err) {
      toast(messageFrom(err, "Couldn't delete the playlist."));
      setBusy(false);
    }
  };

  const move = async (from, to) => {
    if (busy) return;
    const before = p.tracks;
    const after = moveItem(before, from, to);
    if (after === before) return;

    setBusy(true);
    patch({ tracks: after }); // optimistic
    try {
      await reorderPlaylist(p.id, after.map((t) => t.id));
    } catch (err) {
      patch({ tracks: before }); // put it back
      toast(messageFrom(err, "Couldn't reorder the playlist."));
    } finally {
      setBusy(false);
    }
  };

  const removeTrack = async (track) => {
    if (busy) return;
    setBusy(true);
    try {
      await removeTrackFromPlaylist(p.id, track.id);
      patch({
        tracks: p.tracks.filter((t) => t.id !== track.id),
        track_count: p.track_count - 1,
      });
      usePlaylistsStore.getState().load(); // refresh the counts shown in the Library
    } catch (err) {
      toast(messageFrom(err, "Couldn't remove the track."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/library"
        className="inline-flex items-center gap-2 text-sm text-mute transition hover:text-neon"
      >
        <ArrowLeft size={16} /> Library
      </Link>

      {editing ? (
        <EditForm
          playlist={p}
          busy={busy}
          onSave={saveEdits}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <header className="glass-panel flex flex-col justify-between gap-6 rounded-2xl p-6 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-neon/40 bg-gradient-to-br from-neon/20 to-magenta/20 text-neon shadow-[0_0_20px_rgba(0,229,255,0.2)]">
              <ListMusic size={28} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <h2 className="font-display text-2xl tracking-wider md:text-3xl">{p.name}</h2>
              {p.description && <p className="max-w-2xl text-sm text-mute">{p.description}</p>}
              <p className="flex flex-wrap items-center gap-2 text-xs text-mute">
                <span className="inline-flex items-center gap-1 rounded-full border border-edge bg-void/60 px-2.5 py-0.5">
                  {p.is_public ? <Globe size={11} /> : <Lock size={11} />}
                  {p.is_public ? "Public" : "Private"}
                </span>
                <span>by {p.owner}</span>
                <span>·</span>
                <span>
                  {p.track_count} {p.track_count === 1 ? "track" : "tracks"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setQueueAndPlay(p.tracks, 0)}
              disabled={p.tracks.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-neon px-6 py-2.5 text-sm font-medium text-void shadow-[0_0_18px_var(--color-neon)] transition hover:brightness-110 disabled:opacity-50"
            >
              <Play size={17} className="translate-x-0.5" /> Play all
            </button>

            <ShareButton
              title={p.name}
              text={`Check out the "${p.name}" playlist on SONIQ`}
              label="Share"
              size={14}
            />

            {p.is_owner && (
              <>
                <button
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-edge bg-void/60 px-4 py-2 text-sm transition hover:border-neon/60 hover:text-neon"
                >
                  <Pencil size={14} /> Edit
                </button>

                {confirmingDelete ? (
                  <span className="flex items-center gap-3 text-sm">
                    Delete?
                    <button
                      onClick={removePlaylist}
                      disabled={busy}
                      className="rounded-full bg-magenta px-4 py-1.5 text-xs font-medium text-void disabled:opacity-60"
                    >
                      Yes, delete
                    </button>
                    <button
                      onClick={() => setConfirmingDelete(false)}
                      className="text-xs text-mute hover:text-ink"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex items-center gap-2 rounded-full border border-edge bg-void/60 px-4 py-2 text-sm text-mute transition hover:border-magenta/60 hover:text-magenta"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                )}
              </>
            )}
          </div>
        </header>
      )}

      {p.tracks.length === 0 ? (
        <EmptyState title="This playlist is empty">
          {p.is_owner
            ? "Use the add-to-playlist button on any track to start building it."
            : "No tracks have been added yet."}
        </EmptyState>
      ) : (
        <ul className="glass-panel divide-y divide-edge overflow-hidden rounded-2xl">
          {p.tracks.map((t, i) => (
            <TrackRow key={t.id} track={t} queue={p.tracks} index={i}>
              {p.is_owner && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => move(i, i - 1)}
                    disabled={busy || i === 0}
                    aria-label={`Move ${t.title} up`}
                    className={iconButton}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    onClick={() => move(i, i + 1)}
                    disabled={busy || i === p.tracks.length - 1}
                    aria-label={`Move ${t.title} down`}
                    className={iconButton}
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    onClick={() => removeTrack(t)}
                    disabled={busy}
                    aria-label={`Remove ${t.title} from playlist`}
                    className={iconButton}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </TrackRow>
          ))}
        </ul>
      )}
    </div>
  );
}