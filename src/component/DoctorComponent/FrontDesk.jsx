import Shimmer from "../Shimmer/Shimmer";
import { useRescheduleWindow } from "./useRescheduleWindow";
import WalkIns from "./WalkIns";
import useOnline from "../../hooks/useOnline";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, UsersRound, LogOut } from "lucide-react";
import { useAuth } from "../GlobalComponent/AuthProvider";
import { useApiService } from "../../hooks/useAuthWithAxios";
import { invalidateVisits } from "../../query/client";
import "./front-desk.css";

const root = "/front-desk";
function useDesk(path, date, refresh = false) {
  const api = useApiService();
  return useQuery({
    queryKey: ["frontDesk", path, date],
    queryFn: async ({ signal }) => (await api.get(path, date ? { date } : {}, { signal })).data,
    gcTime: 0, staleTime: 0, refetchInterval: refresh ? 30000 : false,
  });
}

function useAction() {
  const api = useApiService();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function run(path, body, success, method = "post") {
    if (busy) return false;
    setBusy(true);
    setMessage("");
    try {
      const result = await api[method](path, body);
      setMessage(success + (result.data?.number ? " · Receipt " + result.data.number : ""));
      if (!path.endsWith("/code")) {
        await Promise.all([client.invalidateQueries({ queryKey: ["frontDesk"] }), invalidateVisits(client)]);
      }
      return true;
    } catch (error) {
      setMessage(error.status === 429 ? "Wait a minute before requesting another code." :
        "Could not confirm the change. Refresh and check access, availability or the booking code before trying again.");
      await client.invalidateQueries({ queryKey: ["frontDesk"] });
      return false;
    } finally { setBusy(false); }
  }
  return { busy, message, run };
}

function Team() {
  const team = useDesk(root + "/team");
  const { busy, message, run } = useAction();
  if (team.isError) return <p role="alert">Could not load staff.</p>;
  if (!team.data) return <Shimmer variant="list" label="Loading team…"/>;
  return <>
    <section><h2>Clinic team</h2>
      <p>Use a dedicated staff email. New receptionists set their own password through Forgot password.</p>
      <form onSubmit={async e => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = Object.fromEntries(new FormData(form));
        if (window.confirm("Grant front desk access to " + data.email + "?") &&
          await run(root + "/team", data, "Access granted.")) form.reset();
      }}>
        <input required aria-label="Staff name" placeholder="Staff name" name="name" maxLength={80}/>
        <input required aria-label="Staff email" placeholder="Staff email" name="email" type="email"/>
        <button disabled={busy}>Assign receptionist</button>
      </form>
      <p role="status">{message}</p>
      {team.data.members.map(m => <div className="fd-line" key={m.id}>{m.email}
        <button disabled={busy} onClick={() => window.confirm("Remove access for " + m.email + "?") &&
          run(root + "/team/" + m.id, undefined, "Access removed.", "delete")}>Revoke access</button></div>)}
    </section>
    <section><h2>Recent activity</h2>
      {team.data.audit.map((event, i) => <div className="fd-line" key={i}>
        <time>{new Date(event.at).toLocaleString()}</time><strong>{event.operation.replaceAll("_", " ")}</strong>
        <span>{event.actor}</span><small>{event.reference}</small></div>)}
    </section>
  </>;
}

function Openings({ options }) {
  return <select aria-label="Available time" name="slot" required defaultValue="">
    <option value="">Choose a time</option>
    {options.map(o => <option key={o.slot} value={o.slot}>{o.time.slice(0, 5)}</option>)}
  </select>;
}

function Registration({ options, today, run, path }) {
  const [draft, setDraft] = useState(null);
  if (draft) return <form onSubmit={async e => {
    e.preventDefault();
    const code = new FormData(e.currentTarget).get("code");
    if (await run(path + "/book", { ...draft, code }, draft.walkIn ? "Booked and checked in." : "Appointment booked.")) setDraft(null);
  }}>
    <span>{draft.name} · {draft.email} · {options.find(o => o.slot === draft.slot)?.time.slice(0,5) || "Unavailable"}</span>
    <input name="code" aria-label="Booking code" placeholder="8-digit booking code" required pattern="[0-9]{8}" autoComplete="off"/>
    <button>Confirm cash booking</button>
    <button type="button" onClick={() => setDraft(null)}>Start over</button>
  </form>;
  if (!options.length) return <p>No open slots for this day.</p>;
  return <form onSubmit={async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    data.walkIn = data.walkIn === "on";
    if (await run(path + "/code", data, "Ask for the emailed booking code within five minutes. Never request a password reset code.")) setDraft(data);
  }}>
    <input name="name" placeholder="Patient name" aria-label="Patient name" maxLength={100} required/>
    <input name="email" placeholder="Account email" aria-label="Account email" type="email" required/>
    <input name="phone" placeholder="Phone" aria-label="Phone" type="tel" pattern="[0-9]{7,15}" required/>
    <Openings options={options}/>
    {today && <label><input type="checkbox" name="walkIn"/> Walk-in · check in now</label>}
    <button>Send booking code</button>
  </form>;
}

function Proposal({ row, path, run, today, close }) {
  const [date, setDate] = useState(today);
  const schedule = useDesk(path, date);
  return <form onSubmit={async e => {
    e.preventDefault();
    const target = new FormData(e.currentTarget).get("slot");
    if (await run(path + "/" + row.id + "/reschedule", { slot:row.slot, target },
      "Proposal sent. The original booking stays until the patient accepts.")) close();
  }}>
    <input type="date" aria-label="Proposed date" min={today} required value={date} onChange={e => e.target.value && setDate(e.target.value)}/>
    {schedule.isError ? <span>Cannot load times.</span> : schedule.data?.openings.length ?
      <><Openings key={date} options={schedule.data.openings}/><button>Send for patient approval</button></> : <span>No times available</span>}
    <button type="button" onClick={close}>Close</button>
  </form>;
}

const actions = {
  SCHEDULED: ["CHECK_IN", "NO_SHOW_VISIT"], CHECKED_IN: ["ENQUEUE", "SKIP"],
  WAITING: ["SKIP"], CALLED: ["SKIP", "NO_SHOW_VISIT"], SKIPPED: ["RETURN", "NO_SHOW_VISIT"],
};
function Schedule({ owner, clinic, onPending, pending, online }) {
  const path = root + "/" + encodeURIComponent(clinic.doctor) + "/" + clinic.clinic;
  const [date, setDate] = useState(clinic.today);
  const [proposal, setProposal] = useState(null);
  const { busy, message, run } = useAction();
  const day = useDesk(path, date, true);
  const today = date === clinic.today;
  const rows = day.data?.rows || [];
  const allowed=useRescheduleWindow(owner?rows:[]);
  const control = (name, minutes) => run(path + "/queue/" + name, { day:date, minutes }, "Queue updated.");
  return <>
    <div className="fd-line"><h2><CalendarDays/> Daily appointments</h2>
      <input type="date" aria-label="Schedule date" min={clinic.today} value={date} disabled={busy || pending || !online}
        onChange={e => { if (e.target.value) { setDate(e.target.value); setProposal(null); } }}/>
      <button disabled={!online} onClick={() => day.refetch()}>Refresh</button>
    </div>
    <p role="status">{busy ? "Updating…" : message}</p>
    {today && <WalkIns path={path} today={clinic.today} schedule={day} online={online} onPending={onPending}/>}
    {day.isError ? <p role="alert">Schedule unavailable. Check clinic access.</p> : !day.data ? <Shimmer variant="table" label="Loading schedule…"/> :
      <fieldset disabled={busy || !online}>
        <section><h2>Appointment with email confirmation</h2>
          <p>Pay at clinic · Each booking creates a separate patient identity.</p>
          <Registration key={date} options={day.data.openings} today={today} run={run} path={path}/>
        </section>
        <section>
          <div className="fd-line"><h2><UsersRound/> {rows.length} visits</h2>
            {today && <>
              <button disabled={day.data.paused} onClick={() => control("CALL_NEXT")}>Call next</button>
              <button onClick={() => control(day.data.paused ? "RESUME" : "PAUSE")}>{day.data.paused ? "Resume" : "Pause"}</button>
              <form onSubmit={e => {e.preventDefault(); control("DELAY", Number(e.currentTarget.elements.minutes.value));}}>
                <input aria-label="Delay in minutes" type="number" name="minutes" required min="1" max="180" defaultValue="15"/>
                <button>Notify delay (min)</button>
              </form>
            </>}
          </div>
          {!rows.length && <p>No appointments for this day.</p>}
          {rows.map(row => <div key={row.id} className="fd-line">
            <time>{row.time.slice(0,5)}</time><strong>{row.patient}{row.inPersonWalkIn && <small className="block text-teal-700">In-person walk-in</small>}</strong>
            <span>{row.token && "#" + row.token + " · "}{row.status === "COMPLETED" ? "Completed" : row.phase.replaceAll("_"," ")}</span>
            {today && row.status !== "COMPLETED" && actions[row.phase]?.filter(a=>a!=="NO_SHOW_VISIT" || row.canMarkMissed).map(a =>
              <button key={a} onClick={() => (a !== "NO_SHOW_VISIT" || window.confirm(row.phase==="SCHEDULED"?"Confirm this patient did not arrive?":"Confirm this patient left before consultation?")) &&
                run(path + "/" + row.id + "/queue/" + a, a==="NO_SHOW_VISIT"?{slotId:row.slot,phase:row.phase}:{slotId:row.slot}, "Queue updated.")}>
                {a === "NO_SHOW_VISIT" ? "No-show" : a.replaceAll("_"," ").toLowerCase()}</button>)}
            {row.due > 0 && <button onClick={() => window.confirm("Confirm receipt of ₹" + row.due/100 + " in cash from " + row.patient + "?") &&
              run(path + "/" + row.id + "/cash", { paise:row.due, confirmed:true }, "Cash recorded.")}>Collect ₹{row.due/100}</button>}
            {row.movable && (!owner || allowed(row)) && (proposal === row.id ?
              <Proposal row={row} path={path} run={run} today={clinic.today} close={() => setProposal(null)}/> :
              <button onClick={() => setProposal(row.id)}>Propose new time</button>)}
          </div>)}
        </section>
      </fieldset>}
  </>;
}

export default function FrontDesk({ owner = false }) {
  const { logout } = useAuth();
  const online = useOnline();
  const [pending, setPending] = useState(false);
  const [team, setTeam] = useState(false);
  const [selected, setSelected] = useState("");
  const clinics = useDesk(root + "/clinics", null, true);
  const key = c => c.doctor + "/" + c.clinic;
  const active = clinics.data?.find(c => key(c) === selected) || (!selected && clinics.data?.[0]);
  useEffect(() => { setPending(false); }, [active?.doctor,active?.clinic,active?.today]);
  return <main className="fd">
    <header><div><small>HEYDOCTOR / CLINIC</small><h1>Front desk</h1></div>
      {owner ? <button disabled={pending || !online} onClick={() => setTeam(!team)}>{team ? "Schedule" : "Staff & audit"}</button> :
        <button onClick={logout}><LogOut size={16}/> Sign out</button>}
    </header>
    {clinics.isError && (!clinics.data || [401,403].includes(clinics.error?.status)) ? <p role="alert">Cannot load clinics.</p> : !clinics.data ? <Shimmer variant="list" label="Loading clinics…"/> :
      <><select aria-label="Clinic and doctor" disabled={pending || !online} value={active ? key(active) : ""} onChange={e => setSelected(e.target.value)}>
        {!active && <option value="">Select a clinic</option>}
        {clinics.data.map(c => <option key={key(c)} value={key(c)}>{c.label}</option>)}
      </select>
      {!active ? <p>No active clinic selected. Ask your doctor to check your assignment.</p> :
        team && owner ? <Team/> : <Schedule owner={owner} key={key(active)+active.today} clinic={active} pending={pending} onPending={setPending} online={online}/>}</>}
  </main>;
}
