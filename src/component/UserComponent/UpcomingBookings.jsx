import { CalendarClock } from "lucide-react";

export default function UpcomingBookings({ visit, suspended, handleReschedule, handleCancel, checking }) {
  return <>
    {!suspended && <button className="bk-btn bk-change" disabled={!!checking} onClick={() => handleReschedule(visit)}>
      <CalendarClock size={16}/>Reschedule
    </button>}
    <button className="bk-cancel" disabled={!!checking} onClick={() => handleCancel(visit)}>
      {checking === visit.appointmentId ? "Checking…" : "Cancel"}
    </button>
  </>;
}
