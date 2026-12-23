import VisitDesk, { refundBlock } from "./VisitDesk";
import { useEffect, useState } from "react";
import { useAdmin } from "./AdminAccess";
import ReportFilters from "./ReportFilters";
import Preview, { Badge } from "./Preview";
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
  appointments: ["Appointments", "Booking ID", "Date", "Time", "Doctor", "Status", "Payment method"],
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
  "financial-audit": ["Financial audit", "When", "Administrator", "Action", "Target", "Reason"],
  "audit-logs": ["Admin activity", "When", "Administrator", "Action", "Record", "Reason"],
};
function format(label, value) {
  if (value == null) return "—";
  if (label === "Order amount") return money(value);
  if (["Captured", "Created", "When"].includes(label)) return new Date(value).toLocaleString();
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}
export default function AdminReport({ name, preview = false }) {
  const [page, move] = useState(0);
  const { scope, initial, unresolved, status } = useAdmin();
  const managePatients = name === "patients" && scope === "FULL";
  const [filters, setFilters] = useState(() =>
    preview
      ? {}
      : {
          ...(initial ? { q: initial } : {}),
          ...(unresolved ? { unresolved: "true" } : {}),
          ...(status ? { status } : {}),
        },
  );
  const [revision, reset] = useState(0);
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
  const request = useReport("/admin/reports/" + name, page, filters);
  const data = request.data;
  const rows = data?.rows || [];
  const [refund, selectRefund] = useState(null);
  const showRefund = name === "payments" && !preview;
  const [desk, openDesk] = useState(null);
  const [selected, select] = useState([]);
  const appointments = name === "appointments" && !preview;
  const canBatch = appointments && scope === "FULL";
  const [patient, selectPatient] = useState(null);
  const [reason, setReason] = useState("");
  useEffect(() => {
    selectRefund(null);
    selectPatient(null);
    select([]);
    setReason("");
    notify("");
  }, [name, page, filters]);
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
  if (preview) return <Preview name={name} request={request} />;
  return (
    <section className="hd-card hd-report">
      <Heading title={title} request={request} />
      <ReportFilters
        key={revision}
        name={name}
        initial={filters}
        update={(next, clear) => {
          move(0);
          setFilters(next);
          if (clear) reset((n) => n + 1);
        }}
      />
      {desk && (
        <VisitDesk
          ids={desk}
          close={() => openDesk(null)}
          done={(message) => {
            openDesk(null);
            select([]);
            notify(message);
            refreshFinances();
          }}
        />
      )}
      {canBatch && (
        <div className="visit-batch">
          <span>Select 2–20 visits for one doctor on one date.</span>
          <button disabled={selected.length < 2} onClick={() => openDesk(selected)}>
            Emergency cancellation ({selected.length})
          </button>
        </div>
      )}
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
      {managePatients && patient && (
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
          <p className="hd-match">{data.total} records</p>
          {!rows.length ? (
            <p>No matching records</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    {canBatch && <th>Select</th>}
                    {appointments && <th>Patient</th>}
                    {columns.map((label) => (
                      <th className="p-3" key={label}>
                        {label}
                      </th>
                    ))}
                    {(showRefund || appointments || name === "support" || managePatients) && (
                      <th className="visit-sticky">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, preview ? 5 : 20).map((row, index) => (
                    <tr className="border-t" key={index}>
                      {canBatch && (
                        <td>
                          <input
                            type="checkbox"
                            aria-label={"Select " + row[0]}
                            checked={selected.includes(row[0])}
                            disabled={!!row[10] || !["BOOKED", "RESCHEDULED"].includes(row[4])}
                            onChange={(e) =>
                              select(
                                e.target.checked
                                  ? [...selected, row[0]]
                                  : selected.filter((id) => id !== row[0]),
                              )
                            }
                          />
                        </td>
                      )}
                      {appointments && (
                        <td>
                          {row[8] || "—"}
                          {row[10] && <small>Approval requested</small>}
                        </td>
                      )}
                      {row.slice(0, columns.length).map((value, i) => (
                        <td className="px-3 py-4 break-words max-w-md" key={i}>
                          {name === "appointments" && i === 3 && row[6] ? (
                            <>
                              <strong>
                                Dr. {row[6]} {row[7]}
                              </strong>
                              <small className="block">{value}</small>
                            </>
                          ) : columns[i].includes("tatus") && value ? (
                            <Badge value={value} />
                          ) : (
                            format(columns[i], value)
                          )}
                        </td>
                      ))}
                      {appointments && (
                        <td className="visit-sticky">
                          <button className="visit-open" onClick={() => openDesk([row[0]])}>
                            {row[10] ? "Review request" : "Manage"} ⋯
                          </button>
                        </td>
                      )}
                      {showRefund && (
                        <td className="visit-sticky">
                          {row[5] && (
                            <button
                              className="visit-open"
                              disabled={busy || !!refund}
                              onClick={() => openDesk([row[5]])}
                            >
                              Details
                            </button>
                          )}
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
                          ) : !refundBlock(row) ? (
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
                          ) : (
                            <small title={refundBlock(row)}>{refundBlock(row)}</small>
                          )}
                        </td>
                      )}
                      {managePatients && (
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
          {(page > 0 || data.total > 20) && (
            <div className="flex items-center justify-end gap-3 mt-4">
              <button
                className={button}
                disabled={!page}
                onClick={() => {
                  move(page - 1);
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
                }}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
