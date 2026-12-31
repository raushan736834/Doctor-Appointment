import Shimmer from "../Shimmer/Shimmer";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Stethoscope,
  CalendarDays,
  Wallet,
  ArrowUpRight,
  RefreshCw,
  Download,
  Headphones,
  ShieldCheck,
  ClipboardCheck,
  ChevronRight,
  CircleDollarSign,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { money, useReport } from "./ReportControls";
import AdminReport from "./AdminReport";
import { useAdmin } from "./AdminAccess";
import Trends from "./Trends";

function download(stats) {
  const lines = [
    "Metric,Value",
    ...Object.entries(stats)
      .filter(([, v]) => typeof v === "number")
      .map(([k, v]) => k + "," + v),
    "",
    "Visit date,Bookings,Cancellations",
    ...Object.entries(stats.trend || {}).map(([date, value]) =>
      [date, value, stats.cancellationTrend?.[date] ?? 0].join(","),
    ),
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "heydoctor-overview.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export default function AdminDashboard() {
  const { scope } = useAdmin();
  const client = useQueryClient();
  const [period, setPeriod] = useState(7);
  const request = useReport("/admin/dashboard", null, period === 7 ? {} : { days: period });
  const stats = request.data;
  const finance = scope !== "SUPPORT",
    operations = scope !== "FINANCE";
  const metrics = [];
  const tasks = [];
  if (stats) {
    if (operations)
      metrics.push(
        ["appointments", "Appointments", stats.appointments, CalendarDays, stats.today + " today", "mint"],
        ["patients", "Registered patients", stats.patients, Users, "Patient accounts", "blue"],
        [
          "directory",
          "Verified doctors",
          stats.doctors,
          Stethoscope,
          stats.pending + " pending verification",
          "purple",
        ],
      );
    if (finance)
      metrics.push([
        "payments",
        "Online payments",
        money(stats.capturedPaise),
        Wallet,
        <>
          <span>{money(stats.refundedPaise)}</span> refunded
        </>,
        "gold",
      ]);
    else
      metrics.push(["support", "Open tickets", stats.openTickets, Headphones, "Awaiting resolution", "gold"]);
    if (scope === "FINANCE")
      metrics.push(
        ["refunded", "Refunded", money(stats.refundedPaise), CircleDollarSign, "Completed refunds", "blue"],
        [
          "remaining",
          "After refunds",
          money(stats.capturedPaise - stats.refundedPaise),
          Wallet,
          "Before processing fees",
          "mint",
        ],
        ["unresolved", "Unresolved", stats.unresolved ?? 0, ClipboardCheck, "Payments and refunds", "purple"],
      );
    if (scope === "FULL")
      tasks.push(
        ["doctor-verification", "Doctor applications", stats.pending, ShieldCheck],
        ["doctor-verification", "Credential changes", stats.credentials ?? 0, ClipboardCheck],
      );
    if (finance)
      tasks.push([
        "payments",
        "Payment reviews",
        stats.unresolved ?? stats.paymentReviews ?? 0,
        CircleDollarSign,
      ]);
    if (operations) tasks.push(["support", "Support requests", stats.openTickets, Headphones]);
  }
  return (
    <div className="hd-overview">
      <div className="hd-pagehead">
        <div>
          <h1>{scope === "FINANCE" ? "Finance overview" : "Dashboard overview"}</h1>
          <p>
            {new Date().toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <div>
          <button
            aria-label="Refresh dashboard"
            disabled={request.fetching}
            className="hd-icon"
            onClick={() => client.invalidateQueries({ queryKey: ["admin"] })}
          >
            <RefreshCw size={16} />
          </button>
          <button className="hd-primary" disabled={!stats} onClick={() => download(stats)}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>
      {!stats ? (
        request.error ? <div className="hd-card" role="alert">Could not load dashboard. Please refresh.</div> :
          <Shimmer variant="dashboard" label="Loading dashboard…"/>
      ) : (
        <>
          <div className="hd-metrics">
            {metrics.map(([path, title, value, Icon, note, tone]) => (
              <Link
                key={path}
                to={"/admin/" + (operations ? path : "payments")}
                state={
                  path === "unresolved"
                    ? { unresolved: true }
                    : path === "refunded"
                      ? { status: "COMPLETED" }
                      : undefined
                }
                className={"hd-card hd-metric " + tone}
              >
                <div>
                  <i>
                    <Icon size={19} />
                  </i>
                  {title}
                  <ArrowUpRight size={16} />
                </div>
                <strong>{typeof value === "number" ? value.toLocaleString("en-IN") : value}</strong>
                <small>{note}</small>
              </Link>
            ))}
          </div>
          {operations && (
            <div className="hd-grid">
              {operations && <Trends stats={stats} period={period} setPeriod={setPeriod} />}
              <section className="hd-queue">
                <svg viewBox="0 0 340 220" preserveAspectRatio="none" aria-hidden="true">
                  {Array.from({ length: 22 }, (_, i) => (
                    <path
                      key={i}
                      d={
                        "M40 " +
                        (-130 + i * 6) +
                        " Q200 " +
                        (110 + i * 5) +
                        " 275 " +
                        (18 + i * 5) +
                        " T490 " +
                        (116 + i * 5)
                      }
                      fill="none"
                      stroke="#78d4bc"
                      strokeWidth=".8"
                    />
                  ))}
                </svg>
                <h2>Needs attention</h2>
                <div className="hd-tasklist">
                  {tasks.map(([path, title, n, Icon]) => (
                    <Link
                      key={title}
                      aria-label={path === "payments" ? "Review payments and refunds" : undefined}
                      to={"/admin/" + path}
                      state={
                        path === "payments"
                          ? { unresolved: true }
                          : path === "support"
                            ? { status: "false" }
                            : title === "Credential changes"
                              ? { credentials: true }
                              : undefined
                      }
                    >
                      <Icon size={18} />
                      {title}
                      <b>{n}</b>
                      <ChevronRight size={16} />
                    </Link>
                  ))}
                </div>
              </section>
            </div>
          )}
          <div className="hd-previews">
            {operations && <AdminReport name="appointments" preview />}
            {finance && <AdminReport name="payments" preview />}
          </div>
          <div className="hd-notes">
            {operations && (
              <span>
                {stats.completed} completed · {stats.cancelled} cancelled
              </span>
            )}
            {finance && stats.paymentReviews > 0 && (
              <span>
                {stats.paymentReviews} {stats.paymentReviews === 1 ? "payment needs" : "payments need"} review
              </span>
            )}
            <span>All-time totals unless dated. Online payments include later refunds.</span>
          </div>
        </>
      )}
    </div>
  );
}
export { AdminReport };
export { default as AdminSettings } from "./AdminSettings";
