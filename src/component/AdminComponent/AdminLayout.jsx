import { useState, useRef, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../GlobalComponent/AuthProvider";
import AdminSidebar from "./AdminSidebar";
import { Bell, Menu, X } from "lucide-react";

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event) => {
      const hamburgerButton = event.target.closest(
        'button[aria-label*="sidebar"]'
      );
      if (hamburgerButton) return;
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target) &&
        sidebarOpen
      ) {
        setSidebarOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [sidebarOpen]);

  const { logout, user } = useAuth();
  const handleLogout = async () => {
    await logout();
    navigate("/auth/login");
  };

  return (
    <div className="min-h-screen bg-[#f0f4f8] flex">
      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={`
          fixed top-0 left-0 bottom-0 w-64 z-40 transform transition-transform duration-300 ease-in-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0 md:static md:z-auto md:flex-shrink-0
        `}
      >
        <AdminSidebar user={user} onLogoutClick={handleLogout} />
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 px-4 md:px-6 py-3 flex items-center gap-4 sticky top-0 z-20 shadow-sm">
          {/* Mobile Menu Toggle */}
          <button
            aria-label="Open sidebar"
            className="md:hidden p-2 rounded-lg hover:bg-gray-100 text-gray-600"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <button className="font-semibold text-slate-700" onClick={()=>navigate("/admin/dashboard")}>HeyDoctor Admin</button>
          <button className="ml-auto" aria-label="Notifications" onClick={()=>navigate("/admin/notifications")}><Bell size={19}/></button>
          <button className="truncate max-w-48 text-sm" onClick={()=>navigate("/admin/settings")}>{user?.fullname || user?.email}</button>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 md:p-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
