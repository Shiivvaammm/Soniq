import { ApiError } from "../api/client";

// Server messages ("Track already in playlist") are written for people, so show them.
export const messageFrom = (err, fallback) =>
  err instanceof ApiError ? err.message : fallback;