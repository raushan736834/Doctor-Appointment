import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  UserCheck,
  Stethoscope,
  Users,
  CalendarDays,
  CreditCard,
  Tags,
  Bell,
  MessageSquare,
  ClipboardList,
  Settings,
  LogOut,
  Activity,
} from "lucide-react";

const navItems = [
  { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  {
    label: "Doctor Verification",
    path: "/admin/doctor-verification",
    icon: UserCheck,
  },
  { label: "Doctor directory", path: "/admin/directory", icon: Users },
  { label: "Import doctors", path: "/admin/doctors", icon: Stethoscope },
  { label: "Patients", path: "/admin/patients", icon: Users },
  { label: "Appointments", path: "/admin/appointments", icon: CalendarDays },
  {
    label: "Payments & Refunds",
    path: "/admin/payments",
    icon: CreditCard,
  },
  { label: "Specializations", path: "/admin/specializations", icon: Tags },
  { label: "Notifications", path: "/admin/notifications", icon: Bell },
  {
    label: "Support & Complaints",
    path: "/admin/support",
    icon: MessageSquare,

  },
  { label: "Audit Logs", path: "/admin/audit-logs", icon: ClipboardList },
  { label: "Settings", path: "/admin/settings", icon: Settings },
];

const AdminSidebar = ({ user, onLogoutClick }) => {
  return (
    <div className="flex flex-col h-full bg-[#0f172a] text-white">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg">
          <Activity size={18} className="text-white" />
        </div>
        <div>
          <p className="text-base font-bold tracking-tight text-white">
            HeyDoctor
          </p>
          <p className="text-[10px] text-slate-400 font-medium tracking-widest uppercase">
            Admin Panel
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5 scrollbar-hide">
        {navItems.map(({ label, path, icon: Icon, badge }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative
              ${
                isActive
                  ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-900/40"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={17}
                  className={
                    isActive
                      ? "text-white"
                      : "text-slate-400 group-hover:text-white transition-colors"
                  }
                />
                <span className="flex-1">{label}</span>
                {badge && (
                  <span className="min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shadow-md flex-shrink-0">
            {(user?.fullname || user?.email || "A")[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {user?.fullname || user?.email}
            </p>
            <p className="text-[11px] text-slate-400 truncate">Administrator</p>
          </div>
          <button
            onClick={onLogoutClick}
            className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-all"
            title="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminSidebar;
