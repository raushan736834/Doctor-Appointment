import { Search, SlidersHorizontal } from "lucide-react";
const statuses = {
  patients: ["ACTIVE", "SUSPENDED", "BLOCKED"],
  directory: [
    "COMPLETE",
    "REGISTERED",
    "PENDING",
    "REJECTED",
    "BLOCKED",
    "PERSONAL",
    "PROFESSIONAL",
    "EDUCATION",
    "CLINIC",
    "DOCUMENT",
    "VERIFIED",
  ],
  appointments: [
    "BOOKED",
    "RESCHEDULED",
    "COMPLETED",
    "CANCELLED",
    "CANCEL_PENDING",
    "PAYMENT_PENDING",
    "EXPIRED",
  ],
  payments: ["NOT_REQUIRED", "QUEUED", "INITIATED", "FAILED", "COMPLETED"],
  support: ["true", "false"],
  notifications: ["true", "false"],
};
export default function ReportFilters({ name, update, initial }) {
  const field = (key, label, type = "text") => (
    <label>
      {label}
      <input type={type} name={key} defaultValue={initial[key]} maxLength={255} />
    </label>
  );
  return (
    <form
      className="hd-filters"
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(Array.from(new FormData(e.currentTarget)).filter(([, v]) => v.trim()));
        update(f);
      }}
    >
      <label className="hd-text">
        Search all{" "}
        {["audit-logs", "financial-audit"].includes(name)
          ? "events"
          : name === "directory"
            ? "doctors"
            : name}
        <div>
          <Search size={16} />
          <input name="q" placeholder="Search all records…" defaultValue={initial.q} maxLength={120} />
        </div>
      </label>
      {["appointments", "directory", "payments", "notifications", "financial-audit", "audit-logs"].includes(
        name,
      ) && (
        <>
          {field(
            "from",
            name === "payments" ? "Captured from" : name === "directory" ? "Submitted from" : "From",
            "date",
          )}
          {field("to", "To", "date")}
        </>
      )}
      {name === "appointments" && (
        <label>
          Cancellation requests
          <select name="approval" defaultValue={initial.approval || ""}>
            <option value="">All visits</option>
            <option value="true">Awaiting approval</option>
          </select>
        </label>
      )}
      {statuses[name] && (
        <label>
          {name === "payments"
            ? "Refund status"
            : name === "support"
              ? "Resolved"
              : name === "notifications"
                ? "Read"
                : "Status"}
          <select name="status" defaultValue={initial.status || ""}>
            <option value="">All</option>
            {statuses[name].map((key) => (
              <option key={key} value={key}>
                {key === "true" ? "Yes" : key === "false" ? "No" : key.replaceAll("_", " ").toLowerCase()}
              </option>
            ))}
          </select>
        </label>
      )}
      {name === "appointments" && (
        <>
          {field("doctor", "Doctor name or ID")}
          <label>
            Payment
            <select name="payment">
              <option value="">All</option>
              <option value="ONLINE">Online</option>
              <option value="CASH">At clinic</option>
            </select>
          </label>
        </>
      )}
      {name === "payments" && (
        <>
          {field("doctor", "Doctor ID")}
          <label className="hd-check">
            <input type="checkbox" value="true" name="unresolved" defaultChecked={!!initial.unresolved} />
            Unresolved only
          </label>
        </>
      )}
      {["audit-logs", "financial-audit"].includes(name) && (
        <>
          {field("actor", "Administrator")}
          {field("action", "Action")}
        </>
      )}
      <button className="hd-primary">
        <SlidersHorizontal size={15} />
        Apply
      </button>
      <button type="button" className="hd-reset" onClick={() => update({}, true)}>
        Clear
      </button>
    </form>
  );
}
