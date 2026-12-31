import Shimmer from "./Shimmer/Shimmer";
import {useState} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {CalendarClock} from "lucide-react";
import {useApiService} from "../hooks/useAuthWithAxios";
import {invalidateVisits} from "../query/client";
import "./follow-up.css";

const privateQuery = {retry: false, gcTime: 0, staleTime: 0, refetchOnWindowFocus: false};
export function plusDays(day, offset) {
  const value = new Date(day + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + offset);
  return value.toISOString().slice(0, 10);
}

function Terms({plan}) {
  return <div className="fu-terms">
    <strong>{plan.state.replaceAll("_", " ")}</strong>
    <p>{plan.day ? plan.day + " · " + plan.time.slice(0, 5) + " · " + plan.zone :
      plan.dueDate + " through " + plan.validUntil}</p>
    <p>{plan.fee === 0 ? "Free follow-up" : "₹" + plan.fee + " payable at clinic"}
      {plan.policy === "DISCOUNT" && " · " + plan.discount + "% off"}</p>
  </div>;
}

function Recommend({plan, submit, busy}) {
  const [period, setPeriod] = useState(plan.dueDate ? "custom" : "none");
  const [due, setDue] = useState(plan.dueDate || "");
  const [until, setUntil] = useState(plan.validUntil || "");
  const [policy, setPolicy] = useState(plan.policy || "REGULAR");
  const [discount, setDiscount] = useState(plan.discount || 20);
  function choose(value) {
    setPeriod(value);
    if (value !== "custom" && value !== "none") {
      const start = plusDays(plan.today, Number(value));
      setDue(start);
      setUntil(plusDays(start, 6));
    }
  }
  const none = period === "none";
  const fee = policy === "FREE" ? 0 : policy === "DISCOUNT"
    ? Math.max(1, Math.round(plan.baseFee * (100 - Number(discount)) / 100)) : plan.baseFee;
  function save(event) {
    event.preventDefault();
    submit({revision: plan.revision, dueDate: none ? null : due, validUntil: none ? null : until,
      expectedBaseFee: plan.baseFee, policy: none ? null : policy,
      discount: policy === "DISCOUNT" ? Number(discount) : 0});
  }
  return <form onSubmit={save}>
    <label>Follow-up required?
      <select disabled={busy} value={period} onChange={e => choose(e.target.value)}>
        <option value="none">No follow-up</option>
        {[3, 7, 15, 30].map(days => <option key={days} value={days}>After {days} days</option>)}
        <option value="custom">Custom date</option>
      </select>
    </label>
    {!none && <>
      <div className="fu-row">
        <label>Recommended date<input type="date" required min={plusDays(plan.today, 1)}
          value={due} onChange={e => {
            setPeriod("custom");
            setDue(e.target.value);
            setUntil(e.target.value ? plusDays(e.target.value, 6) : "");
          }}/></label>
        <label>Valid through<input required type="date" min={due} value={until}
          onChange={e => setUntil(e.target.value)}/></label>
      </div>
      <div className="fu-row">
        <label>Fee policy<select value={policy} onChange={e => setPolicy(e.target.value)}>
          <option value="REGULAR">Regular fee</option>
          <option value="FREE">Free</option>
          <option value="DISCOUNT">Discounted</option>
        </select></label>
        {policy === "DISCOUNT" && <label>Discount (%)<input required type="number" min="1" max="99"
          value={discount} onChange={e => setDiscount(e.target.value)}/></label>}
      </div>
      <p>Patient fee · ₹{fee} · Patient confirmation required</p>
    </>}
    <button className="fu-primary" disabled={busy || (none && !plan.dueDate)}>
      {none ? "Withdraw recommendation" : "Send recommendation"}
    </button>
  </form>;
}

function ChooseSlot({path, plan, doctorName, submit, busy}) {
  const api = useApiService();
  const [day, setDay] = useState(plan.dueDate < plan.today ? plan.today : plan.dueDate);
  const [choice, select] = useState(null);
  const slots = useQuery({...privateQuery, queryKey: ["slots", path, day, plan.revision],
    queryFn: async ({signal}) => (await api.get(path + "/slots", {day}, {signal})).data});
  if (choice) return <div className="fu-review">
    <strong>Confirm follow-up for {plan.patient}</strong>
    <p>{doctorName} · {day} · {choice.time.slice(0, 5)} ({plan.zone})</p>
    <p>{plan.fee ? "₹" + plan.fee + " payable at clinic" : "Free follow-up"}</p>
    <div className="fu-row">
      <button disabled={busy} onClick={() => select(null)}>Change slot</button>
      <button className="fu-primary" disabled={busy} onClick={async () => {
        const ok = await submit({revision: plan.revision, confirmed: true, fee: plan.fee,
          slotId: choice.id, day, time: choice.time});
        if (!ok) select(null);
      }}>Confirm appointment</button>
    </div>
  </div>;
  return <>
    <label>Choose a date<input type="date" min={plan.today > plan.dueDate ? plan.today : plan.dueDate}
      max={plan.validUntil} value={day} onChange={e => {
        if (e.target.value && e.target.validity.valid) setDay(e.target.value);
      }}/></label>
    {slots.isError ? <button onClick={() => slots.refetch()}>Retry available times</button> :
      slots.isFetching ? <Shimmer variant="slots" label="Checking availability…"/> : !slots.data?.length ?
        <p>No available times. Try another date or contact the clinic.</p> :
        <div className="fu-row">{slots.data.map(slot => <button key={slot.id}
          onClick={() => select(slot)}>{slot.time.slice(0, 5)}</button>)}</div>}
  </>;
}

export default function FollowUp({id, doctor = false, doctorName}) {
  const api = useApiService();
  const client = useQueryClient();
  const [open, toggle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const path = (doctor ? "/appointment/doctor/consultations/" : "/appointment/user/appointments/") + id + "/follow-up";
  const query = useQuery({...privateQuery, enabled: open, queryKey: ["follow-up", path],
    queryFn: async ({signal}) => (await api.get(path, {}, {signal})).data});
  const plan = query.data;
  async function submit(payload) {
    setBusy(true);
    fail("");
    try {
      const response = doctor ? await api.put(path, payload) : await api.post(path + "/confirm", payload);
      client.setQueryData(["follow-up", path], response.data);
      if (!doctor) invalidateVisits(client);
      return true;
    } catch (e) {
      fail(e.status === 400 ? "Check the fee and dates." : "Could not confirm the change. Review the latest details.");
      await query.refetch();
      if (!doctor) client.invalidateQueries({queryKey: ["slots", path]});
      return false;
    } finally {
      setBusy(false);
    }
  }
  return <div className="fu-panel">
    <button type="button" disabled={busy} aria-expanded={open} onClick={() => toggle(!open)}>
      <CalendarClock size={18}/> {open ? "Hide follow-up" : "Follow-up appointment"}
    </button>
    {open && <div className="fu-content">
      {error && <p role="alert">{error}</p>}
      {query.isError ? <button onClick={() => query.refetch()}>Retry follow-up</button> :
        !plan || query.isFetching ? <Shimmer variant="text" label="Loading follow-up…"/> : <>
          {plan.dueDate && <Terms plan={plan}/>}
          {doctor && !plan.bookingId && <Recommend key={plan.revision} plan={plan} submit={submit} busy={busy}/>}
          {!doctor && plan.state === "NONE" && <p>No follow-up recommended.</p>}
          {!doctor && plan.state === "RECOMMENDED" && <ChooseSlot key={plan.revision} plan={plan}
            path={path} doctorName={doctorName} submit={submit} busy={busy}/>}
        </>}
    </div>}
  </div>;
}
