import SlotRetention from "./SlotRetention";
import Shimmer from "../Shimmer/Shimmer";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, ChevronLeft, ChevronRight, RefreshCw, Search, Check, LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useApiService } from "../../hooks/useAuthWithAxios";
import "./admin-slots.css";

const base = "/admin/slots";
const labels = {AVAILABLE:"Available",BOOKED:"Booked",HELD:"Reserved",BLOCKED:"Admin block",CLOSED:"Closed",LIMIT:"Daily limit",PAST:"Past"};
function shift(date,n){
  const day=new Date(date+"T00:00:00Z");
  day.setUTCDate(day.getUTCDate()+n);
  return day.toISOString().slice(0,10);
}
function name(d){return d.name ? "Dr. "+d.name : d.id}

function Confirm({request,busy,close,submit}){
  const ref=useRef(null);
  useEffect(()=>{
    const modal=ref.current;
    modal.showModal();
    return ()=>modal.close();
  },[]);
  const [reason,setReason]=useState("");
  return <dialog ref={ref} className="as-modal" aria-labelledby="slot-confirm"
    onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <form onSubmit={e=>{e.preventDefault();submit(reason.trim())}}>
      <h2 id="slot-confirm">{request.title}</h2>
      <p>{request.summary}</p>
      {request.items && <label>Reason for audit log
        <textarea required maxLength={300} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Leave patient details out of this note"/>
      </label>}
      <div className="as-row">
        <button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button className="as-primary" disabled={busy || (request.items && !reason.trim())}>{busy?"Saving…":"Confirm"}</button>
      </div>
    </form>
  </dialog>;
}

function DayBoard({doctor,date,move,ask,busy,today}){
  const api=useApiService();
  const [picked,setPicked]=useState([]);
  const [filter,setFilter]=useState("");
  const board=useQuery({
    queryKey:["admin","slots",doctor.id,date],
    queryFn:async({signal})=>(await api.get(base+"/day",{doctorId:doctor.id,date},{signal})).data,
    refetchInterval:busy?false:20000,staleTime:0
  });
  const rows=board.data?.slots || [];
  const choice=rows.filter(s=>picked.some(p=>p.id===s.id && p.blockId===s.blockId && p.state===s.state));
  const stale=choice.length!==picked.length;
  const blocking=choice[0]?.state==="AVAILABLE";
  const visible=rows.filter(s=>!filter || filter===s.state);
  function select(s){
    setPicked(choice.some(x=>x.id===s.id)?choice.filter(x=>x.id!==s.id):[...choice,s]);
  }
  function review(){
    ask({title:blocking?"Block selected times?":"Remove admin blocks?",doctor, date, items:choice,
      action:blocking?"BLOCK":"UNBLOCK",
      summary:name(doctor)+" · "+date+" · "+choice.map(s=>s.time.slice(0,5)).join(", ")+". "+
        (blocking?"These times will be unavailable for new bookings.":"Doctor hours, leave and capacity limits will still apply.")});
  }
  return <section className="as-panel as-board">
    <div className="as-row">
      <div><h2>{name(doctor)}</h2><p>{doctor.clinic} · {doctor.id}</p></div>
      <div className="as-row as-nav">
        <button aria-label="Previous day" onClick={()=>move(shift(date,-1))}><ChevronLeft/></button>
        <input aria-label="Schedule date" type="date" value={date} onChange={e=>e.target.value && move(e.target.value)}/>
        <button aria-label="Next day" onClick={()=>move(shift(date,1))}><ChevronRight/></button>
        <button aria-label="Refresh slots" disabled={board.isFetching} onClick={()=>board.refetch()}><RefreshCw/></button>
      </div>
    </div>
    <SlotRetention doctorId={doctor.id} date={date}/>
    {board.isError?<p role="alert">Unable to load this day. <button onClick={()=>board.refetch()}>Retry</button></p>:
      !board.data?<Shimmer variant="slots" label="Loading slots…"/>:<>
      <div className="as-metrics">
        {[[date<today?"Retained rows":"All slots",rows.length],["Available",rows.filter(s=>s.state==="AVAILABLE").length],
          ["Booked",rows.filter(s=>s.state==="BOOKED").length],["Admin blocks",rows.filter(s=>s.state==="BLOCKED").length]]
          .map(([title,count])=><div key={title}>{title}<strong>{count}</strong></div>)}
      </div>
      <div className="as-row">
        <p>{board.data.duration || "—"} min per visit · {board.data.limit ? "Daily limit "+board.data.limit : "No daily limit"}</p>
        <select aria-label="Filter by status" value={filter} onChange={e=>{setFilter(e.target.value);setPicked([])}}>
          <option value="">All statuses</option>
          {Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="as-grid">
        {visible.map(s=>{
          const selected=choice.some(x=>x.id===s.id);
          const enabled=["AVAILABLE","BLOCKED"].includes(s.state) && (!choice.length || choice[0].state===s.state);
          return <button key={s.id} disabled={!enabled || busy || (!selected && choice.length>=48)}
            aria-pressed={selected} data-state={s.state} onClick={()=>select(s)}>
            <strong>{s.time.slice(0,5)} {selected && <Check size={15}/>}</strong>
            <span>{labels[s.state]}</span>
          </button>;
        })}
      </div>
      {!visible.length && <p className="as-empty">{rows.length?"No slots match this status.":date<today?"No slot rows remain for this date.":"No slots for this date. Check weekly hours, exceptions and the generation period."}</p>}
      <div className="as-row as-bottom">
        {stale ? <p role="alert">Availability changed. Clear and select again.</p> :
          <p>{choice.length?choice.length+" selected":"Select available times to block or admin blocks to reopen."}</p>}
        {!!picked.length && <button onClick={()=>setPicked([])}>Clear</button>}
        {!!choice.length && <button className="as-primary" disabled={stale||busy} onClick={review}>
          {blocking?<LockKeyhole/>:<LockKeyholeOpen/>}{blocking?"Block selected":"Remove blocks"}</button>}
      </div>
    </>}
  </section>;
}

export default function AdminSlots(){
  const api=useApiService(), client=useQueryClient();
  const [doctor,choose]=useState(null),[date,move]=useState("");
  const [term,setTerm]=useState(""),[search,setSearch]=useState({q:"",page:0});
  const [days,period]=useState(14),[request,ask]=useState(null);
  const [busy,setBusy]=useState(false),[message,say]=useState(""),[revision,refresh]=useState(0);
  const sending=useRef(false);
  useEffect(()=>{
    const id=setTimeout(()=>setSearch({q:term.trim(),page:0}),300);
    return ()=>clearTimeout(id);
  },[term]);
  const directory=useQuery({
    queryKey:["admin","slot-doctors",search],
    queryFn:async({signal})=>(await api.get(base+"/doctors",search,{signal})).data,
    staleTime:0
  });
  const data=directory.data;
  function generate(target){
    ask({doctor:target,days,title:target?"Generate slots?":"Generate for all approved clinics?",
      summary:(target?name(target)+" · "+target.clinic:"All approved doctors with clinics, including those outside this search")+
        " · "+data.today+" to "+shift(data.today,days-1)+". Existing bookings and closures are preserved."});
  }
  async function submit(reason){
    if(sending.current)return;
    sending.current=true;setBusy(true);say("");
    const {doctor:d,items,action,date:day,days:n}=request;
    const id=d && encodeURIComponent(d.id);
    try{
      const result=items ? await api.post(base+"/change/"+id,{action,date:day,reason,
        slots:items.map(s=>({id:s.id,blockId:s.blockId??null}))}) :
        d ? await api.post(base+"/generate/"+id+"?days="+n,{}) :
        await api.post(base+"/generate",{days:n,confirmed:true},{timeout:120000});
      if(!result?.success)throw Error();
      const r=result.data;
      say(items ? (action==="BLOCK"?"Blocked times":"Removed admin blocks")+" · "+items.length :
        d ? name(d)+" · "+r.created+" new slots through "+r.through+"." :
        r.updated+" schedules updated · "+r.created+" new slots."+(r.failed.length?" Failed doctor IDs: "+r.failed.join(", "):""));
    }catch(e){
      say(e.status===409?"A slot is reserved or has changed. Review the refreshed schedule.":
        e.status===400?"Check clinic hours, duration and selection.":"Update unconfirmed. Check the schedule and audit log before retrying.");
    }finally{
      await Promise.all([["admin"],["doctorSchedule"],["frontDesk"],["slots"]].map(queryKey=>client.invalidateQueries({queryKey})));
      refresh(v=>v+1);ask(null);setBusy(false);sending.current=false;
    }
  }
  return <div className="as-page">
    <h1>Slot management</h1>
    <p>Generate from weekly hours and manage individual clinic times{data?" · "+data.zone:""}.</p>
    <section className="as-panel as-row as-generate">
      <div><h2><CalendarPlus/> Generate slots</h2><p>{data && data.today+" – "+shift(data.today,days-1)} · Includes today</p></div>
      <select aria-label="Generation period" value={days} onChange={e=>period(+e.target.value)}>
        {[1,7,14,21,30].map(n=><option value={n} key={n}>{n===1?"Today":n+" days"}</option>)}
      </select>
      <button disabled={!data||busy} onClick={()=>generate(null)}>All doctors</button>
      <button className="as-primary" disabled={!data||!doctor||busy} onClick={()=>generate(doctor)}>Generate for selected doctor</button>
    </section>
    {message && <div role="status" className="as-result">{message}</div>}
    <div className="as-columns">
      <section className="as-panel">
        <h2>Approved doctors</h2>
        <label className="as-search"><Search/><input aria-label="Search doctors" placeholder="Name, ID, clinic or city" maxLength={100} value={term} onChange={e=>setTerm(e.target.value)}/></label>
        {directory.isError?<button onClick={()=>directory.refetch()}>Retry doctor search</button>:!data?<Shimmer variant="list" label="Loading doctors…"/>:
          !data.rows.length?<p>No matching doctors.</p>:data.rows.map(d=>
            <button className="as-doctor" key={d.id} aria-pressed={doctor?.id===d.id} onClick={()=>{choose(d);move(date||data.today);say("")}}>
              {name(d)}<small>{[d.clinic,d.city,d.id].filter(Boolean).join(" · ")}</small>
            </button>)}
        <div className="as-row">
          <button disabled={!search.page} onClick={()=>setSearch({...search,page:search.page-1})}>Previous</button>
          <span>{search.page+1}</span>
          <button disabled={!data?.more} onClick={()=>setSearch({...search,page:search.page+1})}>Next</button>
        </div>
      </section>
      {doctor?<DayBoard key={JSON.stringify([doctor.id,date,revision])} doctor={doctor} today={data?.today} date={date} move={move} ask={ask} busy={busy}/>:
        <section className="as-panel as-empty"><CalendarPlus size={36}/><h2>Choose a doctor</h2><p>Select a clinic to see its schedule and available times.</p></section>}
    </div>
    {request && <Confirm request={request} close={()=>ask(null)} submit={submit} busy={busy}/>}
  </div>;
}
