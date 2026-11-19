import { request } from "./client";
import { adaptTrack } from "./tracksApi";

// ----- favourites -----
export const fetchFavourites = async () =>
  (await request("/api/favourites")).map(adaptTrack);
export const addFavourite = (trackId) =>
  request(`/api/favourites/${trackId}`, { method: "PUT" });
export const removeFavourite = (trackId) =>
  request(`/api/favourites/${trackId}`, { method: "DELETE" });

// ----- playlists -----
export const fetchPlaylists = () => request("/api/playlists");
export const createPlaylist = (data) =>
  request("/api/playlists", { method: "POST", body: data });
export async function fetchPlaylist(id) {
  const playlist = await request(`/api/playlists/${id}`);
  return { ...playlist, tracks: playlist.tracks.map(adaptTrack) };
}
export const updatePlaylist = (id, data) =>
  request(`/api/playlists/${id}`, { method: "PATCH", body: data });
export const deletePlaylist = (id) =>
  request(`/api/playlists/${id}`, { method: "DELETE" });
export const addTrackToPlaylist = (playlistId, trackId) =>
  request(`/api/playlists/${playlistId}/tracks`, {
    method: "POST",
    body: { track_id: trackId },
  });
export const removeTrackFromPlaylist = (playlistId, trackId) =>
  request(`/api/playlists/${playlistId}/tracks/${trackId}`, { method: "DELETE" });
export const reorderPlaylist = (playlistId, trackIds) =>
  request(`/api/playlists/${playlistId}/order`, {
    method: "PUT",
    body: { track_ids: trackIds },
  });

// ----- listening -----
export const recordPlay = (trackId) =>
  request("/api/plays", { method: "POST", body: { track_id: trackId } });
export async function fetchHistory(limit = 12) {
  return (await request(`/api/history?limit=${limit}`)).map(adaptTrack);
}