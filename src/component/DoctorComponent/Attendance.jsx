import Shimmer from "../Shimmer/Shimmer";
import {useState} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {CalendarClock, UserRoundX, History, RefreshCw} from "lucide-react";
import {useApiService} from "../../hooks/useAuthWithAxios";
import {invalidateVisits} from "../../query/client";
import {dateLabel, time, Initials, Modal} from "./DoctorUI";
import "./attendance.css";

const path="/appointment/doctor/attendance";
const tabs=[
  ["REVIEW","Needs review","review",CalendarClock],
  ["MISSED","No-shows","missed",UserRoundX],
  ["CORRECTED","Corrected","corrected",History],
];
const reasons={DID_NOT_ARRIVE:"Did not arrive",LEFT_BEFORE_VISIT:"Left before consultation",CORRECTED:"Attendance corrected"};

export default function Attendance(){
  const api=useApiService(), client=useQueryClient();
  const [range,setRange]=useState({});
  const [filter,setFilter]=useState("REVIEW");
  const [page,setPage]=useState(0);
  const [selected,select]=useState(null);
  const [busy,setBusy]=useState(false);
  const [message,show]=useState("");
  const [rangeError,invalid]=useState("");
  const report=useQuery({
    queryKey:["doctorSchedule","attendance",range,filter,page],
    queryFn:async({signal})=>(await api.get(path,{...range,filter,page},{signal})).data,
    gcTime:0,staleTime:0,refetchInterval:selected?false:60000,
  });
  const data=report.data;
  function apply(e){
    e.preventDefault();
    const {from,to}=Object.fromEntries(new FormData(e.currentTarget));
    const days=(Date.parse(to)-Date.parse(from))/86400000;
    if(days<0||days>30){invalid("Choose 1 to 31 days in chronological order.");return;}
    invalid(""); setRange({from,to});setPage(0);show("");
  }
  const correcting=selected?.phase==="NO_SHOW";
  async function submit(){
    if(busy)return;
    setBusy(true);
    const {id,phase,revision,slotId}=selected;
    try{
      await api.post(path+"/"+id+(correcting?"/correct":"/mark"),{slotId,phase,revision});
      show(correcting?"No-show removed. The correction is recorded.":"Missed visit recorded.");
    }catch(error){
      show(error.status===409?"Attendance changed or the grace period has not ended. Check the refreshed list.":
        "Could not confirm the update. Check the list before trying again.");
    }finally{
      select(null);
      await Promise.all([invalidateVisits(client),client.invalidateQueries({queryKey:["frontDesk"]})]);
      setBusy(false);
    }
  }
  return <div className="attend">
    <header><div><h1>Visit attendance</h1><p>Review missed visits and correct attendance records.</p></div>
      <button onClick={()=>report.refetch()} disabled={report.isFetching}><RefreshCw size={16}/> Refresh</button>
    </header>
    {report.isError && <p role="alert">Attendance unavailable. Check your access or try again.</p>}
    {report.isPending && <Shimmer variant="table" label="Loading attendance…"/>}
    {data && !report.isError && <>
      <form key={data.from+data.to} onSubmit={apply}>
        <label>From<input required name="from" type="date" defaultValue={data.from} max={data.today}/></label>
        <label>Through<input required name="to" type="date" defaultValue={data.to} max={data.today}/></label>
        <button>Apply dates</button>
        {rangeError && <span role="alert">{rangeError}</span>}
      </form>
      <div className="att-tabs">
        {tabs.map(([key,label,field,Icon])=><button key={key} aria-pressed={key===filter}
          onClick={()=>{setFilter(key);setPage(0);show("");invalid("");}}>
          <Icon size={20}/><span>{label}</span><strong>{data[field]}</strong>
        </button>)}
      </div>
      <section>
        <p>Grace period · {data.graceMinutes} minutes. Confirm attendance with the clinic before marking a visit.</p>
        {message && <p role="status">{message}</p>}
        {!data.rows.length && <p>No matching appointments in this period.</p>}
        {data.rows.map(row=><article key={row.id}>
          <Initials name={row.patient}/>
          <div><strong>{row.patient}</strong><small>{dateLabel(row.date)} · {time(row.time)}</small></div>
          <div>{reasons[row.outcome] || (row.phase==="NO_SHOW"?"Previously marked":row.phase.replaceAll("_"," ").toLowerCase())}
            {row.actor && <small>{row.actor} · {new Date(row.recordedAt).toLocaleString()}</small>}
          </div>
          {["NO_SHOW","SCHEDULED","SKIPPED","CALLED"].includes(row.phase) &&
            <button disabled={busy} onClick={()=>select(row)}>{row.phase==="NO_SHOW"?"Correct record":"Mark no-show"}</button>}
        </article>)}
        {(page>0||data.more)&&<footer><button disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>
          Page {page+1}<button disabled={!data.more} onClick={()=>setPage(page+1)}>Next</button></footer>}
      </section>
    </>}
    {selected && <Modal name="Confirm attendance" busy={busy} close={()=>select(null)}>
      <h2>{correcting?"Remove no-show?":"Mark this visit as missed?"}</h2>
      <p>{selected.patient} · {dateLabel(selected.date)} · {time(selected.time)}</p>
      <p>{correcting?"This removes the missed flag and preserves the audit history.":
        selected.phase==="SCHEDULED"?"Confirm that the patient did not arrive.":"This patient checked in. Confirm they left before consultation."}</p>
      <p>Linked patients receive a notification. Payments and refunds stay unchanged.</p>
      <button disabled={busy} onClick={submit}>{correcting?"Confirm correction":"Confirm no-show"}</button>
      <button disabled={busy} onClick={()=>select(null)}>Cancel</button>
    </Modal>}
  </div>;
}
