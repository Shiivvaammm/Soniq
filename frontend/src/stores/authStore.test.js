import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("../api/authApi", () => ({
  me: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
}));

import * as authApi from "../api/authApi";
import { useAuthStore } from "./authStore";

const user = { id: 1, email: "a@b.co", username: "ab", role: "listener" };

beforeEach(() => {
  vi.resetAllMocks();
  useAuthStore.setState({ user: null, status: "loading" });
});

describe("checkSession", () => {
  it("becomes authenticated when the server returns a user", async () => {
    authApi.me.mockResolvedValue(user);
    expect(await useAuthStore.getState().checkSession()).toBe(true);
    expect(useAuthStore.getState()).toMatchObject({ user, status: "authenticated" });
  });

  it("becomes anonymous when the server says nobody is logged in", async () => {
    authApi.me.mockResolvedValue(null);
    expect(await useAuthStore.getState().checkSession()).toBe(false);
    expect(useAuthStore.getState()).toMatchObject({ user: null, status: "anonymous" });
  });

  it("falls back to anonymous if the first check can't reach the server", async () => {
    authApi.me.mockRejectedValue(new Error("network"));
    expect(await useAuthStore.getState().checkSession()).toBe(false);
    expect(useAuthStore.getState().status).toBe("anonymous");
  });

  it("keeps a logged-in user logged in through a network hiccup", async () => {
    useAuthStore.setState({ user, status: "authenticated" });
    authApi.me.mockRejectedValue(new Error("network"));
    expect(await useAuthStore.getState().checkSession()).toBe(true);
    expect(useAuthStore.getState()).toMatchObject({ user, status: "authenticated" });
  });
});

describe("login / register / logout", () => {
  it("login stores the user the server returned", async () => {
    authApi.login.mockResolvedValue(user);
    await useAuthStore.getState().login({ email: "a@b.co", password: "pw" });
    expect(authApi.login).toHaveBeenCalledWith({ email: "a@b.co", password: "pw" });
    expect(useAuthStore.getState()).toMatchObject({ user, status: "authenticated" });
  });

  it("a failed login rethrows and leaves the user logged out", async () => {
    useAuthStore.setState({ status: "anonymous" });
    authApi.login.mockRejectedValue(new Error("Invalid email or password"));
    await expect(useAuthStore.getState().login({})).rejects.toThrow("Invalid email");
    expect(useAuthStore.getState()).toMatchObject({ user: null, status: "anonymous" });
  });

  it("register stores the new user", async () => {
    authApi.register.mockResolvedValue(user);
    await useAuthStore.getState().register({ username: "ab" });
    expect(useAuthStore.getState()).toMatchObject({ user, status: "authenticated" });
  });

  it("logout clears the user", async () => {
    useAuthStore.setState({ user, status: "authenticated" });
    authApi.logout.mockResolvedValue(null);
    await useAuthStore.getState().logout();
    expect(useAuthStore.getState()).toMatchObject({ user: null, status: "anonymous" });
  });

  it("logout still signs out locally if the request fails", async () => {
    useAuthStore.setState({ user, status: "authenticated" });
    authApi.logout.mockRejectedValue(new Error("network"));
    await useAuthStore.getState().logout();
    expect(useAuthStore.getState()).toMatchObject({ user: null, status: "anonymous" });
  });

  it("expireSession clears the user", () => {
    useAuthStore.setState({ user, status: "authenticated" });
    useAuthStore.getState().expireSession();
    expect(useAuthStore.getState()).toMatchObject({ user: null, status: "anonymous" });
  });
});