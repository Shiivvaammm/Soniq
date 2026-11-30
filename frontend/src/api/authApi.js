import { ApiError, request } from "./client";

export const register = (data) => request("/api/auth/register", { method: "POST", body: data });
export const login = (data) => request("/api/auth/login", { method: "POST", body: data });
export const creatorRegister = (data) =>
  request("/api/auth/creator/register", { method: "POST", body: data });
export const creatorLogin = (data) =>
  request("/api/auth/creator/login", { method: "POST", body: data });
export const logout = () => request("/api/auth/logout", { method: "POST" });
export const forgotPassword = (email) =>
  request("/api/auth/forgot-password", { method: "POST", body: { email } });
export const resetPassword = (data) =>
  request("/api/auth/reset-password", { method: "POST", body: data });
export const verifyEmail = (token) =>
  request("/api/auth/verify-email", { method: "POST", body: { token } });
export const resendVerification = () =>
  request("/api/auth/resend-verification", { method: "POST" });

// "Who am I?" Returns the user, or null when nobody is logged in.
// This is the ONLY way the app learns about authentication.
export async function me() {
  try {
    return await request("/api/auth/me");
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err; // network or server errors are different from "not logged in"
  }
}