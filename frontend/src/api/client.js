const API_BASE_URL = import.meta.env.VITE_API_URL || "";

export class ApiError extends Error {
  constructor(status, message, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status; // 0 means "couldn't reach the server"
    this.data = data;
  }
}

// A 401 from these is a real answer (wrong password, no session...), not an
// expired cookie, so they never trigger refresh-and-retry.
const NO_REFRESH = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/creator/login",
  "/api/auth/creator/register",
  "/api/auth/refresh",
  "/api/auth/logout",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/verify-email",
]);

let onSessionExpired = () => {};
export function setSessionExpiredHandler(fn) {
  onSessionExpired = fn ?? (() => {});
}

// ---------- refresh ----------
let refreshPromise = null;

const postRefresh = () =>
  fetch(`${API_BASE_URL}/api/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });

// Returns true (refreshed), false (the server refused) or null (server unreachable).
// Callers share one in-flight request, so three simultaneous 401s cause one refresh.
export function refreshSession() {
  refreshPromise ??= (async () => {
    try {
      // Web Locks: if two tabs refresh at once, the second waits, then sends the
      // NEW cookie. Without this it would replay a rotated token, and the server
      // would (correctly) end every session as a suspected theft.
      const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
      const res = locks?.request
        ? await locks.request("soniq-refresh", postRefresh)
        : await postRefresh();
      return res.ok;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

// ---------- helpers ----------
// FastAPI's `detail` is a string for our own errors and an array for validation errors.
function formatDetail(detail) {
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
  return "Something went wrong.";
}

async function parseBody(res) {
  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ---------- the one function everything uses ----------
export async function request(path, { method = "GET", body, retried = false } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include", // always send the session cookies
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }

  if (res.status === 401 && !retried && !NO_REFRESH.has(path)) {
    const refreshed = await refreshSession();
    if (refreshed) return request(path, { method, body, retried: true });
    if (refreshed === false) onSessionExpired(); // refused, so the session is truly over
    // refreshed === null (network blip): don't log anyone out over that
  }

  const data = await parseBody(res);
  if (!res.ok) throw new ApiError(res.status, formatDetail(data?.detail), data);
  return data;
}