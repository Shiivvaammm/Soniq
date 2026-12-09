import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Upload,
  Music2,
  BarChart3,
  Heart,
  Play,
  Pause,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Disc3,
  UserCog,
  X,
  Search,
  Sparkles,
  FileAudio,
  ImagePlus,
  Flame,
} from "lucide-react";
import {
  deleteCreatorTrack,
  fetchCreatorStats,
  fetchCreatorTracks,
  updateCreatorTrack,
  uploadCreatorTrack,
} from "../api/creatorApi";
import { useAuthStore } from "../stores/authStore";
import { usePlayerStore } from "../stores/playerStore";
import { useToastStore } from "../stores/toastStore";
import { formatTime } from "../utils/formatTime";
import { messageFrom } from "../utils/errors";
import ShareButton from "../components/ShareButton";
import { ErrorState, Loading } from "../components/States";

const MAX_AUDIO_MB = 25;
const MAX_COVER_MB = 5;
const GENRE_SUGGESTIONS = [
  "Electronic",
  "Synthwave",
  "Ambient",
  "Pop",
  "Rock",
  "Hip-Hop",
  "Jazz",
  "Soul-RnB",
  "Lo-Fi",
  "Dance",
];

function StatCard({ icon: Icon, label, value, accent = "text-neon", ring = "border-edge" }) {
  return (
    <div className={`glass-panel rounded-2xl border p-4 transition hover:border-neon/40 ${ring}`}>
      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-mute">
        <span>{label}</span>
        <span className="grid h-8 w-8 place-items-center rounded-lg border border-edge bg-void/70">
          <Icon size={15} className={accent} />
        </span>
      </div>
      <p className="mt-3 font-display text-2xl tracking-wide text-ink md:text-3xl">{value}</p>
    </div>
  );
}

export default function CreatorDashboard() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);

  const setQueueAndPlay = usePlayerStore((s) => s.setQueueAndPlay);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const [tab, setTab] = useState("tracks"); // "tracks" | "upload"
  const [stats, setStats] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // My Tracks filters
  const [query, setQuery] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("all"); // "all" | "published" | "draft"

  // Upload form state
  const [title, setTitle] = useState("");
  const [artistName, setArtistName] = useState(user?.username || "");
  const [albumName, setAlbumName] = useState("");
  const [genre, setGenre] = useState("");
  const [description, setDescription] = useState("");
  const [license, setLicense] = useState("All Rights Reserved");
  const [sourceUrl, setSourceUrl] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [audioFile, setAudioFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [publishStatus, setPublishStatus] = useState(null);

  // Edit & Delete modals
  const [editing, setEditing] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const [deletingTrack, setDeletingTrack] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const loadStudio = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [s, t] = await Promise.all([fetchCreatorStats(), fetchCreatorTracks()]);
      setStats(s);
      setTracks(t);
    } catch (err) {
      setLoadError(messageFrom(err, "Could not load your Creator Studio."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchCreatorStats(), fetchCreatorTracks()])
      .then(([s, t]) => {
        if (cancelled) return;
        setStats(s);
        setTracks(t);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(messageFrom(err, "Could not load your Creator Studio."));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  const topTrack = useMemo(
    () =>
      tracks.length > 0
        ? [...tracks].sort((a, b) => (b.playCount ?? 0) - (a.playCount ?? 0))[0]
        : null,
    [tracks]
  );

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      if (visibilityFilter === "published" && !t.isPublished) return false;
      if (visibilityFilter === "draft" && t.isPublished) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
      );
    });
  }, [tracks, query, visibilityFilter]);

  const selectAudioFile = (file) => {
    setUploadError("");
    setPublishStatus(null);
    if (file && file.size > MAX_AUDIO_MB * 1024 * 1024) {
      setUploadError(`Audio file must be under ${MAX_AUDIO_MB} MB.`);
      setAudioFile(null);
      return false;
    }
    setAudioFile(file);
    return true;
  };

  const selectCoverFile = (file) => {
    setUploadError("");
    setPublishStatus(null);
    if (file && file.size > MAX_COVER_MB * 1024 * 1024) {
      setUploadError(`Cover image must be under ${MAX_COVER_MB} MB.`);
      setCoverFile(null);
      setCoverPreview("");
      return false;
    }
    setCoverFile(file);
    setCoverPreview(file ? URL.createObjectURL(file) : "");
    return true;
  };

  const onAudioChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!selectAudioFile(file)) e.target.value = "";
  };

  const onCoverChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!selectCoverFile(file)) e.target.value = "";
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!audioFile) {
      const msg = "Please select an audio file to upload.";
      setUploadError(msg);
      setPublishStatus({ ok: false, text: `Track is not published: ${msg}` });
      return;
    }
    setUploading(true);
    setProgress(0);
    setUploadError("");
    setPublishStatus(null);

    const fd = new FormData();
    fd.append("title", title.trim());
    fd.append("artist_name", artistName.trim());
    if (albumName.trim()) fd.append("album_name", albumName.trim());
    if (genre.trim()) fd.append("genre", genre.trim());
    if (description.trim()) fd.append("description", description.trim());
    if (license.trim()) fd.append("license", license.trim());
    if (sourceUrl.trim()) fd.append("source_url", sourceUrl.trim());
    fd.append("is_published", String(isPublished));
    fd.append("audio_file", audioFile);
    if (coverFile) fd.append("cover_file", coverFile);

    let uploaded = false;
    try {
      await uploadCreatorTrack(fd, setProgress);
      uploaded = true;
      const statusMsg = isPublished
        ? "Track published!"
        : "Track is not published (saved as draft).";
      setPublishStatus({ ok: isPublished, text: statusMsg });
      pushToast(statusMsg);
      setTitle("");
      setAlbumName("");
      setGenre("");
      setDescription("");
      setSourceUrl("");
      setAudioFile(null);
      setCoverFile(null);
      setCoverPreview("");
      setTab("tracks");
    } catch (err) {
      const errMsg = messageFrom(err, "Upload failed. Please try again.");
      setUploadError(errMsg);
      setPublishStatus({ ok: false, text: `Track is not published: ${errMsg}` });
      pushToast("Track is not published.");
    } finally {
      setUploading(false);
    }

    if (uploaded) {
      await loadStudio();
    }
  };

  const handleTogglePublish = async (track) => {
    try {
      const updated = await updateCreatorTrack(track.id, {
        is_published: !track.isPublished,
      });
      setTracks((prev) => prev.map((t) => (t.id === track.id ? updated : t)));
      const s = await fetchCreatorStats();
      setStats(s);
      const msg = updated.isPublished
        ? "Track published!"
        : "Track is not published (moved to drafts).";
      setPublishStatus({ ok: updated.isPublished, text: msg });
      pushToast(msg);
    } catch (err) {
      pushToast(messageFrom(err, "Could not update visibility."));
    }
  };

  const confirmDelete = async () => {
    if (!deletingTrack || deletingBusy) return;
    setDeletingBusy(true);
    try {
      await deleteCreatorTrack(deletingTrack.id);
      setTracks((prev) => prev.filter((t) => t.id !== deletingTrack.id));
      setDeletingTrack(null);
      const s = await fetchCreatorStats();
      setStats(s);
      pushToast("Track deleted.");
    } catch (err) {
      pushToast(messageFrom(err, "Could not delete track."));
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setEditError("");
    try {
      const updated = await updateCreatorTrack(editing.id, {
        title: editing.title.trim(),
        artist_name: editing.artist.trim(),
        album_name: editing.album.trim(),
        genre: editing.genre.trim(),
        description: editing.description.trim(),
        license: editing.license.trim(),
        source_url: editing.sourceUrl.trim(),
      });
      setTracks((prev) => prev.map((t) => (t.id === editing.id ? updated : t)));
      setEditing(null);
      pushToast("Track updated.");
    } catch (err) {
      setEditError(messageFrom(err, "Could not save changes."));
    } finally {
      setSavingEdit(false);
    }
  };

  const initial = (user?.username?.[0] || "C").toUpperCase();

  return (
    <div className="space-y-8">
      {/* Studio Hero Header */}
      <section className="glass-panel relative overflow-hidden rounded-2xl p-6 md:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-magenta/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-neon/10 blur-3xl"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-magenta/40 bg-gradient-to-br from-magenta/20 to-neon/20 font-display text-2xl text-magenta shadow-[0_0_24px_rgba(255,43,214,0.22)]">
              {initial}
            </div>
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.26em] text-magenta">
                <Sparkles size={12} />
                Creator Studio
              </p>
              <h2 className="mt-1 font-display text-2xl tracking-wider md:text-3xl">
                {user?.username}&apos;s Workspace
              </h2>
              <p className="mt-0.5 text-xs text-mute">
                Upload releases, track listener engagement, and manage your catalog.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/profile"
              className="inline-flex items-center gap-2 rounded-full border border-edge bg-void/60 px-4 py-2 text-xs text-mute transition hover:border-neon/50 hover:text-ink"
            >
              <UserCog size={15} />
              Profile
            </Link>
            <button
              onClick={() => setTab("upload")}
              className="inline-flex items-center gap-2 rounded-full bg-neon px-5 py-2.5 text-sm font-semibold text-void shadow-[0_0_20px_rgba(0,229,255,0.4)] transition hover:scale-[1.02] hover:brightness-110"
            >
              <Upload size={16} />
              Upload Track
            </button>
          </div>
        </div>
      </section>

      {/* Overview Stats + Top Track */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard icon={Music2} label="Total Tracks" value={stats.total_tracks} />
          <StatCard icon={Eye} label="Published" value={stats.published_tracks} accent="text-neon" />
          <StatCard icon={BarChart3} label="Total Plays" value={stats.total_plays} accent="text-magenta" />
          <StatCard icon={Heart} label="Favourites" value={stats.total_favourites} accent="text-magenta" />
        </div>
      )}

      {!loading && topTrack && (
        <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl border-magenta/30 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <img
              src={topTrack.cover}
              alt=""
              className="h-14 w-14 shrink-0 rounded-xl border border-edge object-cover"
            />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-magenta">
                <Flame size={12} />
                Top Performing Track
              </p>
              <p className="truncate font-display text-base text-ink">{topTrack.title}</p>
              <p className="text-xs text-mute">
                {topTrack.playCount} {topTrack.playCount === 1 ? "play" : "plays"}
                {topTrack.genre ? ` · ${topTrack.genre}` : ""}
              </p>
            </div>
          </div>
          <Link
            to={`/track/${topTrack.id}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-edge bg-void/70 px-4 py-2 text-xs text-neon transition hover:border-neon/60"
          >
            <Disc3 size={14} />
            Open in 3D Deck
          </Link>
        </div>
      )}

      {publishStatus && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${
            publishStatus.ok
              ? "border-neon/40 bg-neon/10 text-neon"
              : "border-magenta/40 bg-magenta/10 text-magenta"
          }`}
        >
          {publishStatus.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-edge pb-3">
        <div className="flex gap-2">
          <button
            onClick={() => setTab("tracks")}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              tab === "tracks"
                ? "border border-neon/40 bg-neon/10 text-neon shadow-[0_0_12px_rgba(0,229,255,0.15)]"
                : "text-mute hover:text-ink"
            }`}
          >
            My Tracks ({tracks.length})
          </button>
          <button
            onClick={() => setTab("upload")}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              tab === "upload"
                ? "border border-magenta/40 bg-magenta/10 text-magenta shadow-[0_0_12px_rgba(255,43,214,0.15)]"
                : "text-mute hover:text-ink"
            }`}
          >
            Upload Music
          </button>
        </div>
      </div>

      {loading && <Loading label="Loading Creator Studio" />}
      {loadError && <ErrorState message={loadError} />}

      {/* Tab 1: My Tracks */}
      {!loading && !loadError && tab === "tracks" && (
        <section className="space-y-4">
          {tracks.length > 0 && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative max-w-sm flex-1">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter your tracks…"
                  className="w-full rounded-full border border-edge bg-panel/80 py-2 pl-9 pr-4 text-sm outline-none placeholder:text-mute focus:border-neon"
                />
              </div>
              <div className="flex gap-2 text-xs">
                {["all", "published", "draft"].map((key) => (
                  <button
                    key={key}
                    onClick={() => setVisibilityFilter(key)}
                    className={`rounded-full border px-3.5 py-1.5 capitalize transition ${
                      visibilityFilter === key
                        ? "border-neon/60 bg-neon/10 text-neon"
                        : "border-edge bg-panel/60 text-mute hover:text-ink"
                    }`}
                  >
                    {key === "draft" ? "Drafts" : key}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tracks.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center">
              <Disc3 size={36} className="mx-auto text-neon/70" />
              <h3 className="mt-3 font-display text-lg">No tracks uploaded yet</h3>
              <p className="mt-1 text-sm text-mute">
                Upload your first track to share it on SONIQ and experience it in 3D.
              </p>
              <button
                onClick={() => setTab("upload")}
                className="mt-5 rounded-full bg-neon px-6 py-2.5 text-sm font-medium text-void"
              >
                Upload your first track
              </button>
            </div>
          ) : filteredTracks.length === 0 ? (
            <div className="glass-panel rounded-2xl p-6 text-center text-sm text-mute">
              No tracks match your current filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTracks.map((track) => {
                const idx = tracks.findIndex((t) => t.id === track.id);
                const active = currentId === track.id;
                const playing = active && isPlaying;

                return (
                  <div
                    key={track.id}
                    className={`glass-panel group flex flex-col justify-between gap-4 rounded-xl p-4 transition sm:flex-row sm:items-center ${
                      active ? "border-neon/60 bg-neon/5" : "hover:border-neon/40"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <button
                        type="button"
                        onClick={() => (active ? togglePlay() : setQueueAndPlay(tracks, idx))}
                        aria-label={`${playing ? "Pause" : "Play"} ${track.title}`}
                        className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-edge"
                      >
                        <img src={track.cover} alt="" className="h-full w-full object-cover" />
                        <span
                          className={`absolute inset-0 grid place-items-center bg-void/60 transition ${
                            active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                          }`}
                        >
                          {playing ? (
                            <Pause size={18} className="text-neon" />
                          ) : (
                            <Play size={18} className="translate-x-0.5 text-neon" />
                          )}
                        </span>
                      </button>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/track/${track.id}`}
                            className={`truncate font-medium hover:text-neon ${
                              active ? "text-neon" : "text-ink"
                            }`}
                          >
                            {track.title}
                          </Link>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-wider ${
                              track.isPublished
                                ? "border border-neon/30 bg-neon/10 text-neon"
                                : "border border-edge bg-void text-mute"
                            }`}
                          >
                            {track.isPublished ? "Published" : "Draft"}
                          </span>
                        </div>
                        <p className="truncate text-xs text-mute">
                          {track.artist}
                          {track.album ? ` · ${track.album}` : ""}
                          {track.genre ? ` · ${track.genre}` : ""}
                          {track.duration ? ` · ${formatTime(track.duration)}` : ""}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-mute">
                          <Play size={11} className="text-neon" />
                          {track.playCount} {track.playCount === 1 ? "play" : "plays"}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Link
                        to={`/track/${track.id}`}
                        title="Open 3D Deck"
                        className="rounded-lg border border-edge bg-void/60 p-2 text-mute transition hover:border-neon/50 hover:text-neon"
                      >
                        <Disc3 size={16} />
                      </Link>
                      <ShareButton
                        title={`${track.title} — ${track.artist}`}
                        text={`Listen to "${track.title}" by ${track.artist} on SONIQ`}
                        url={`${window.location.origin}/track/${track.id}`}
                        size={16}
                        className="!rounded-lg !p-2"
                      />
                      <button
                        onClick={() => handleTogglePublish(track)}
                        title={track.isPublished ? "Move to drafts" : "Publish"}
                        className="rounded-lg border border-edge bg-void/60 p-2 text-mute transition hover:border-neon/50 hover:text-neon"
                      >
                        {track.isPublished ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                      <button
                        onClick={() => {
                          setEditError("");
                          setEditing({ ...track });
                        }}
                        title="Edit track details"
                        className="rounded-lg border border-edge bg-void/60 p-2 text-mute transition hover:border-neon/50 hover:text-neon"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => setDeletingTrack(track)}
                        title="Delete track"
                        className="rounded-lg border border-edge bg-void/60 p-2 text-mute transition hover:border-magenta/60 hover:text-magenta"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Tab 2: Upload Form + Live Release Preview */}
      {tab === "upload" && (
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
          <form onSubmit={handleUpload} className="glass-panel space-y-5 rounded-2xl p-6">
            <h3 className="font-display text-lg tracking-wider">Upload New Release</h3>
            {uploadError && <ErrorState message={uploadError} />}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="up-title" className="text-sm text-mute">
                  Song Title *
                </label>
                <input
                  id="up-title"
                  required
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="up-artist" className="text-sm text-mute">
                  Artist Name *
                </label>
                <input
                  id="up-artist"
                  required
                  maxLength={200}
                  value={artistName}
                  onChange={(e) => setArtistName(e.target.value)}
                  className="w-full rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="up-album" className="text-sm text-mute">
                  Album Name (or Single)
                </label>
                <input
                  id="up-album"
                  maxLength={200}
                  placeholder="Single"
                  value={albumName}
                  onChange={(e) => setAlbumName(e.target.value)}
                  className="w-full rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="up-genre" className="text-sm text-mute">
                  Genre
                </label>
                <input
                  id="up-genre"
                  list="soniq-genres"
                  maxLength={80}
                  placeholder="Electronic"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
                />
                <datalist id="soniq-genres">
                  {GENRE_SUGGESTIONS.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="up-desc" className="text-sm text-mute">
                Description
              </label>
              <textarea
                id="up-desc"
                rows={3}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell listeners about this track…"
                className="w-full rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
              />
            </div>

            {/* Dropzones */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label
                htmlFor="up-audio"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0] || null;
                  if (file) selectAudioFile(file);
                }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-edge bg-void/60 p-5 text-center transition hover:border-neon/60"
              >
                <FileAudio size={24} className="text-neon" />
                <span className="mt-2 text-sm font-medium text-ink">
                  {audioFile ? audioFile.name : "Drop or choose audio *"}
                </span>
                <span className="mt-1 text-[11px] text-mute">
                  {audioFile
                    ? `${(audioFile.size / (1024 * 1024)).toFixed(2)} MB`
                    : `MP3, WAV, OGG, FLAC, M4A · max ${MAX_AUDIO_MB} MB`}
                </span>
                <input
                  id="up-audio"
                  type="file"
                  accept=".mp3,.wav,.ogg,.flac,.m4a,.aac,audio/*"
                  onChange={onAudioChange}
                  className="sr-only"
                />
              </label>

              <label
                htmlFor="up-cover"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0] || null;
                  if (file) selectCoverFile(file);
                }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-edge bg-void/60 p-5 text-center transition hover:border-magenta/60"
              >
                <ImagePlus size={24} className="text-magenta" />
                <span className="mt-2 text-sm font-medium text-ink">
                  {coverFile ? coverFile.name : "Drop or choose cover art"}
                </span>
                <span className="mt-1 text-[11px] text-mute">
                  {coverFile
                    ? `${(coverFile.size / (1024 * 1024)).toFixed(2)} MB`
                    : `JPG, PNG, WEBP · max ${MAX_COVER_MB} MB`}
                </span>
                <input
                  id="up-cover"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/*"
                  onChange={onCoverChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="up-license" className="text-sm text-mute">
                  License
                </label>
                <input
                  id="up-license"
                  maxLength={200}
                  value={license}
                  onChange={(e) => setLicense(e.target.value)}
                  className="w-full rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="up-source" className="text-sm text-mute">
                  Source URL (optional)
                </label>
                <input
                  id="up-source"
                  type="url"
                  maxLength={500}
                  placeholder="https://..."
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  className="w-full rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-neon"
              />
              Publish immediately to the SONIQ library
            </label>

            {uploading && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-mute">
                  <span>Uploading…</span>
                  <span className="tabular-nums text-neon">{progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-edge">
                  <div
                    className="h-full bg-neon transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {publishStatus && (
              <div
                role="status"
                className={`rounded-xl border px-4 py-3 text-sm ${
                  publishStatus.ok
                    ? "border-neon/40 bg-neon/10 text-neon"
                    : "border-magenta/40 bg-magenta/10 text-magenta"
                }`}
              >
                {publishStatus.text}
              </div>
            )}

            <button
              type="submit"
              disabled={uploading}
              className="rounded-full bg-neon px-6 py-2.5 text-sm font-semibold text-void shadow-[0_0_18px_rgba(0,229,255,0.35)] transition hover:brightness-110 disabled:opacity-60"
            >
              {uploading ? `Uploading (${progress}%)…` : isPublished ? "Publish Track" : "Save Draft"}
            </button>
          </form>

          {/* Live Release Card Preview */}
          <aside className="glass-panel space-y-4 rounded-2xl p-5">
            <p className="text-xs uppercase tracking-[0.22em] text-mute">Live Card Preview</p>
            <div className="rounded-xl border border-edge bg-panel/80 p-3">
              <div className="aspect-square w-full overflow-hidden rounded-lg bg-void">
                <img
                  src={coverPreview || "/placeholder-cover.svg"}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="mt-3 truncate text-sm font-medium text-ink">
                {title.trim() || "Untitled Track"}
              </p>
              <p className="truncate text-xs text-mute">
                {artistName.trim() || user?.username || "Artist"}
              </p>
              <div className="mt-2 flex items-center justify-between text-[11px] text-mute">
                <span className="rounded-full border border-edge bg-void/60 px-2 py-0.5">
                  {genre.trim() || "Genre"}
                </span>
                <span>{isPublished ? "Public" : "Draft"}</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 grid place-items-center bg-void/80 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveEdit}
            className="glass-panel w-full max-w-lg space-y-4 rounded-2xl p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg tracking-wider">Edit Track</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-mute hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>
            {editError && <ErrorState message={editError} />}

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={editing.title}
                onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                placeholder="Song Title"
                className="rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
              />
              <input
                required
                value={editing.artist}
                onChange={(e) => setEditing((p) => ({ ...p, artist: e.target.value }))}
                placeholder="Artist Name"
                className="rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
              />
              <input
                value={editing.album}
                onChange={(e) => setEditing((p) => ({ ...p, album: e.target.value }))}
                placeholder="Album Name"
                className="rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
              />
              <input
                value={editing.genre}
                onChange={(e) => setEditing((p) => ({ ...p, genre: e.target.value }))}
                placeholder="Genre"
                className="rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
              />
            </div>

            <textarea
              rows={3}
              value={editing.description}
              onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
              placeholder="Description"
              className="w-full rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={editing.license}
                onChange={(e) => setEditing((p) => ({ ...p, license: e.target.value }))}
                placeholder="License"
                className="rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
              />
              <input
                type="url"
                value={editing.sourceUrl}
                onChange={(e) => setEditing((p) => ({ ...p, sourceUrl: e.target.value }))}
                placeholder="Source URL"
                className="rounded-md border border-edge bg-void px-3 py-2 text-sm outline-none focus:border-neon"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full border border-edge px-4 py-2 text-sm text-mute hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-full bg-neon px-5 py-2 text-sm font-medium text-void disabled:opacity-60"
              >
                {savingEdit ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingTrack && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 grid place-items-center bg-void/80 p-4 backdrop-blur-sm"
        >
          <div className="glass-panel w-full max-w-sm space-y-4 rounded-2xl p-6">
            <h3 className="font-display text-lg tracking-wider text-magenta">Delete Track?</h3>
            <p className="text-sm text-mute">
              Are you sure you want to delete{" "}
              <span className="text-ink">&ldquo;{deletingTrack.title}&rdquo;</span>? This cannot
              be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTrack(null)}
                disabled={deletingBusy}
                className="rounded-full border border-edge px-4 py-2 text-sm text-mute hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deletingBusy}
                className="rounded-full bg-magenta px-5 py-2 text-sm font-medium text-void disabled:opacity-60"
              >
                {deletingBusy ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}