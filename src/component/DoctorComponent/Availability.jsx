import Shimmer from "../Shimmer/Shimmer";
import { useRescheduleWindow, withinWindow } from "./useRescheduleWindow";
import {useState} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {useApiService} from "../../hooks/useAuthWithAxios";
import {invalidateVisits} from "../../query/client";
import RescheduleModal from "./RescheduleModal";
import {time,dateLabel} from "./DoctorUI";
import {CalendarOff,Clock3,ShieldAlert} from "lucide-react";
import "./availability.css";

const base="/appointment/doctor/availability";
const days=["MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY","SATURDAY","SUNDAY"];
const labels={TEMPORARY:"Temporary absence",LUNCH:"Lunch break",EMERGENCY:"Emergency leave",HOLIDAY:"Holiday",VACATION:"Vacation",EXTEND:"Extra hours",BLOCK:"Blocked slot"};

function Week({week,save,busy}){
  const [draft,set]=useState(()=>({...week,hours:days.map(day=>week.hours.find(h=>h.day===day)||{day,closed:true})}));
  function change(i,patch){set({...draft,hours:draft.hours.map((h,n)=>i===n?{...h,...patch}:h)})}
  return <form onSubmit={e=>{e.preventDefault();save("/week",draft)}}>
    <h2><Clock3 size={19}/> Weekly hours</h2>
    {draft.hours.map((h,i)=><div className="av-day" key={h.day}>
      <label><input type="checkbox" checked={!h.closed} onChange={()=>change(i,{closed:!h.closed})}/>{h.day.slice(0,3)}</label>
      {h.closed?<span>Closed</span>:["open","close"].map(k=><input required key={k} type="time" aria-label={h.day+" "+k} value={h[k]?.slice(0,5)||""} onChange={e=>change(i,{[k]:e.target.value})}/>)}
    </div>)}
    <div className="av-pair">
      <label>Visit minutes<input required type="number" min="1" max="1440" value={draft.minutes||""} onChange={e=>set({...draft,minutes:+e.target.value})}/></label>
      <label>Daily limit<input type="number" min="1" max="1440" placeholder="Unlimited" value={draft.limit??""} onChange={e=>set({...draft,limit:e.target.value?+e.target.value:null})}/></label>
    </div>
    <button disabled={busy}>Save weekly hours</button>
  </form>
}
function Exception({date,today,save,busy}){
  const [kind,choose]=useState("TEMPORARY"),[start,setStart]=useState(date<today?today:date),[repeat,setRepeat]=useState([]),[partial,setPartial]=useState(false);
  const timed=["EXTEND","LUNCH"].includes(kind)||partial;
  function submit(e){
    e.preventDefault();
    const f=new FormData(e.currentTarget);
    save("/rules",{kind,start,end:f.get("end")||(repeat.length?null:start),from:f.get("from"),until:f.get("until"),weekdays:repeat});
  }
  return <form onSubmit={submit}>
    <h2><CalendarOff size={19}/> Leave & exceptions</h2>
    <label>Type<select value={kind} onChange={e=>{choose(e.target.value);setPartial(false)}}>{Object.entries(labels).filter(([k])=>k!=="BLOCK").map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <div className="av-pair">
      <label>From<input type="date" required min={today} value={start} onChange={e=>setStart(e.target.value)}/></label>
      <label>Through<input type="date" name="end" min={start}/></label>
    </div>
    {!["EXTEND","LUNCH"].includes(kind)&&<label><input type="checkbox" checked={partial} onChange={()=>setPartial(!partial)}/> Part of a day</label>}
    {timed&&<div className="av-pair"><label>Start time<input required type="time" name="from" defaultValue="13:00"/></label><label>End time<input required type="time" name="until" defaultValue="14:00"/></label></div>}
    <p>Repeat on selected weekdays</p>
    <div className="av-repeat">{days.map(day=><button type="button" key={day} aria-pressed={repeat.includes(day)} onClick={()=>setRepeat(repeat.includes(day)?repeat.filter(x=>x!==day):[...repeat,day])}>{day.slice(0,2)}</button>)}</div>
    <p>Leave the end date empty for {repeat.length?"weekly repetition until removed":"one day"}. Closures take priority over extra hours.</p>
    <button disabled={busy}>{kind==="EXTEND"?"Add hours":"Block availability"}</button>
  </form>
}
export default function Availability({board}){
  const api=useApiService(),client=useQueryClient();
  const [busy,setBusy]=useState(false),[message,say]=useState(""),[visit,select]=useState(null);
  const {data,isError,refetch}=useQuery({queryKey:["doctorSchedule","availability"],queryFn:async()=> (await api.get(base)).data,staleTime:0});
  const {date,today,available}=board;
  async function refresh(){await invalidateVisits(client)}
  async function save(path,body){
    if(busy)return;
    const cancel=path==="cancel";
    const notice=cancel?"Cancel this visit and initiate any eligible refund?":path.startsWith("/remove")?"Remove this exception and reopen eligible slots?":"Apply this schedule now? Newly affected patients and administrators will be notified. Bookings remain until reviewed.";
    if(!window.confirm(notice))return;
    setBusy(true);say("");
    try{
      const result=cancel?await api.put("/appointment/common/cancel-appointment",body):await api.post(base+path,body);
      if(!result?.success)throw Error();
      say(cancel?"Cancellation submitted. Online refunds may take time.":"Schedule saved. Review affected visits below.");
    }catch{say("Change could not be confirmed. Review the latest schedule, dates and time intervals.")}
    finally{await refresh();setBusy(false)}
  }
  const allowed=useRescheduleWindow(data?.affected);
  if(isError)return <button onClick={()=>refetch()}>Availability unavailable · Retry</button>;
  if(!data)return <Shimmer variant="list" label="Loading clinic hours…"/>;
  return <div className="av-desk">
    <p role="status">{message}</p>
    <section>
      <h2>{dateLabel(date)} · {board.zone}</h2>
      <p>{available.length} open times. Select a time to block that appointment slot.</p>
      <div className="av-times">{available.map(t=><button disabled={busy} key={t} onClick={()=>save("/rules",{kind:"BLOCK",start:date,end:date,from:t,weekdays:[]})}>{time(t)}</button>)}</div>
      {date>=today&&<button className="av-alert" disabled={busy} onClick={()=>save("/rules",{kind:"EMERGENCY",start:date,end:date,weekdays:[]})}><ShieldAlert size={17}/> Emergency leave · close this day</button>}
    </section>
    <section><h2>Affected appointments · {data.affected.length}</h2>
      {!data.affected.length&&<p>No upcoming visits need attention.</p>}
      {data.affected.map(v=><div className="av-item" key={v.appointmentId}><strong>{v.name} · {dateLabel(v.appointmentDate)} · {time(v.appointmentTime)}</strong>
        {v.pending?<span>Under admin review</span>:<>{allowed(v)&&<button disabled={busy} onClick={()=>withinWindow(v)&&select(v)}>Reschedule</button>}
        <button className="av-alert" disabled={busy} onClick={()=>save("cancel",{appointmentId:v.appointmentId,affectedSlotId:v.affectedSlotId,reason:"Clinic unavailable"})}>Cancel visit</button></>}
      </div>)}
    </section>
    <div className="av-columns">
      <Week key={JSON.stringify(data.week)} week={data.week} save={save} busy={busy}/>
      <Exception key={date} date={date} today={today} save={save} busy={busy}/>
    </div>
    <section><h2>Schedule exceptions</h2>
      {data.rules.filter(r=>!r.end||r.end>=today).map(r=><div className="av-item" key={r.id}>
        <strong>{r.kind==="ADMIN_BLOCK"?"Admin block":labels[r.kind]}</strong><span>{r.start}{r.end!==r.start?" – "+(r.end||"ongoing"):""} {r.from&&time(r.from)} {r.until&&" – "+time(r.until)} {r.weekdays.map(x=>x.slice(0,3)).join(" ")}</span>
        {r.kind!=="ADMIN_BLOCK" && <button disabled={busy} onClick={()=>save("/remove/"+r.id,{})}>Remove</button>}
      </div>)}
    </section>
    {visit&&<RescheduleModal selectedAppointment={visit} onClose={()=>select(null)} rescheduledBy="DOCTOR" onRescheduleSuccess={refresh}/>}
  </div>
}
