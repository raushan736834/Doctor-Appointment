import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useApiService } from "../../hooks/useAuthWithAxios";
import { Badge, time, active } from "./DoctorUI";
import { root } from "./VisitPanel";
import { Bell, Pause, Play, PhoneCall, RefreshCw, ArrowRight } from "lucide-react";
import "./visit-list.css";

function priority(v) {
  if (v.status === "COMPLETED") return 5;
  if (v.started || v.phase === "IN_CONSULTATION") return 0;
  if (v.phase === "CALLED") return 1;
  if (v.phase === "SKIPPED") return 4;
  return v.arrival ? 2 : 3;
}

export default function LiveQueue({board,open,refresh}) {
  const api=useApiService(), client=useQueryClient();
  const sending=useRef(false);
  const [minutes,setMinutes]=useState(15), [busy,setBusy]=useState(false), [message,setMessage]=useState("");
  const {paused,visits,today,date,zone}=board;
  const [walkInsOnly,setWalkInsOnly]=useState(false);
  const rows=visits.filter(v=>active(v)||v.status==="COMPLETED")
    .sort((a,b)=>priority(a)-priority(b) || (a.arrival||0)-(b.arrival||0) || a.time.localeCompare(b.time));
  const visible=walkInsOnly ? rows.filter(v=>v.inPersonWalkIn) : rows;
  const waiting=rows.filter(v=>active(v)&&!v.started&&!v.pending&&["WAITING","CHECKED_IN"].includes(v.phase));
  const ready=waiting.some(v=>v.time<=board.now);
  const running=rows.find(v=>!v.pending&&priority(v)===0);
  const called=rows.find(v=>priority(v)===1);
  const current=running || called;
  const occupied=board.activeDay || current;
  const hint=running ? "Sign the current consultation before calling another patient." :
    board.activeDay ? "Finish the open consultation before calling another patient." :
    paused ? "Resume the queue to call a patient." :
    called ? "Start the visit when the patient arrives, or skip temporarily." :
    !waiting.length ? "Check in a patient to add them to the queue." :
    !ready ? "Call next becomes available at the scheduled time." : "The next eligible patient is ready to be called.";

  async function run(control){
    if(sending.current)return;
    if(control==="DELAY"&&!window.confirm("Notify all currently waiting patients of a "+minutes+" minute delay?"))return;
    sending.current=true;
    setBusy(true);
    setMessage("");
    let result;
    try {
      result=await api.post(root+"/queue/control/"+control,{day:date,minutes});
      if(!result?.success)throw Error();
      if(control==="DELAY")setMessage("Delay notification sent.");
    }catch(e){
      setMessage(e.status===409?"The queue changed. Check the current patient and time.":
        "Could not confirm this change. Refresh the queue before trying again.");
    }
    try {
      // Use the committed selection, never guess from the order of the displayed rows.
      await client.invalidateQueries({queryKey:["doctorSchedule"],refetchType:"none"});
      const latest=await refresh();
      if(latest?.isError)throw Error();
      if(result?.success && control==="CALL_NEXT"){
        const next=latest?.data?.visits?.find(v=>v.id===result.data?.appointmentId && v.phase==="CALLED" && active(v) && !v.pending);
        if(next) open(next);
        else setMessage("Call accepted. Check the current queue before continuing.");
      }
    }catch{
      setMessage("Unable to refresh. Check the queue before repeating this action.");
    }finally{
      sending.current=false;
      setBusy(false);
    }
  }

  return <section className="clinic-line dq-board">
    <div className="line-tools">
      <div><small>{today===date?(paused?"PAUSED":"LIVE"):"SCHEDULE"}</small><h2>{waiting.length} waiting</h2></div>
      <button type="button" disabled={busy} onClick={()=>{setMessage("");refresh()}}><RefreshCw size={16}/>Refresh queue</button>
      {today===date&&<>
        <button className="dq-call" disabled={busy||paused||!!occupied||!ready} onClick={()=>run("CALL_NEXT")}><PhoneCall size={16}/>Call next</button>
        <button disabled={busy} onClick={()=>run(paused?"RESUME":"PAUSE")}>{paused?<Play size={16}/>:<Pause size={16}/>}{paused?"Resume":"Pause"}</button>
        <select aria-label="Estimated delay" value={minutes} onChange={e=>setMinutes(Number(e.target.value))}>
          {[5,10,15,20,30,45,60,90,120].map(n=><option key={n} value={n}>{n} min</option>)}
        </select>
        <button disabled={busy||!waiting.length} onClick={()=>run("DELAY")}><Bell size={16}/>Notify delay</button>
      </>}
    </div>
    {current && <div className="dq-focus">
      <div><small>{running?"IN CONSULTATION":"NOW CALLING"}{current.token?" · #"+current.token:""}</small>
        <h2>{current.name} · {time(current.time)}</h2></div>
      {running ? <Link to={"/doctor/consultations/"+running.id}>Resume consultation <ArrowRight size={16}/></Link> :
        <button disabled={busy} onClick={()=>open(called)}>{paused?"View called patient":"Start or skip"}<ArrowRight size={16}/></button>}
    </div>}
    <p role="status">{busy?"Updating queue…":message || (today===date || running ? hint : "")}</p>
    <label className="dq-filter">
      <input type="checkbox" checked={walkInsOnly} onChange={e=>setWalkInsOnly(e.target.checked)}/>
      In-person walk-ins only
    </label>
    {walkInsOnly && <p>Queue controls still apply to all patients.</p>}
    <div className="line-labels"><span>Token</span><span>Patient</span><span>Visit</span><span>Arrival</span><span>Status</span></div>
    {!visible.length&&<p>{walkInsOnly?"No in-person walk-ins for this day.":"No visits scheduled."}</p>}
    {visible.map(v=><button className="line-row" key={v.id} disabled={busy} onClick={()=>open(v)}>
      <b>{v.token?String(v.token).padStart(2,"0"):"—"}</b>
      <strong>{v.name||"Patient"}{v.inPersonWalkIn && <small className="block text-teal-700">In-person walk-in</small>}</strong>
      <span>Visit · {time(v.time)}</span>
      <span>Arrival · {v.arrival?new Date(v.arrival).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit",timeZone:zone}):"—"}</span>
      <Badge v={v}/>
    </button>)}
  </section>
}
