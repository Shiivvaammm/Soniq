import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("./client", () => ({ request: vi.fn() }));

import { request } from "./client";
import { adaptTrack, clearTracksCache, fetchTracks } from "./tracksApi";

const apiTrack = (id) => ({
  id,
  title: `T${id}`,
  artist: { id: 1, name: "Aria" },
  album: { id: 1, title: "Night" },
  genre: "Electronic",
  duration_seconds: 120,
  license: "CC0",
  source_url: "https://example.com/source",
  cover_url: "/media/covers/c.jpg",
  stream_url: `/api/tracks/${id}/stream`,
});

beforeEach(() => {
  vi.resetAllMocks();
  clearTracksCache();
});

describe("adaptTrack", () => {
  it("maps the API shape to the flat shape the components use", () => {
    expect(adaptTrack(apiTrack(7))).toEqual({
      id: 7,
      title: "T7",
      artist: "Aria",
      album: "Night",
      genre: "Electronic",
      description: "",
      duration: 120,
      license: "CC0",
      sourceUrl: "https://example.com/source",
      playCount: 0,
      isPublished: true,
      creatorId: null,
      cover: "/media/covers/c.jpg",
      audio: "/api/tracks/7/stream",
      artistId: 1, 
      albumId: 1,
    });
  });

  it("fills in safe defaults for missing optional fields", () => {
    const minimal = {
      id: 1,
      title: "X",
      artist: { id: 1, name: "A" },
      stream_url: "/api/tracks/1/stream",
    };
    expect(adaptTrack(minimal)).toMatchObject({
      album: "",
      genre: "",
      description: "",
      license: "",
      sourceUrl: "",
      duration: null,
      playCount: 0,
      isPublished: true,
      creatorId: null,
      cover: "/placeholder-cover.svg",
      artistId: 1, 
      albumId: null,
    });
  });
});

describe("fetchTracks", () => {
  it("keeps fetching pages until it has every track", async () => {
    request
      .mockResolvedValueOnce({ items: [apiTrack(1), apiTrack(2)], total: 3, limit: 100, offset: 0 })
      .mockResolvedValueOnce({ items: [apiTrack(3)], total: 3, limit: 100, offset: 2 });

    const tracks = await fetchTracks();
    expect(tracks.map((t) => t.id)).toEqual([1, 2, 3]);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][0]).toContain("offset=2");
  });

  it("caches a successful result", async () => {
    request.mockResolvedValue({ items: [apiTrack(1)], total: 1, limit: 100, offset: 0 });
    await fetchTracks();
    await fetchTracks();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("does not cache a failure, so a retry can succeed", async () => {
    request.mockRejectedValueOnce(new Error("boom"));
    await expect(fetchTracks()).rejects.toThrow("boom");

    request.mockResolvedValueOnce({ items: [apiTrack(1)], total: 1, limit: 100, offset: 0 });
    expect(await fetchTracks()).toHaveLength(1);
  });
});