import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import PlayerBar from "./PlayerBar";
import QueuePanel from "./QueuePanel";
import LoginPrompt from "./LoginPrompt";
import AddToPlaylistDialog from "./AddToPlaylistDialog";
import Toaster from "./Toaster";
import VerificationBanner from "./VerificationBanner";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";

export default function Layout() {
  useKeyboardShortcuts();

  return (
    <div className="flex min-h-full">
      <Sidebar />
      <div className="min-w-0 flex-1 pb-36 md:pb-28">
        <TopBar />
        <main className="p-4 md:p-6">
          <VerificationBanner />
          <Outlet />
        </main>
      </div>
      <QueuePanel />
      <PlayerBar />
      <LoginPrompt />
      <AddToPlaylistDialog />
      <Toaster />
    </div>
  );
}