import Shimmer from "../Shimmer/Shimmer";
import { useRescheduleWindow, withinWindow } from "./useRescheduleWindow";
import {useState,useRef} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {useSearchParams} from "react-router-dom";
import {ChevronLeft,ChevronRight,CalendarDays,RefreshCw} from "lucide-react";
import {useApiService} from "../../hooks/useAuthWithAxios";
import {invalidateVisits} from "../../query/client";
import VisitPanel from "./VisitPanel";
import {Modal,dateLabel,time} from "./DoctorUI";
import {modes,colors,status,label,period,advance,movable} from "./calendarModel";
import "./calendar.css";

const root="/appointment/doctor/calendar";
const short=d=>dateLabel(d,{month:"short",day:"numeric"});
const long=d=>dateLabel(d,{weekday:"short",month:"short",day:"numeric"});
function useRange(start,days){
  const api=useApiService();
  return useQuery({
    queryKey:["doctorSchedule","calendar",start,days],
    queryFn:async({signal})=>(await api.get(root,{start,days},{signal})).data,
    staleTime:0,gcTime:0,refetchInterval:15000,refetchOnWindowFocus:"always"
  });
}

function Patient({visit,board,busy,change}){
  const allowed=useRescheduleWindow([visit]);
  const api=useApiService();
  const {data,isError}=useQuery({
    queryKey:["doctorSchedule","details",visit.id,visit.slotId],
    queryFn:async({signal})=>(await api.get(root+"/"+visit.id,{}, {signal})).data,
    staleTime:0,gcTime:0
  });
  return <>
    <dl>
      <div><dt>Consultation</dt><dd>{visit.phase.replaceAll("_"," ").toLowerCase()}</dd></div>
      {data&&[["Patient phone",data.phone],["Patient email",data.email],["Payment status",data.payment]].map(([name,value])=>
        <div key={name}><dt>{name}</dt><dd>{value||"Not provided"}</dd></div>)}
    </dl>
    {isError?<p role="alert">Unable to load patient information.</p>:!data?<Shimmer variant="profile" label="Loading patient details…"/>:<>
      <p><strong>Previous visits with you</strong></p>
      {data.history.length?data.history.map(h=><p key={h.date+h.time}>{dateLabel(h.date)} · {time(h.time)}</p>):<p>No matching completed visits.</p>}
    </>}
    {movable(visit,board)&&<div className="hc-actions">
      {allowed(visit)&&<button disabled={busy} onClick={()=>change("move")}>Reschedule</button>}
      <button disabled={busy} onClick={()=>change("cancel")}>Cancel visit</button>
    </div>}
  </>;
}

function ChangeDialog({visit,board,action,drop,close,done}){
  const api=useApiService(),client=useQueryClient();
  const moving=action==="move";
  const [day,setDay]=useState(drop?.date||visit.date);
  const [id,select]=useState(drop?.id||"");

  const [reason,setReason]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,say]=useState("");
  const q=useQuery({
    queryKey:["doctorSchedule","target",day],
    queryFn:async({signal})=>(await api.get(root,{start:day,days:1},{signal})).data,
    enabled:moving&&!!day,staleTime:0,gcTime:0
  });
  const slots=(q.data?.slots||[]).filter(s=>!s.unavailable&&s.date===day);
  const target=slots.find(s=>s.id===id);
  const allowed=useRescheduleWindow([visit]);
  const valid=moving?allowed(visit)&&target&&!q.isFetching:reason.trim();
  async function submit(e){
    e.preventDefault();
    if(!valid||busy||(moving&&!withinWindow(visit)))return;
    setBusy(true);
    try{
      const result=await api.post(root+"/"+visit.id+"/"+action,{
        slotId:visit.slotId,target:target?.id,confirmed:true,reason:reason.trim()
      });
      if(!result?.success)throw Error();
      done(moving?"Request sent. The current appointment stays booked until the patient accepts.":result.data==="CANCEL_PENDING"?"Cancellation pending refund processing.":"Appointment cancelled.",visit.date);
    }catch{
      say("Unable to confirm this change. Close and review the updated calendar before trying again.");
    }finally{
      invalidateVisits(client);
      setBusy(false);
    }
  }
  return <Modal name="Confirm appointment change" busy={busy} close={close}>
    <form className="hc-change" onSubmit={submit}>
      <h2>{moving?"Reschedule visit":"Cancel visit"}</h2>
      <p><strong>{visit.name}</strong><br/>{dateLabel(visit.date)} · {time(visit.time)}</p>
      {moving?<>
        <label>New date<input type="date" min={board.today} value={day} onChange={e=>{setDay(e.target.value);select("");}}/></label>
        <label>New time<select value={target?.id||""} onChange={e=>{select(e.target.value);}}>
          <option value="">Select an open time</option>
          {slots.map(s=><option key={s.id} value={s.id}>{time(s.time)}</option>)}
        </select></label>
        {q.isError?<p role="alert">Could not load available times.</p>:q.isFetching?<Shimmer variant="slots" label="Checking openings…"/>:day&&!slots.length?<p>No open times on this day.</p>:null}
        {target&&<p className="hc-agree">Propose {dateLabel(day)} at {time(target.time)} ({board.zone}). The patient must accept before the booking changes.</p>}
      </>:<>
        <label>Reason for cancellation<textarea maxLength={200} required value={reason} onChange={e=>setReason(e.target.value)}/></label>
        <p>This will cancel the visit and initiate any eligible refund.</p>
      </>}
      {moving&&!allowed(visit)&&<p role="alert">The three-hour rescheduling window has closed.</p>}
      {error&&<p role="alert">{error}</p>}
      <div className="hc-actions">
        <button type="button" disabled={busy} onClick={close}>Go back</button>
        <button disabled={!valid||busy||!!error}>{busy?"Saving…":moving?"Send request to patient":"Confirm cancellation"}</button>
      </div>
    </form>
  </Modal>
}

function CalendarGrid({mode,dates,day,board,go,open,move}){
  const drag=useRef(null);
  const allowed=useRescheduleWindow(board.visits);
  const month=mode==="Month",agenda=mode==="Agenda";
  const grouped=new Map(dates.map(d=>[d,[]]));
  for(const v of board.visits)grouped.get(v.date)?.push({...v,visit:true});
  for(const s of board.slots)grouped.get(s.date)?.push(s);
  const events=(d,rows)=>{
    const visits=rows.filter(r=>r.visit);
    const slots=rows.filter(r=>!r.visit);
    const free=slots.filter(r=>!r.unavailable).length;
    const blocked=slots.length-free;
    const items=month?visits.slice(0,3):agenda?visits:rows.sort((a,b)=>a.time.localeCompare(b.time));
    return <>
      {items.map(r=>r.visit?
        <button key={r.id} className={"hc-event "+colors[status(r)]}
          draggable={!month&&!agenda&&movable(r,board)&&allowed(r)}
          onDragStart={e=>{if(!withinWindow(r)){e.preventDefault();return;}drag.current=r;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain","Clinic visit")}}
          onDragEnd={()=>drag.current=null} onClick={()=>open(r)}
          title={time(r.time)+" · "+r.name+" · "+label(r)}>
          <span>{time(r.time)} · {label(r)}</span><strong>{r.name||"Patient"}</strong>
        </button>
        :r.unavailable?<div className="hc-event grey" key={r.id}>{time(r.time)} · Unavailable</div>:
        <div className="hc-opening" key={r.id}
          onDragOver={e=>{if(drag.current){e.preventDefault();e.currentTarget.classList.add("hc-over")}}}
          onDragLeave={e=>e.currentTarget.classList.remove("hc-over")}
          onDrop={e=>{e.preventDefault();e.currentTarget.classList.remove("hc-over");if(withinWindow(drag.current))move(drag.current,r);drag.current=null}}>
          {time(r.time)} · Open
        </div>)}
      {month&&visits.length>3&&<button className="hc-more" onClick={()=>go(d,"Day")}>+{visits.length-3} more</button>}
      {(month||agenda)&&slots.length>0&&<button className="hc-more" onClick={()=>go(d,"Day")}>{free} open{blocked?" · "+blocked+" unavailable":""}</button>}
      {!rows.length&&<small>{d<board.today?"No visits":"No slots published"}</small>}
    </>
  };
  return <div className="hc-scroll">
    <div className={"hc-grid hc-"+mode}>
      {dates.map(d=><section key={d} className={(d===board.today?"hc-today ":"")+(month&&d.slice(0,7)!==day.slice(0,7)?"hc-out":"")}>
        <button className="hc-date" onClick={()=>go(d,"Day")}>{long(d)}{d===board.today?" · Today":""}</button>
        <div>{events(d,grouped.get(d))}</div>
      </section>)}
    </div>
  </div>
}

export default function DoctorCalendar(){
  const [params,setParams]=useSearchParams();
  const [selected,show]=useState(null),[message,say]=useState("");
  const mode=modes.includes(params.get("view"))?params.get("view"):"Week";
  const clock=useRange(undefined,1);
  const input=params.get("date");
  const day=/^\d{4}-\d\d-\d\d$/.test(input)&&Number.isFinite(Date.parse(input))?input:clock.data?.today;
  const span=period(day||"2000-01-01",mode);
  const range=useRange(day?span.start:undefined,day?span.days:1);
  const board=range.data;
  function go(date,view=mode){
    show(null);say("");setParams({date,view});
  }
  if(!day||!board)return <div className="dw-home">{clock.isError||range.isError?<button onClick={()=>{setParams({});clock.refetch();range.refetch()}}>Calendar unavailable · Retry today</button>:<Shimmer variant="table" label="Loading calendar…"/>}</div>;
  const visit=board.visits.find(v=>v.id===selected?.id&&v.slotId===selected?.slotId);
  const title=mode==="Month"?dateLabel(day,{month:"long",year:"numeric"}):mode==="Day"?dateLabel(day):short(day===span.start?day:span.start)+" – "+dateLabel(span.dates.at(-1));
  return <div className="dw-home hc">
    <div className="hc-top">
      <div><small>CLINIC CALENDAR · {board.zone}</small><h1>{title}</h1></div>
      <div className="hc-tabs">{modes.map(m=><button key={m} aria-pressed={mode===m} onClick={()=>go(day,m)}>{m}</button>)}</div>
    </div>
    <div className="hc-card">
      <div className="hc-controls">
        <button onClick={()=>go(board.today)}>Today</button>
        <button aria-label="Previous period" onClick={()=>go(advance(day,mode,-1))}><ChevronLeft size={16}/></button>
        <button aria-label="Next period" onClick={()=>go(advance(day,mode,1))}><ChevronRight size={16}/></button>
        <label><CalendarDays size={16}/><input type="date" aria-label="Choose calendar date" value={day} onChange={e=>e.target.value&&go(e.target.value)}/></label>
        <button aria-label="Refresh calendar" onClick={()=>range.refetch()}><RefreshCw size={15}/></button>
        <strong>{board.visits.length} visits in view</strong>
      </div>
      <div className="hc-legend">{Object.entries(colors).map(([k,v])=><span key={k} className={v}>{k}</span>)}</div>
      <p role="status">{range.isError?"Showing last schedule. Refresh failed.":message||(["Day","Week"].includes(mode)?"Select a visit for details or drag an upcoming visit to an open time.":"Select a date to see all openings.")}</p>
      <CalendarGrid mode={mode} day={day} dates={span.dates} board={board} go={go}
        open={v=>show(v)} move={(v,drop)=>show({...v,action:"move",drop})}/>
    </div>
    {selected&&!visit&&<p role="alert">The visit changed. Select it again to see the latest details.</p>}
    {visit&&!selected.action&&<VisitPanel v={visit} board={board} close={()=>show(null)} refresh={range.refetch}
      extra={busy=><Patient visit={visit} board={board} busy={busy} change={action=>show({...visit,action})}/>}/>}
    {visit&&selected.action&&<ChangeDialog visit={visit} board={board} action={selected.action} drop={selected.drop}
      close={()=>show(visit)} done={(text,date)=>{go(date||day);say(text)}}/>}
  </div>
}
