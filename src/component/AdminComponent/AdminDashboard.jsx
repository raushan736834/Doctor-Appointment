import { Link } from "react-router-dom";
import { panel, money, useReport, Heading } from "./ReportControls";
import AdminReport from "./AdminReport";

const metrics = [
  ["patients", "Patient accounts", "patients"],
  ["doctors", "Approved doctors", "directory"],
  ["pending", "Pending verification", "doctor-verification"],
  ["openTickets", "Open support requests", "support"],
  ["appointments", "All appointments", "appointments"],
  ["today", "Dated today", "appointments"],
  ["completed", "Completed", "appointments"],
  ["cancelled", "Cancelled", "appointments"],
  ["capturedPaise", "Online payments captured", "payments"],
  ["refundedPaise", "Completed refunds", "payments"],
];

export default function AdminDashboard() {
  const request = useReport("/admin/dashboard");
  const stats = request.data;
  const days = Object.entries(stats?.trend || {}).sort(([a], [b]) => a.localeCompare(b));
  const peak = Math.max(1, ...days.map(([, count]) => count));
  return (
    <section>
      <Heading title="Dashboard" request={request} />
      {stats && (
        <>
          {stats.paymentReviews > 0 && (
            <div
              role="status"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950"
            >
              <strong>
                {stats.paymentReviews} {stats.paymentReviews === 1 ? "payment needs" : "payments need"} review
              </strong>
              <Link to="/admin/payments" className="font-semibold underline">
                Review payments and refunds
              </Link>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map(([key, label, path]) => (
              <Link
                key={key}
                to={"/admin/" + path}
                className={
                  panel + " hover:border-indigo-400 " + (key.endsWith("Paise") ? "sm:col-span-2" : "")
                }
              >
                <span className="text-slate-600 text-sm">{label}</span>
                <strong className="block text-2xl mt-2">
                  {key.endsWith("Paise") ? money(stats[key]) : stats[key]}
                </strong>
              </Link>
            ))}
          </div>
          <p className="text-xs text-slate-600 my-4">
            All-time totals unless dated. Captures include later refunds and exclude clinic cash.
          </p>
          <div className={panel}>
            <h2 className="font-bold">Appointments by visit date</h2>
            <p className="text-sm text-slate-500">Last seven clinic days, including cancellations</p>
            <div className="flex gap-2 sm:gap-5 mt-6">
              {days.map(([date, n]) => (
                <div key={date} className="text-center flex-1 text-xs">
                  <div className="h-40 flex flex-col justify-end gap-1">
                    <span>{n}</span>
                    <div className="rounded-t-md bg-indigo-600" style={{ height: (120 * n) / peak }} />
                  </div>
                  <time dateTime={date} className="block pt-2 border-t">
                    {date.slice(5)}
                  </time>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-5 mt-5 xl:grid-cols-2">
            <AdminReport name="appointments" preview />
            <AdminReport name="payments" preview />
          </div>
        </>
      )}
    </section>
  );
}

export { AdminReport };
export { default as AdminSettings } from "./AdminSettings";
