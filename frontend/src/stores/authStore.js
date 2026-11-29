import { create } from "zustand";
import * as authApi from "../api/authApi";

export const useAuthStore = create((set, get) => ({
  user: null,
  // "loading" until the first /me answer arrives, then "authenticated" or "anonymous".
  status: "loading",

  // Asks the server who is logged in. Returns true if somebody is.
  checkSession: async () => {
    try {
      const user = await authApi.me();
      set(user ? { user, status: "authenticated" } : { user: null, status: "anonymous" });
      return Boolean(user);
    } catch {
      // Server down or a network blip. Don't log anyone out because of it.
      if (get().status === "loading") set({ status: "anonymous" });
      return get().status === "authenticated";
    }
  },

  // Errors (wrong password, duplicate email...) propagate so the form can show them.
  login: async (credentials) => {
    const user = await authApi.login(credentials);
    set({ user, status: "authenticated" });
    return user;
  },

  register: async (data) => {
    const user = await authApi.register(data);
    set({ user, status: "authenticated" });
    return user;
  },

  creatorLogin: async (credentials) => {
    const user = await authApi.creatorLogin(credentials);
    set({ user, status: "authenticated" });
    return user;
  },

  creatorRegister: async (data) => {
    const user = await authApi.creatorRegister(data);
    set({ user, status: "authenticated" });
    return user;
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      /* sign out locally even if the request failed */
    }
    set({ user: null, status: "anonymous" });
  },

  // Called by the API client when the server refuses to refresh the session.
  expireSession: () => set({ user: null, status: "anonymous" }),
}));