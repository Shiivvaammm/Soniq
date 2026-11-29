import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { Loading } from "./States";

// Convenience for the UI only. The server still protects the data itself.
export function ProtectedRoute() {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();

  if (status === "loading") return <Loading label="Checking session" />;
  if (status === "anonymous") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

export function CreatorRoute() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (status === "loading") return <Loading label="Checking session" />;
  if (status === "anonymous") {
    return <Navigate to="/creator/login" replace state={{ from: location }} />;
  }
  if (user?.role !== "creator") {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

// Login and register make no sense when you're already logged in.
export function GuestRoute() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (status === "loading") return <Loading label="Checking session" />;
  if (status === "authenticated") {
    const fallback = user?.role === "creator" && location.pathname.startsWith("/creator")
      ? "/creator"
      : "/";
    return <Navigate to={location.state?.from ?? fallback} replace />;
  }
  return <Outlet />;
}