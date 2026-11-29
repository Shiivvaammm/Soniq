import { ApiError, refreshSession, request } from "./client";
import { adaptTrack, clearTracksCache } from "./tracksApi";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function adaptCreatorTrack(t) {
  if (!t) return null;
  return {
    ...adaptTrack(t),
    description: t.description ?? "",
    playCount: t.play_count ?? 0,
    isPublished: t.is_published ?? true,
    createdAt: t.created_at ?? null,
  };
}

export const fetchCreatorStats = () => request("/api/creator/stats");

export async function fetchCreatorTracks() {
  const rows = await request("/api/creator/tracks");
  return rows.map(adaptCreatorTrack);
}

function formatUploadDetail(detail) {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => {
        const field = Array.isArray(d.loc) ? d.loc.filter((p) => p !== "body").join(".") : "";
        const message = String(d.msg ?? "").replace(/^Value error, /, "");
        return field ? `${field}: ${message}` : message;
      })
      .join(". ");
  }
  return "Upload failed. Please check your files and try again.";
}

function sendMultipart(formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}/api/creator/tracks`);
    xhr.withCredentials = true;
    xhr.timeout = 180000; // 3 minutes

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && typeof onProgress === "function") {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      let data = null;
      if (xhr.responseText) {
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          // leave data as null for non-JSON error responses
        }
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        reject(new ApiError(xhr.status, formatUploadDetail(data?.detail), data));
      }
    };

    xhr.onerror = () =>
      reject(new ApiError(0, "Network error during upload. Please try again."));

    xhr.ontimeout = () =>
      reject(new ApiError(0, "Upload timed out. The server may be waking up—please try again."));

    xhr.send(formData);
  });
}

export async function uploadCreatorTrack(formData, onProgress) {
  try {
    const created = await sendMultipart(formData, onProgress);
    clearTracksCache();
    return adaptCreatorTrack(created);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      const refreshed = await refreshSession();
      if (refreshed) {
        const created = await sendMultipart(formData, onProgress);
        clearTracksCache();
        return adaptCreatorTrack(created);
      }
    }
    throw err;
  }
}

export async function updateCreatorTrack(trackId, payload) {
  const updated = await request(`/api/creator/tracks/${trackId}`, {
    method: "PATCH",
    body: payload,
  });
  clearTracksCache();
  return adaptCreatorTrack(updated);
}

export async function deleteCreatorTrack(trackId) {
  await request(`/api/creator/tracks/${trackId}`, { method: "DELETE" });
  clearTracksCache();
}