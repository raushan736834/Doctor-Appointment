import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApiService } from "../../hooks/useAuthWithAxios";
import { useQueryClient } from "@tanstack/react-query";
import { useFinancialWrite, invalidateVisits } from "../../query/client";
import { button, panel, money, useReport, Heading } from "./ReportControls";

const actions = { ACTIVE: "Reactivate", SUSPENDED: "Suspend", BLOCKED: "Block" };
const consequences = {
  ACTIVE: "Full access resumes after sign-in.",
  SUSPENDED:
    "The patient may sign in, view payments and cancel eligible appointments. Booking and rescheduling are disabled.",
  BLOCKED: "The patient cannot sign in. Existing appointments remain scheduled.",
};
const reports = {
  patients: ["Patients", "Email", "First name", "Last name", "Status"],
  directory: ["Doctor directory", "Doctor ID", "First name", "Last name", "Status"],
  appointments: ["Appointments", "Booking ID", "Date", "Time", "Doctor ID", "Status", "Payment method"],
  payments: [
    "Payments & refunds",
    "Order",
    "Captured",
    "Order amount",
    "Refund status",
    "Refund ID",
    "Appointment",
    "Visit status",
  ],
  specializations: ["Specializations", "ID", "Specialization", "Category", "Description"],
  notifications: ["Notification activity", "ID", "Title", "Type", "Created", "Read"],
  support: ["Support requests", "ID", "Email", "Subject", "Message", "Resolved"],
  "audit-logs": ["Admin activity", "When", "Administrator", "Action", "Record", "Reason"],
};
function format(label, value) {
  if (value == null) return "—";
  if (label === "Order amount") return money(value);
  if (["Captured", "Created", "When"].includes(label)) return new Date(value).toLocaleString();
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}
function refundable(row) {
  const [, captured, amount, status, refundId, appointment, visit, receipt, payment, method] = row;
  return (
    !row[10] &&
    captured > 0 &&
    amount > 0 &&
    status === "NOT_REQUIRED" &&
    !refundId &&
    appointment &&
    ["BOOKED", "RESCHEDULED", "EXPIRED", "CANCELLED"].includes(visit) &&
    receipt &&
    /^pay_[a-zA-Z0-9]+$/.test(payment) &&
    method?.toUpperCase() === "ONLINE"
  );
}
export default function AdminReport({ name, preview = false }) {
  const [page, move] = useState(0);
  const [query, search] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState("");
  const api = useApiService();
  const [title, ...columns] = reports[name];
  const client = useQueryClient();
  const reconcile = useFinancialWrite("reconcile");
  const refundPayment = useFinancialWrite("full-refund");
  function refreshFinances() {
    client.invalidateQueries({ queryKey: ["admin"] });
    invalidateVisits(client);
  }
  const request = useReport("/admin/reports/" + name, page);
  const data = request.data;
  const rows =
    data?.rows.filter((row) => row.join(" ").toLowerCase().includes(query.trim().toLowerCase())) || [];
  const [refund, selectRefund] = useState(null);
  const showRefund = name === "payments" && !preview;
  const [patient, selectPatient] = useState(null);
  const [reason, setReason] = useState("");
  useEffect(() => {
    selectRefund(null);
    selectPatient(null);
    setReason("");
    notify("");
  }, [name, page]);
  async function checkPayment(receipt) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await reconcile(() =>
        api.post("/admin/payments/" + encodeURIComponent(receipt) + "/reconcile", {}),
      );
      if (!result?.success) throw Error();
      notify("Check finished. Review the current payment status.");
    } catch {
      notify("Could not confirm the check. Refresh the payment status.");
    } finally {
      refreshFinances();
      setBusy(false);
    }
  }
  async function issueRefund(event) {
    event.preventDefault();
    if (busy || !refund || !reason.trim()) return;
    setBusy(true);
    notify("");
    try {
      const result = await refundPayment(() =>
        api.post("/admin/appointments/" + refund[5] + "/full-refund", {
          receiptId: refund[7],
          expectedPaise: refund[2],
          reason: reason.trim(),
        }),
      );
      if (!result.success) throw new Error();
      notify("Full refund queued. Refresh to check the provider status.");
    } catch (error) {
      notify(
        error.status === 409
          ? "This payment is no longer eligible. Check its current status."
          : "Could not confirm the request. Check the payment status before trying again.",
      );
    } finally {
      selectRefund(null);
      setReason("");
      refreshFinances();
      setBusy(false);
    }
  }
  async function changeAccess(event) {
    event.preventDefault();
    if (busy || !reason.trim()) return;
    setBusy(true);
    notify("");
    try {
      const result = await api.put("/admin/patients/access", {
        email: patient[0],
        status: patient.target,
        version: patient[4],
        reason: reason.trim(),
      });
      if (!result.success) throw new Error();
      selectPatient(null);
      setReason("");
      request.refresh();
    } catch (error) {
      if (error.status === 409) {
        selectPatient(null);
        setReason("");
        request.refresh();
        notify("Account status changed. Review the refreshed record.");
      } else notify("Could not update patient access. Check the account and try again.");
    } finally {
      setBusy(false);
    }
  }
  async function resolve(id, resolved) {
    setBusy(true);
    notify("");
    try {
      const result = await api.put("/admin/support/" + id, null, { params: { resolved } });
      if (!result.success) throw new Error();
      request.refresh();
    } catch {
      notify("Could not update the request. Refresh to check its status.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={panel + " min-w-0"}>
      <Heading
        title={preview ? (name === "payments" ? "Payment orders" : "Latest visit dates") : title}
        request={request}
      />
      {showRefund && refund && (
        <form onSubmit={issueRefund} className="bg-amber-50 border rounded-xl p-4 mb-4 space-y-3">
          <h2 className="font-bold">Refund {money(refund[2])} in full?</h2>
          <p>
            Order {refund[0]} · Appointment {refund[5]}
          </p>
          <p>This will invalidate the visit immediately. Funds go back to the original payment method.</p>
          <label className="block">
            Refund reason
            <textarea
              className="block w-full border p-2 rounded"
              maxLength={300}
              value={reason}
              required
              autoFocus
              disabled={busy}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <p className="text-sm">Use an administrative reason. Leave out medical details.</p>
          <button className={button} disabled={busy || !reason.trim()}>
            Confirm full refund
          </button>
          <button
            type="button"
            className="ml-4"
            disabled={busy}
            onClick={() => {
              selectRefund(null);
              setReason("");
            }}
          >
            Cancel
          </button>
        </form>
      )}
      {name === "patients" && patient && (
        <form onSubmit={changeAccess} className="border p-4 mb-4 rounded-xl space-y-3">
          <h2 className="font-bold">
            {actions[patient.target]} {patient[0]}?
          </h2>
          <p>{consequences[patient.target]} Current sessions will expire.</p>
          <label className="block">
            Reason for audit log
            <textarea
              className="block w-full border p-2 rounded"
              required
              maxLength={300}
              value={reason}
              disabled={busy}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <p className="text-sm">Leave out medical details.</p>
          <button className={button} disabled={busy || !reason.trim()}>
            Confirm
          </button>
          <button
            type="button"
            className="ml-4"
            disabled={busy}
            onClick={() => {
              selectPatient(null);
              setReason("");
              notify("");
            }}
          >
            Cancel
          </button>
        </form>
      )}
      {message && <p role="alert">{message}</p>}
      {data && (
        <>
          {!preview && (
            <div className="flex gap-3 flex-wrap justify-between items-center mb-4">
              <strong>{data.total} records</strong>
              <input
                className="border rounded-lg px-3 py-2"
                placeholder="Search this page"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </div>
          )}
          {!rows.length ? (
            <p>No matching records</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    {columns.map((label) => (
                      <th className="p-3" key={label}>
                        {label}
                      </th>
                    ))}
                    {(showRefund || name === "support" || name === "patients") && <th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, preview ? 5 : 20).map((row, index) => (
                    <tr className="border-t" key={index}>
                      {row.slice(0, columns.length).map((value, i) => (
                        <td className="px-3 py-4 break-words max-w-md" key={i}>
                          {format(columns[i], value)}
                        </td>
                      ))}
                      {showRefund && (
                        <td>
                          {row[10] ? (
                            <div>
                              <p>Review required · {row[10].replaceAll("_", " ")}</p>
                              <button
                                className={button}
                                disabled={busy || !!refund}
                                onClick={() => checkPayment(row[7])}
                              >
                                Check Razorpay
                              </button>
                            </div>
                          ) : refundable(row) ? (
                            <button
                              className={button}
                              disabled={busy || !!refund}
                              onClick={() => {
                                notify("");
                                selectRefund(row);
                              }}
                            >
                              Full refund
                            </button>
                          ) : row[3] === "FAILED" ? (
                            "Check with Razorpay"
                          ) : (
                            "—"
                          )}
                        </td>
                      )}
                      {name === "patients" && (
                        <td>
                          {Object.hasOwn(actions, row[3])
                            ? Object.entries(actions)
                                .filter(([target]) => target !== row[3])
                                .map(([target, label]) => (
                                  <button
                                    key={target}
                                    className={button + " m-1"}
                                    disabled={busy || !!patient}
                                    onClick={() => {
                                      selectPatient({ ...row, target });
                                      notify("");
                                    }}
                                  >
                                    {label}
                                  </button>
                                ))
                            : "Read only"}
                        </td>
                      )}
                      {name === "support" && (
                        <td>
                          <button className={button} disabled={busy} onClick={() => resolve(row[0], !row[4])}>
                            {row[4] ? "Reopen" : "Resolve"}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {preview ? (
            <Link className="inline-block mt-4 text-indigo-700" to={"/admin/" + name}>
              View all {name}
            </Link>
          ) : (
            (page > 0 || data.total > 20) && (
              <div className="flex items-center justify-end gap-3 mt-4">
                <button
                  className={button}
                  disabled={!page}
                  onClick={() => {
                    move(page - 1);
                    search("");
                  }}
                >
                  Previous
                </button>
                Page {page + 1}
                <button
                  className={button}
                  disabled={(page + 1) * 20 >= data.total}
                  onClick={() => {
                    move(page + 1);
                    search("");
                  }}
                >
                  Next
                </button>
              </div>
            )
          )}
        </>
      )}
    </section>
  );
}
