import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("../api/libraryApi", () => ({
  fetchFavourites: vi.fn(),
  addFavourite: vi.fn(),
  removeFavourite: vi.fn(),
}));

import * as api from "../api/libraryApi";
import { useAuthStore } from "./authStore";
import { useFavouritesStore } from "./favouritesStore";

const track = (id) => ({ id, title: `T${id}` });

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.resetAllMocks();
  useAuthStore.setState({ user: { id: 1, username: "ab" }, status: "authenticated" });
  useFavouritesStore.setState({ tracks: [], ids: {}, status: "idle" });
});

describe("load", () => {
  it("fills the list and the id lookup", async () => {
    api.fetchFavourites.mockResolvedValue([track(1), track(2)]);
    await useFavouritesStore.getState().load();
    const s = useFavouritesStore.getState();
    expect(s.tracks).toHaveLength(2);
    expect(s.ids).toEqual({ 1: true, 2: true });
    expect(s.status).toBe("ready");
  });

  it("does nothing when logged out", async () => {
    useAuthStore.setState({ user: null, status: "anonymous" });
    await useFavouritesStore.getState().load();
    expect(api.fetchFavourites).not.toHaveBeenCalled();
    expect(useFavouritesStore.getState().status).toBe("idle");
  });

  it("ignores the result if the user changed while it was loading", async () => {
    const d = deferred();
    api.fetchFavourites.mockReturnValue(d.promise);
    const loading = useFavouritesStore.getState().load();

    useAuthStore.setState({ user: { id: 2, username: "other" } });
    d.resolve([track(1)]);
    await loading;

    expect(useFavouritesStore.getState().tracks).toEqual([]);
  });

  it("reports an error status when the request fails", async () => {
    api.fetchFavourites.mockRejectedValue(new Error("boom"));
    await useFavouritesStore.getState().load();
    expect(useFavouritesStore.getState().status).toBe("error");
  });
});

describe("toggle", () => {
  it("adds optimistically, then confirms with the server", async () => {
    const d = deferred();
    api.addFavourite.mockReturnValue(d.promise);

    const result = useFavouritesStore.getState().toggle(track(1));
    expect(useFavouritesStore.getState().ids[1]).toBe(true); // shown before the server answers

    d.resolve(null);
    expect(await result).toBe(true);
    expect(api.addFavourite).toHaveBeenCalledWith(1);
    expect(useFavouritesStore.getState().tracks.map((t) => t.id)).toEqual([1]);
  });

  it("removes a track that is already a favourite", async () => {
    useFavouritesStore.setState({ tracks: [track(1)], ids: { 1: true } });
    api.removeFavourite.mockResolvedValue(null);

    expect(await useFavouritesStore.getState().toggle(track(1))).toBe(true);
    expect(api.removeFavourite).toHaveBeenCalledWith(1);
    expect(useFavouritesStore.getState().tracks).toEqual([]);
    expect(useFavouritesStore.getState().ids).toEqual({});
  });

  it("rolls back and reports failure when the server refuses", async () => {
    api.addFavourite.mockRejectedValue(new Error("boom"));

    expect(await useFavouritesStore.getState().toggle(track(1))).toBe(false);
    expect(useFavouritesStore.getState().ids).toEqual({});
    expect(useFavouritesStore.getState().tracks).toEqual([]);
  });

  it("ignores a second tap while the first request is still in flight", async () => {
    const d = deferred();
    api.addFavourite.mockReturnValue(d.promise);

    const first = useFavouritesStore.getState().toggle(track(1));
    const second = await useFavouritesStore.getState().toggle(track(1));
    expect(second).toBeNull();

    d.resolve(null);
    await first;
    expect(api.addFavourite).toHaveBeenCalledTimes(1);
  });
});

describe("clear", () => {
  it("empties everything", () => {
    useFavouritesStore.setState({ tracks: [track(1)], ids: { 1: true }, status: "ready" });
    useFavouritesStore.getState().clear();
    expect(useFavouritesStore.getState()).toMatchObject({ tracks: [], ids: {}, status: "idle" });
  });
});