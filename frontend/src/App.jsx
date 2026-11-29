import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import { CreatorRoute, GuestRoute, ProtectedRoute } from "./components/RouteGuards";
import Home from "./pages/Home";
import Browse from "./pages/Browse";
import Search from "./pages/Search";
import TrackDetail from "./pages/TrackDetail";
import Library from "./pages/Library";
import PlaylistDetail from "./pages/PlaylistDetail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CreatorLogin from "./pages/CreatorLogin";
import CreatorRegister from "./pages/CreatorRegister";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";

function CreatorPlaceholder() {
  return (
    <div className="glass-panel rounded-2xl p-8">
      <p className="text-xs uppercase tracking-[0.25em] text-magenta">Creator Studio</p>
      <h2 className="mt-2 font-display text-2xl tracking-wider">Welcome to your Studio</h2>
      <p className="mt-2 text-sm text-mute">
        Creator authentication is active. Upload and track management will be added in Phase 4.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/browse" element={<Browse />} />
        <Route path="/search" element={<Search />} />
        <Route path="/track/:id" element={<TrackDetail />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/library" element={<Library />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/playlist/:id" element={<PlaylistDetail />} />
        </Route>

        <Route element={<CreatorRoute />}>
          <Route path="/creator" element={<CreatorPlaceholder />} />
        </Route>

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/creator/login" element={<CreatorLogin />} />
          <Route path="/creator/register" element={<CreatorRegister />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}