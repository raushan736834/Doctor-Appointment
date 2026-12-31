import { NavLink } from "react-router-dom";
import {
  UserRoundX,
  Sparkles,
  LayoutDashboard,
  CalendarDays,
  CalendarCheck,
  UsersRound,
  ClipboardList,
  Pill,
  Clock3,
  Wallet,
  Star,
  Bell,
  Settings,
  LogOut,
  Activity,
  X,
} from "lucide-react";
export const groups = [
  [
    "Workspace",
    [
      ["dashboard", "Overview", LayoutDashboard],
      ["assistant", "AI assistant", Sparkles],
      ["appointments", "Appointments", CalendarCheck],
      ["calendar", "Calendar", CalendarDays],
      ["queue", "Live queue", ClipboardList],
      ["desk", "Front desk", CalendarDays],
      ["attendance", "No-shows", UserRoundX],
      ["patients", "My Patients", UsersRound],
    ],
  ],
  [
    "Practice",
    [
      ["prescriptions", "Prescriptions", Pill],
      ["availability", "Availability", Clock3],
      ["earnings", "Earnings", Wallet],
      ["reviews", "Reviews", Star],
    ],
  ],
  [
    "Account",
    [
      ["notifications", "Notifications", Bell],
      ["settings", "Settings", Settings],
    ],
  ],
];
export default function Sidebar({ close, exit, unread, approved }) {
  return (
    <>
      <div className="dw-brand">
        <i>
          <Activity size={24} strokeWidth={2.8} />
        </i>
        <strong>
          Hey<span>Doctor</span>
        </strong>
        <button className="dw-mobile" aria-label="Close navigation" onClick={close}>
          <X />
        </button>
      </div>
      <nav aria-label="Doctor workspace">
        {approved &&
          groups.map(([label, rows]) => (
            <div key={label}>
              <h2>{label}</h2>
              {rows.map(([path, text, Icon]) => (
                <NavLink title={text} aria-label={text} key={path} to={"/doctor/" + path} onClick={close}>
                  <Icon size={19} />
                  <span>{text}</span>
                  {path === "notifications" && unread > 0 && <b>{unread}</b>}
                </NavLink>
              ))}
            </div>
          ))}
      </nav>
      <button className="dw-exit" onClick={exit} title="Sign out" aria-label="Sign out">
        <LogOut size={18} />
        <span>Sign out</span>
      </button>
    </>
  );
}
