import { NavLink } from "react-router-dom";
import {
  LayoutGrid,
  ShieldCheck,
  Flag,
  Stethoscope,
  Users,
  CalendarDays,
  CalendarClock,
  CalendarPlus,
  Wallet,
  Tags,
  Bell,
  Headphones,
  ScrollText,
  Settings,
  LogOut,
  Upload,
  X,
} from "lucide-react";

export const sections = [
  [
    "Workspace",
    [
      ["dashboard", "Overview", LayoutGrid, "ALL"],
      ["appointments", "Appointments", CalendarDays, "SUPPORT"],
      ["book-appointment", "Book appointment", CalendarPlus, "SUPPORT"],
      ["slots", "Slot management", CalendarClock],
      ["patients", "Patients", Users, "SUPPORT"],
      ["payments", "Payments & refunds", Wallet, "FINANCE"],
    ],
  ],
  [
    "Doctors",
    [
      ["directory", "Doctor directory", Stethoscope, "SUPPORT"],
      ["doctor-verification", "Verification", ShieldCheck],
      ["review-reports", "Reported reviews", Flag],
      ["specializations", "Specializations", Tags],
      ["doctors", "Import doctors", Upload],
    ],
  ],
  [
    "Operations",
    [
      ["notifications", "Notifications", Bell],
      ["support", "Support inbox", Headphones, "SUPPORT"],
      ["financial-audit", "Financial audit", ScrollText, "FINANCE"],
      ["audit-logs", "Audit logs", ScrollText],
      ["settings", "Settings", Settings, "ALL"],
    ],
  ],
];
export const pages = sections.flatMap((s) => s[1]);
export const permitted = (scope, row) => row && (scope === "FULL" || row[3] === "ALL" || row[3] === scope);
export default function AdminSidebar({ scope, close, logout }) {
  return (
    <>
      <div className="hd-brand">
        <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <rect x="1" y="1" width="38" height="38" rx="12" fill="#0b8775" />
          <path d="M16 8h8v8h8v8h-8v8h-8v-8H8v-8h8Z" fill="white" />
          <path d="M8 20h8l2-4 4 8 2-4h8" stroke="#0b8775" strokeWidth="1.9" strokeLinejoin="round" />
        </svg>
        HeyDoctor
        <button className="hd-mobile" onClick={close} aria-label="Close sidebar">
          <X />
        </button>
      </div>
      <nav aria-label="Admin navigation">
        {sections.map(([label, items]) => {
          const visible = items.filter((row) => permitted(scope, row));
          return (
            visible.length > 0 && (
              <div key={label}>
                <h3>{label}</h3>
                {visible.map(([key, title, Icon]) => (
                  <NavLink key={key} to={"/admin/" + key} onClick={close}>
                    <Icon size={18} />
                    {title}
                  </NavLink>
                ))}
              </div>
            )
          );
        })}
      </nav>
      <button className="hd-exit" onClick={logout}>
        <LogOut size={18} />
        Sign out
      </button>
    </>
  );
}
