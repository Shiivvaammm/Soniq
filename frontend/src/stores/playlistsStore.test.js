import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("../api/libraryApi", () => ({
  fetchPlaylists: vi.fn(),
  createPlaylist: vi.fn(),
}));

import * as api from "../api/libraryApi";
import { useAuthStore } from "./authStore";
import { usePlaylistsStore } from "./playlistsStore";

const playlist = (id, extra = {}) => ({
  id,
  name: `P${id}`,
  is_public: false,
  track_count: 0,
  ...extra,
});

beforeEach(() => {
  vi.resetAllMocks();
  useAuthStore.setState({ user: { id: 1, username: "ab" }, status: "authenticated" });
  usePlaylistsStore.setState({ playlists: [], status: "idle" });
});

describe("playlistsStore", () => {
  it("load stores the playlists", async () => {
    api.fetchPlaylists.mockResolvedValue([playlist(1), playlist(2)]);
    await usePlaylistsStore.getState().load();
    expect(usePlaylistsStore.getState().playlists).toHaveLength(2);
    expect(usePlaylistsStore.getState().status).toBe("ready");
  });

  it("create puts the new playlist first and returns it", async () => {
    usePlaylistsStore.setState({ playlists: [playlist(1)], status: "ready" });
    api.createPlaylist.mockResolvedValue(playlist(2));

    const created = await usePlaylistsStore.getState().create({ name: "P2" });
    expect(created.id).toBe(2);
    expect(usePlaylistsStore.getState().playlists.map((p) => p.id)).toEqual([2, 1]);
  });

  it("replace swaps one playlist by id", () => {
    usePlaylistsStore.setState({ playlists: [playlist(1), playlist(2)] });
    usePlaylistsStore.getState().replace(playlist(2, { track_count: 5 }));
    const { playlists } = usePlaylistsStore.getState();
    expect(playlists[1].track_count).toBe(5);
    expect(playlists[0].track_count).toBe(0);
  });

  it("remove drops one playlist", () => {
    usePlaylistsStore.setState({ playlists: [playlist(1), playlist(2)] });
    usePlaylistsStore.getState().remove(1);
    expect(usePlaylistsStore.getState().playlists.map((p) => p.id)).toEqual([2]);
  });

  it("clear empties the list", () => {
    usePlaylistsStore.setState({ playlists: [playlist(1)], status: "ready" });
    usePlaylistsStore.getState().clear();
    expect(usePlaylistsStore.getState()).toMatchObject({ playlists: [], status: "idle" });
  });
});