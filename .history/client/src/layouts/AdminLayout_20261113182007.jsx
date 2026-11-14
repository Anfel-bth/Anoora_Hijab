import { Outlet } from "react-router-dom";
import { Bell } from "lucide-react";
import Sidebar from "../components/admin/Sidebar";

function AdminLayout() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 bg-canvas">
        <div className="flex justify-end gap-3 px-8 pt-6">
          <button className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white">
            <Bell size={16} />
          </button>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blush font-semibold">
            A
          </div>
        </div>
        <main className="px-8 pb-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
