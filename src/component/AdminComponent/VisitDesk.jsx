import Shimmer from "../Shimmer/Shimmer";
import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, CircleDollarSign, X, History, Ban, Check } from "lucide-react";
import { useApiService } from "../../hooks/useAuthWithAxios";
import { useFinancialWrite } from "../../query/client";
import { money } from "./ReportControls";
import { useAdmin } from "./AdminAccess";

const root = "/admin/appointments/";
export function refundBlock(row) {
  const [, capture, amount, status, refund, appointment, visit, receipt, payment, method, review] = row;
  if (visit === "COMPLETED") return "Consultation completed";
  if(row[11]) return "Consultation in progress";
  if (review) return "Payment review required";
  if (status === "FAILED") return "Check with Razorpay";
  if (refund || status !== "NOT_REQUIRED")
    return status ? "Refund " + status.toLowerCase() : "Unknown refund status";
  if (!appointment) return "No linked appointment";
  if (method?.toUpperCase() !== "ONLINE") return "No online payment";
  if (!(capture > 0 && amount > 0)) return "No confirmed capture";
  if (!receipt || !/^pay_[a-zA-Z0-9]+$/.test(payment)) return "Missing payment reference";
  if (!["BOOKED", "RESCHEDULED", "EXPIRED", "CANCELLED"].includes(visit)) return "Ineligible visit status";
  return "";
}

function snapshot(v) {
  return {
    id: v.id,
    slotId: v.slotId,
    requestId: v.requestId ?? null,
    receiptId: v.payment?.receiptId,
    expectedPaise: v.payment?.amountPaise,
  };
}

const labels = {
  REQUEST: "Request cancellation",
  CANCEL: "Cancel appointment",
  APPROVE: "Approve cancellation",
  DECLINE: "Decline request",
  MOVE: "Reschedule",
  REFUND: "Full refund",
  BATCH: "Emergency cancellation",
};
const stamp = (t) => (t ? new Date(t).toLocaleString("en-IN") : "—");

export default function VisitDesk({ ids, close, done }) {
  const api = useApiService();
  const { scope } = useAdmin();
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const write = useFinancialWrite("appointment-desk");
  const detail = useQuery({
    queryKey: ["admin", "visit-detail", scope, ids],
    queryFn: () =>
      Promise.all(
        ids.map(async (id) => {
          const result = await api.get(root + id + "/details");
          if (!result.success || result.data?.id !== id) throw Error();
          return result.data;
        }),
      ),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal?.();
    return () => dialog.close?.();
  }, []);
  async function save(path, body, notice) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await write(() => api.post(root + path, body));
      if (!result?.success) throw Error();
      done(notice);
    } catch (e) {
      setError(
        e.status === 409
          ? "This visit or time has changed. Close and reopen to review the current details."
          : e.status === 403
            ? "Your account cannot perform this action."
            : "Unable to confirm the change. Refresh the record before retrying.",
      );
      setBusy(false);
    }
  }
  return (
    <dialog
      className="hd-desk"
      aria-labelledby="visit-header"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <h2 id="visit-header">{ids.length > 1 ? "Emergency cancellation" : "Appointment details"}</h2>
        <button aria-label="Close appointment" disabled={busy} onClick={close}>
          <X size={20} />
        </button>
      </header>
      {detail.isError ? (
        <p role="alert">Could not load visits. Close and try again.</p>
      ) : !detail.data ? (
        <Shimmer variant="table" label="Loading visits…"/>
      ) : (
        <VisitForm visits={detail.data} scope={scope} save={save} busy={busy || !!error} />
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}

function VisitForm({ visits, scope, save, busy }) {
  const api = useApiService();
  const v = visits[0],
    p = v.payment,
    bulk = visits.length > 1,
    full = scope === "FULL",
    support = scope === "SUPPORT";
  const [action, choose] = useState(bulk ? "BATCH" : "");
  const [date, setDate] = useState(v.date);
  const [target, setTarget] = useState("");
  const [reason, setReason] = useState("");
  const [confirmRequest, setConfirmRequest] = useState(false);
  const slots = useQuery({
    queryKey: ["admin", "desk-times", v.id, date],
    enabled: action === "MOVE" && !!date,
    retry: false,
    queryFn: async () => {
      const r = await api.get(root + v.id + "/slots", { date });
      if (!Array.isArray(r.data)) throw Error();
      return r.data;
    },
  });
  const batchOK =
    full &&
    visits.every((x) => x.cancellable && !x.requestId && x.doctorId === v.doctorId && x.date === v.date);
  const blocked = refundBlock([
    p?.orderId,
    p?.capturedAt,
    p?.amountPaise,
    p?.status,
    p?.refundId,
    v.id,
    v.status,
    p?.receiptId,
    p?.paymentId,
    v.method,
    p?.review,
    v.inConsultation,
  ]);
  const total = visits.reduce((sum, x) => sum + (x.payment?.amountPaise || 0), 0);
  const cancelBlock = !v.upcoming
    ? "Only upcoming visits can be cancelled"
    : !v.cancellable
      ? "Check payment eligibility first"
      : "";
  function submit(e) {
    e.preventDefault();
    if (busy || !reason.trim() || !action) return;
    const note = reason.trim();
    if (bulk) {
      if (batchOK)
        save(
          "emergency",
          { doctorId: v.doctorId, date: v.date, reason: note, visits: visits.map(snapshot) },
          "Emergency cancellations accepted. Check online refund progress in Payments & refunds.",
        );
      return;
    }
    if (action === "REFUND") {
      save(
        v.id + "/full-refund",
        { receiptId: p.receiptId, expectedPaise: p.amountPaise, reason: note },
        "Full refund queued. Refresh to check the provider status.",
      );
      return;
    }
    save(
      v.id + "/change",
      { action, reason: note, visit: snapshot(v), ...(action === "MOVE" ? { target, confirmRequest } : {}) },
      {
        MOVE: "Request sent. Awaiting patient approval.",
        REQUEST: "Request sent for full administrator approval.",
        DECLINE: "Cancellation request declined.",
      }[action] || (p ? "Cancellation accepted. Full refund queued." : "Appointment cancelled."),
    );
  }
  function option(key, why, Icon) {
    return (
      <button
        key={key}
        type="button"
        disabled={!!why}
        title={why || labels[key]}
        onClick={() => {
          choose(key);
          setReason("");
          setConfirmRequest(false);
          setTarget("");
        }}
      >
        <Icon size={18} />
        <span>
          {labels[key]}
          {why && <small>{why}</small>}
        </span>
      </button>
    );
  }
  return (
    <>
      <section className="visit-summary">
        {bulk&&<p>This closes the entire clinic day for this doctor. Only selected visits will be cancelled. Other affected patients will be notified.</p>}
        <strong>{v.doctor ? "Dr. " + v.doctor : "Doctor " + v.doctorId}</strong>
        <p>
          {v.date} · {bulk ? visits.length + " selected visits" : v.time + " · " + v.status}
        </p>
      </section>
      {visits.map((x) => (
        <div className="visit-row" key={x.id}>
          <div>
            <strong>{x.patient || x.id}</strong>
            <small>{bulk ? x.time : x.id}</small>
          </div>
          <span>
            {x.method} {x.payment?.amountPaise > 0 ? money(x.payment.amountPaise) : ""}
          </span>
        </div>
      ))}
      {bulk && !batchOK && (
        <p role="alert">
          Select eligible upcoming appointments with the same doctor and date. Resolve pending requests first.
        </p>
      )}
      {!bulk && p && (
        <section>
          <h3>
            <CircleDollarSign size={17} /> Payment & refund
          </h3>
          <dl>
            {[
              ["Order", p.orderId],
              ["Payment", p.paymentId],
              ["Receipt", p.receiptId],
              ["Captured", stamp(p.capturedAt)],
              ["Refund", p.status],
              ["Refund ID", p.refundId],
              ["Review", p.review],
            ].map(([k, val]) =>
              val ? (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{val}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </section>
      )}
      {!bulk && v.requestId && (
        <p className="visit-note">
          Cancellation requested · Awaiting full administrator approval
          {full && <small>{v.history?.find((h) => h.action === "CANCELLATION_REQUESTED")?.reason}</small>}
        </p>
      )}
      {!bulk && !action && (
        <div className="visit-options">
          {scope !== "FINANCE" && (
            <>
              {option(
                "MOVE",
                v.movable
                  ? ""
                  : "Requires an active account, verified doctor and eligible visit with no pending request",
                CalendarClock,
              )}
              {v.requestId
                ? full && (
                    <>
                      {option("APPROVE", cancelBlock, Check)}
                      {option("DECLINE", "", X)}
                    </>
                  )
                : option(
                    support && v.method?.toUpperCase() === "ONLINE" ? "REQUEST" : "CANCEL",
                    cancelBlock,
                    Ban,
                  )}
            </>
          )}
          {!support && option("REFUND", blocked, CircleDollarSign)}
        </div>
      )}
      {action && (!bulk || batchOK) && (
        <form onSubmit={submit}>
          <h3>{labels[action]}</h3>
          {action === "MOVE" ? (
            <>
              <label>
                New date
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setTarget("");
                  }}
                />
              </label>
              <label>
                Available time
                <select required value={target} onChange={(e) => setTarget(e.target.value)}>
                  <option value="">
                    {slots.isError
                      ? "Could not load times"
                      : slots.isFetching
                        ? "Loading…"
                        : slots.data?.length
                          ? "Select a time"
                          : "No available times"}
                  </option>
                  {slots.data?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.time}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  required
                  checked={confirmRequest}
                  onChange={(e) => setConfirmRequest(e.target.checked)}
                />{" "}
                Send this proposal to the patient. The visit stays booked until they accept.
              </label>
            </>
          ) : action === "REQUEST" ? (
            <p>The visit stays booked until a full administrator approves.</p>
          ) : action === "DECLINE" ? (
            <p>This leaves the visit unchanged.</p>
          ) : (
            <p>
              This invalidates {bulk ? "the selected visits" : "the appointment"} immediately.{" "}
              {total > 0 &&
                "A full refund of " +
                  money(total) +
                  " will be queued to the original payment method(s)."}{" "}
              {bulk && "Only selected appointments will be cancelled. The clinic schedule remains open."}
            </p>
          )}
          <label>
            Administrative reason
            <textarea
              value={reason}
              required
              maxLength={200}
              placeholder="Leave out medical details"
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <button
            className="visit-confirm"
            disabled={
              busy ||
              !reason.trim() ||
              (action === "MOVE" && (!confirmRequest || !slots.data?.some((s) => s.id === target)))
            }
          >
            {{
              MOVE: "Send reschedule request",
              APPROVE: "Approve and queue refund",
              DECLINE: "Confirm decline",
              CANCEL: "Confirm cancellation",
              REQUEST: "Send cancellation request",
            }[action] || "Confirm " + labels[action].toLowerCase()}
          </button>
          {!bulk && (
            <button type="button" disabled={busy} onClick={() => choose("")}>
              Back
            </button>
          )}
        </form>
      )}
      {!bulk && (
        <section>
          <h3>
            <History size={17} /> Activity history
          </h3>
          {v.history?.length ? (
            v.history.map((h, i) => (
              <div className="visit-event" key={i}>
                <strong>{h.action.replaceAll("_", " ").toLowerCase()}</strong>
                <small>
                  {stamp(h.time)} {h.actor}
                </small>
                {h.reason && <p>{h.reason}</p>}
              </div>
            ))
          ) : (
            <p>No recorded activity yet.</p>
          )}
        </section>
      )}
    </>
  );
}
