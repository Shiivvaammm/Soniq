import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ApiError, request, setSessionExpiredHandler } from "./client";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const empty = (status) => new Response(null, { status });

let fetchMock;
let expired;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  expired = vi.fn();
  setSessionExpiredHandler(expired);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("request", () => {
  it("returns parsed JSON and always sends cookies", async () => {
    fetchMock.mockResolvedValueOnce(json({ hello: "world" }));
    expect(await request("/api/x")).toEqual({ hello: "world" });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/x",
      expect.objectContaining({ method: "GET", credentials: "include" })
    );
  });

  it("returns null for a 204", async () => {
    fetchMock.mockResolvedValueOnce(empty(204));
    expect(await request("/api/auth/logout", { method: "POST" })).toBeNull();
  });

  it("throws an ApiError carrying the server's message", async () => {
    fetchMock.mockResolvedValueOnce(json({ detail: "Email already registered" }, 409));
    await expect(request("/api/auth/register", { method: "POST", body: {} })).rejects.toMatchObject({
      name: "ApiError",
      status: 409,
      message: "Email already registered",
    });
  });

  it("turns validation error arrays into a readable message", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ detail: [{ loc: ["body", "email"], msg: "value is not a valid email address" }] }, 422)
    );
    await expect(request("/api/auth/register", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 422,
      message: "email: value is not a valid email address",
    });
  });

  it("reports an unreachable server as status 0", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const err = await request("/api/x").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(0);
  });
});

describe("refresh and retry", () => {
  it("refreshes after a 401 and retries the original request once", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ detail: "Not authenticated" }, 401)) // /me
      .mockResolvedValueOnce(json({ id: 1 })) // /refresh
      .mockResolvedValueOnce(json({ id: 1, username: "ab" })); // /me again

    expect(await request("/api/auth/me")).toEqual({ id: 1, username: "ab" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1][0]).toBe("/api/auth/refresh");
    expect(fetchMock.mock.calls[1][1].method).toBe("POST");
    expect(expired).not.toHaveBeenCalled();
  });

  it("reports an expired session when the server refuses to refresh", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ detail: "Not authenticated" }, 401))
      .mockResolvedValueOnce(json({ detail: "Session expired" }, 401));

    await expect(request("/api/auth/me")).rejects.toMatchObject({ status: 401 });
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it("does not log anyone out when the refresh fails because of the network", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ detail: "Not authenticated" }, 401))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(request("/api/auth/me")).rejects.toMatchObject({ status: 401 });
    expect(expired).not.toHaveBeenCalled();
  });

  it("shares one refresh between simultaneous 401s", async () => {
    let refreshed = false;
    fetchMock.mockImplementation(async (url) => {
      if (url === "/api/auth/refresh") {
        refreshed = true;
        return json({ id: 1 });
      }
      return refreshed ? json({ ok: true }) : json({ detail: "Not authenticated" }, 401);
    });

    await Promise.all([request("/api/a"), request("/api/b")]);

    const refreshCalls = fetchMock.mock.calls.filter(([url]) => url === "/api/auth/refresh");
    expect(refreshCalls).toHaveLength(1);
  });

  it("never tries to refresh after a failed login", async () => {
    fetchMock.mockResolvedValueOnce(json({ detail: "Invalid email or password" }, 401));

    await expect(
      request("/api/auth/login", { method: "POST", body: { email: "a@b.co", password: "x" } })
    ).rejects.toMatchObject({ status: 401, message: "Invalid email or password" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(expired).not.toHaveBeenCalled();
  });
});