import { useEffect, useRef } from "react";
import { X } from "lucide-react";
export function Modal({ name, close, children, className = "", busy = false }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      aria-label={name}
      className={"dw-modal " + className}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close();
      }}
    >
      <div>
        {!className.includes("dw-nav") && (
          <button disabled={busy} aria-label="Close dialog" onClick={close} className="dw-x">
            <X size={20} />
          </button>
        )}
        {children}
      </div>
    </dialog>
  );
}
export function Initials({ name = "" }) {
  const text = name || "Patient",
    words = text.trim().split(/\s+/);
  const color = Array.from(text).reduce((n, c) => n + c.charCodeAt(0), 0) % 5;
  return (
    <span aria-hidden className={"dw-avatar v" + color}>
      {(words[0][0] || "") + (words.length > 1 ? words.at(-1)[0] : "")}
    </span>
  );
}
export const time = (t) =>
  t ? (+t.slice(0, 2) % 12 || 12) + t.slice(2, 5) + (+t.slice(0, 2) < 12 ? " AM" : " PM") : "—";
export const dateLabel = (d, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
export const shift = (d, n) =>
  new Date(Date.parse(d + "T12:00:00Z") + 86400000 * n).toISOString().slice(0, 10);
export const rupees = (p) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(p / 100);
export const active = (v) => v.phase!=="NO_SHOW" && ["BOOKED", "RESCHEDULED"].includes(v.status);
export function state(v) {
  if(v.phase==="NO_SHOW" && ["BOOKED","RESCHEDULED"].includes(v.status))return "No-show";
  if (!active(v))
    return (
      { CANCEL_PENDING: "Cancelling", COMPLETED: "Completed", EXPIRED: "Expired", CANCELLED: "Cancelled" }[
        v.status
      ] || v.status
    );
  if(v.started&&!v.pending)return "In consultation";
  const label={CHECKED_IN:"Checked in",CALLED:"Called",SKIPPED:"Skipped",NO_SHOW:"No-show"}[v.phase];
  if(label&&!v.pending)return label;
  return v.pending
    ? "Under review"
    : v.arrival
        ? "Waiting"
        : v.status === "RESCHEDULED"
          ? "Rescheduled"
          : "Scheduled";
}
export const Badge = ({ v }) => <span className={"dw-badge " + state(v).split(" ")[0]}>{state(v)}</span>;
