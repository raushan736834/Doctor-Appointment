import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useApiService } from "../../hooks/useAuthWithAxios";
import { invalidateVisits } from "../../query/client";
import { Modal, Initials, Badge, time, dateLabel, active } from "./DoctorUI";
import { ArrowRight, Clock3 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export const root = "/appointment/doctor/workspace";
const actions = { ENQUEUE:"Add to waiting", SKIP:"Skip temporarily", RETURN:"Return to queue", NO_SHOW_VISIT:"Mark no-show",  CHECK_IN: "Check in", START: "Start consultation", COMPLETE: "Open consultation" };
export function canMarkMissed(v,board){
  if(!active(v)||v.started||v.pending||v.date!==board.today||!["SCHEDULED","SKIPPED","CALLED"].includes(v.phase))return false;
  const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5))+Number(t.slice(6,8)||0)/60;
  return minutes(board.now)>=minutes(v.time)+(board.graceMinutes??15);
}
function command(v, board) {
  if (!active(v) || v.pending) return [];
  if (v.started) return ["COMPLETE"];
  if (v.date !== board.today) return [null, "Check-in is available on the appointment date."];
  if(v.phase==="NO_SHOW")return [];
  if(v.phase==="SKIPPED")return ["RETURN"];
  if (!v.arrival) return ["CHECK_IN"];
  if(v.phase==="CHECKED_IN")return ["ENQUEUE"];
  if(board.paused)return [null,"Resume the queue to start a consultation."];
  if(board.visits.some(x=>x.id!==v.id&&active(x)&&!x.pending&&x.phase==="CALLED"))return [null,"Another patient has been called."];
  if (board.activeDay) return [null, "Complete the current consultation first."];
  if (v.time > board.now) return [null, "You can start at " + time(v.time) + "."];
  return ["START"];
}

export function Next({ v, board, open }) {
  const [action] = v ? command(v, board) : [];
  return (
    <section className="dw-next">
      <div className="dw-head">
        <h2>{v?.started ? "In consultation" : "Next consultation"}</h2>
        <Clock3 size={19} />
      </div>
      {v ? (
        <>
          <div className="dw-person">
            <Initials name={v.name} />
            <div>
              <strong>{v.name || "Patient"}</strong>
              <p>
                {time(v.time)} ·{" "}
                {v.arrival ? "Checked in" : v.method === "ONLINE" ? "Online payment" : "Pay at clinic"}
              </p>
            </div>
          </div>
          <button onClick={() => open(v)}>
            {actions[action] || "View appointment"} <ArrowRight size={17} />
          </button>
        </>
      ) : (
        <>
          <p>No consultations left on this schedule.</p>
          <Link to="/doctor/calendar">
            Open calendar <ArrowRight size={17} />
          </Link>
        </>
      )}
    </section>
  );
}

export default function VisitPanel({ v, close, board, refresh, extra }) {
  const navigate=useNavigate();
  const api = useApiService(),
    client = useQueryClient();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [action, hint] = command(v, board);
  async function save(override) {
    const action=typeof override==="string"?override:command(v,board)[0];
    if (!action || busy) return;
    setBusy(true);
    try {
      const response = await api.post(root + "/" + v.id + "/" + action, action==="NO_SHOW_VISIT"?{slotId:v.slotId,phase:v.phase}:{slotId:v.slotId});
      if (!response?.success) throw Error();
      close();
      if(action==="START")navigate("/doctor/consultations/"+v.id);
    } catch (e) {
      setError(
        e.status === 409
          ? "The visit changed or another consultation is active. Reopen the visit to check its status."
          : "Could not confirm this change. Refresh the schedule before trying again.",
      );
      setBusy(false);
    } finally {
      invalidateVisits(client);
      refresh();
    }
  }
  return (
    <Modal className="dw-drawer" busy={busy} close={close} name="Appointment details">
      <h2>Appointment details</h2>
      <div className="dw-person">
        <Initials name={v.name} />
        <div>
          <strong>{v.name || "Patient"}</strong>
          <Badge v={v} />
        </div>
      </div>
      <dl>
        {[
          ["Appointment", dateLabel(v.date)],
          ["Time", time(v.time)],
          ["Payment method", v.method === "ONLINE" ? "Online" : "At clinic"],
          ["Booking ID", v.id],
          ...[
            ["Arrived", v.arrival],
            ["Consultation started", v.started],
            ["Completed", v.completed],
          ]
            .filter(([, t]) => t)
            .map(([k, t]) => [
              k,
              new Date(t).toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit",
                timeZone: board.zone,
              }),
            ]),
        ].map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      {extra?.(busy)}
      {v.pending && <p>Cancellation awaiting administrator approval.</p>}
      {active(v)&&!v.started&&!v.pending&&v.date===board.today&&<div className="queue-options">
        {["WAITING","CHECKED_IN","CALLED"].includes(v.phase)&&<button disabled={busy} onClick={()=>save("SKIP")}>Skip temporarily</button>}
        {canMarkMissed(v,board)&&<button disabled={busy} onClick={()=>window.confirm(v.arrival?"Confirm this patient left before consultation?":"Confirm this patient did not arrive?")&&save("NO_SHOW_VISIT")}>Mark no-show</button>}
      </div>}
      {v.phase==="NO_SHOW" && <Link to="/doctor/attendance">Review or correct no-show</Link>}
      {hint && <p>{hint}</p>}
      {v.started&&!v.pending&&(active(v)||v.status==="COMPLETED")&&<Link className="dw-primary" to={"/doctor/consultations/"+v.id}>{v.status==="COMPLETED"?"View signed record":"Open consultation"}</Link>}
      {action && action!=="COMPLETE" && (
        <div className="dw-confirm">
          <b>{actions[action]}?</b>
          <p>
            {action === "CHECK_IN"
              ? "Confirm that this patient has arrived."
              : action === "RETURN" || action === "ENQUEUE"
                ? "Include this patient in the waiting queue."
              : action === "START"
                ? "This starts the visit and prevents cancellation and rescheduling."
                : "Confirm this queue change."}
          </p>
          <button disabled={busy || !!error} className="dw-primary" onClick={save}>
            {busy ? "Saving…" : "Confirm " + actions[action].toLowerCase()}
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {active(v) && !v.started && (
        <Link to={"/doctor/appointments?date=" + v.date} onClick={close}>
          Manage appointments for this day →
        </Link>
      )}
    </Modal>
  );
}
