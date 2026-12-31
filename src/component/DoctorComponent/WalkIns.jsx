import Shimmer from "../Shimmer/Shimmer";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useApiService } from "../../hooks/useAuthWithAxios";
import { invalidateVisits } from "../../query/client";

export default function WalkIns({ path, today, schedule, online, onPending }) {
  const api = useApiService();
  const client = useQueryClient();
  const [drafts, setDrafts] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const usable = online && !schedule.isError && schedule.data?.fee > 0;
  const openings = usable ? schedule.data.openings : [];

  useEffect(() => {
    onPending(drafts.length > 0);
    if (!drafts.length) return;
    function warn(event) { event.preventDefault(); event.returnValue = ""; }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [drafts.length, onPending]);

  function intake(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = new FormData(form);
    const name = fields.get("name").trim();
    if (!name) return;
    const phone = fields.get("phone").trim() || null;
    if (drafts.some(d => d.name === name && d.phone === phone) &&
      !window.confirm("A similar arrival is waiting. Is this a different patient?")) return;
    const draft = { requestId: crypto.randomUUID(), name, phone };
    setDrafts(old => [...old, draft]);
    setMessage("Arrival added locally. No slot reserved yet.");
    form.reset();
  }

  function remove(id) {
    setDrafts(old => old.filter(d => d.requestId !== id));
  }

  async function submit(e, draft) {
    e.preventDefault();
    if (!online || sending.current) return;
    const values = new FormData(e.currentTarget);
    const choice = openings.find(s => s.slot === values.get("time"));
    if (!draft.attempt && (!choice || !values.has("consent"))) return;
    const body = draft.attempt || {
      requestId: draft.requestId, name: draft.name, phone: draft.phone,
      date: today, slot: choice.slot, time: choice.time, fee: schedule.data.fee, consent: true,
    };
    sending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const { data } = await api.post(path + "/walk-ins", body, { timeout: 15000 });
      if (!data?.appointmentId || !data.token) throw new Error("Incomplete ticket");
      remove(draft.requestId);
      setMessage((data.replay ? "Existing visit" : "Checked in") + " · Token #" + data.token +
        " · " + data.time.slice(0,5) + " · " + data.status.replaceAll("_", " "));
      void invalidateVisits(client);
    } catch (error) {
      const conflict = error.status === 409 || error.status === 400;
      // Preserve the exact payload when the server may have committed the booking.
      setDrafts(old => old.map(d => d.requestId === draft.requestId ?
        { ...d, attempt: conflict ? null : body } : d));
      setMessage(conflict ? "Check the current fee and choose an available time again." :
        "Booking unconfirmed. Retry the same request to check for an existing token.");
    } finally {
      sending.current = false;
      setBusy(false);
      void client.invalidateQueries({queryKey:["frontDesk"]});
    }
  }

  return <section className="walk-in">
    <h2><UserPlus/> In-person walk-ins</h2>
    <p>No account or email needed. Cash is due after consultation.</p>
    {!online && <p role="alert">Offline · Record arrivals now. Choose a slot and confirm after reconnecting.</p>}
    <p>Pending arrivals stay in this tab only. Leaving this page clears them.</p>
    <form onSubmit={intake} autoComplete="off">
      <input name="name" aria-label="Walk-in name" placeholder="Patient’s full name" required maxLength={100} pattern=".*\S.*"/>
      <input name="phone" aria-label="Walk-in phone" placeholder="Phone (optional)" type="tel" pattern="[0-9]{7,15}"/>
      <button>Add arrival</button>
    </form>
    <p role="status">{message}</p>
    {drafts.length > 0 && <h3>Pending arrivals · {drafts.length}</h3>}
    {drafts.map(d => <form className="fd-line" key={d.requestId} onSubmit={e => submit(e,d)}>
      <strong>{d.name}</strong>
      {d.attempt ? <>
        <span>{d.attempt.time.slice(0,5)} · ₹{d.attempt.fee} · Unconfirmed</span>
        <button disabled={!online || busy}>Retry same request</button>
      </> : openings.length ? <>
        <select required name="time" aria-label={"Time for " + d.name} defaultValue="">
          <option value="">Choose a slot</option>
          {openings.map(o => <option value={o.slot} key={o.slot}>{o.time.slice(0,5)}</option>)}
        </select>
        <label key={schedule.data.fee}><input type="checkbox" required name="consent"/> Patient agreed to this visit and ₹{schedule.data.fee} fee</label>
        <button disabled={busy}>Book & check in</button>
      </> : !online ? <span>Waiting for connection</span> : schedule.isFetching ? <Shimmer variant="slots" label="Checking times…"/> : <span>No bookable times. Refresh the schedule.</span>}
      <button type="button" className="discard" disabled={busy} onClick={() => {
        if (window.confirm("Discard this local arrival? This will not cancel any existing booking.")) {
          remove(d.requestId); setMessage("");
        }
      }}>Discard</button>
    </form>)}
  </section>;
}
