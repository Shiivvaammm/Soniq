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
import CreatorDashboard from "./pages/CreatorDashboard";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail"
import Stage from "./pages/Stage";
import ArtistDetail from "./pages/ArtistDetail";
import AlbumDetail from "./pages/AlbumDetail";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/browse" element={<Browse />} />
        <Route path="/search" element={<Search />} />
        <Route path="/track/:id" element={<TrackDetail />} />
        <Route path="/stage" element={<Stage />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/artist/:id" element={<ArtistDetail />} />
        <Route path="/album/:id" element={<AlbumDetail />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/library" element={<Library />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/playlist/:id" element={<PlaylistDetail />} />
        </Route>

        <Route element={<CreatorRoute />}>
          <Route path="/creator" element={<CreatorDashboard />} />
        </Route>

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/creator/login" element={<CreatorLogin />} />
          <Route path="/creator/register" element={<CreatorRegister />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}