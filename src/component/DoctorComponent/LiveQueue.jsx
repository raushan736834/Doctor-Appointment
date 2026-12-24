import {useState} from "react";
import {useQueryClient} from "@tanstack/react-query";
import {useApiService} from "../../hooks/useAuthWithAxios";
import {invalidateVisits} from "../../query/client";
import {Badge,time,active} from "./DoctorUI";
import {root} from "./VisitPanel";
import {Bell,Pause,Play,PhoneCall} from "lucide-react";

export default function LiveQueue({board,open,refresh}) {
  const api=useApiService(), client=useQueryClient();
  const [minutes,setMinutes]=useState(15), [busy,setBusy]=useState(false), [message,setMessage]=useState("");
  const {paused,visits,today,date,zone}=board;
  const rows=visits.filter(v=>active(v)||v.status==="COMPLETED");
  const waiting=rows.filter(v=>active(v)&&!v.pending&&["WAITING","CHECKED_IN"].includes(v.phase));
  const ready=waiting.some(v=>v.time<=board.now);
  const occupied=board.activeDay||rows.some(v=>v.phase==="CALLED"&&active(v)&&!v.pending);
  async function run(control){
    if(busy)return;
    if(control==="DELAY"&&!window.confirm("Notify all currently waiting patients of a "+minutes+" minute delay?"))return;
    setBusy(true);
    setMessage("");
    try {
      const result=await api.post(root+"/queue/control/"+control,{day:date,minutes});
      if(!result?.success)throw Error();
      setMessage(control==="DELAY"?"Delay notification sent.":"Queue updated.");
    }catch{
      setMessage("Could not confirm the change. Check the latest queue before retrying.");
    }finally{
      invalidateVisits(client);
      await refresh();
      setBusy(false);
    }
  }
  return <section className="clinic-line">
    <div className="line-tools">
      <div><small>{today===date?(paused?"PAUSED":"LIVE"):"SCHEDULE"}</small><h2>{waiting.length} waiting</h2></div>
      {today===date&&<>
        <button disabled={busy||paused||!!occupied||!ready} onClick={()=>run("CALL_NEXT")}><PhoneCall size={16}/>Call next</button>
        <button disabled={busy} onClick={()=>run(paused?"RESUME":"PAUSE")}>{paused?<Play size={16}/>:<Pause size={16}/>}{paused?"Resume":"Pause"}</button>
        <select aria-label="Estimated delay" value={minutes} onChange={e=>setMinutes(Number(e.target.value))}>
          {[5,10,15,20,30,45,60,90,120].map(n=><option key={n} value={n}>{n} min</option>)}
        </select>
        <button disabled={busy||!waiting.length} onClick={()=>run("DELAY")}><Bell size={16}/>Notify delay</button>
      </>}
    </div>
    <p role="status">{message||(!ready&&waiting.length>0?"Call next becomes available at the scheduled time.":"")}</p>
    <div className="line-labels"><span>Token</span><span>Patient</span><span>Visit</span><span>Arrival</span><span>Status</span></div>
    {!rows.length&&<p>No visits scheduled.</p>}
    {rows.map(v=><button className="line-row" key={v.id} onClick={()=>open(v)}>
      <b>{v.token?String(v.token).padStart(2,"0"):"—"}</b>
      <strong>{v.name||"Patient"}</strong>
      <span>Visit · {time(v.time)}</span>
      <span>Arrival · {v.arrival?new Date(v.arrival).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit",timeZone:zone}):"—"}</span>
      <Badge v={v}/>
    </button>)}
  </section>
}
