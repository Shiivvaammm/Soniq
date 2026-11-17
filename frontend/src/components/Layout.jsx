import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import PlayerBar from "./PlayerBar";

export default function Layout() {
  return (
    <div className="flex min-h-full">
      <Sidebar />
      <div className="min-w-0 flex-1 pb-36 md:pb-28">
        <TopBar />
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
      <PlayerBar />
    </div>
  );
}