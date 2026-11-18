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

// Login and register make no sense when you're already logged in.
export function GuestRoute() {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();

  if (status === "loading") return <Loading label="Checking session" />;
  if (status === "authenticated") {
    // Send them back to where they were headed before being asked to log in.
    return <Navigate to={location.state?.from ?? "/"} replace />;
  }
  return <Outlet />;
}