import { Outlet } from "react-router-dom";
import { Bell, LogOut } from "lucide-react";
import Sidebar from "../components/admin/Sidebar";
import { useAuth } from "../context/AuthContext";

function AdminLayout() {
  const { admin, logout } = useAuth();

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 bg-canvas">
        <div className="flex items-center justify-end gap-3 px-8 pt-6">
          <button
            aria-label="Notifications"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white"
          >
            <Bell size={16} />
          </button>
          <div
            title={admin.email}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-blush font-semibold uppercase"
          >
            {admin.name.charAt(0)}
          </div>
          <button
            onClick={logout}
            aria-label="Log out"
            title="Log out"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white hover:bg-blush-soft"
          >
            <LogOut size={16} />
          </button>
        </div>
        <main className="px-8 pb-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
