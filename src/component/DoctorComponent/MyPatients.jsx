import Shimmer from "../Shimmer/Shimmer";
import {useState} from "react";
import {Link,useLocation,useOutletContext} from "react-router-dom";
import {useQuery} from "@tanstack/react-query";
import {ArrowLeft,ArrowRight,Download,Plus,Search,ShieldCheck} from "lucide-react";
import {useApiService} from "../../hooks/useAuthWithAxios";
import {dateLabel,time,Initials,Modal} from "./DoctorUI";
import "./patients.css";

const base="/appointment/doctor/patients";
const labels={CONSULTATION:"Consultations",ALLERGY:"Allergies",PRESCRIPTION:"Prescriptions",REPORT:"Reports",FOLLOW_UP:"Follow-ups",NOTE:"Notes"};
const actions={CONSULTATION:"Consultation summary",ALLERGY:"Allergy record",PRESCRIPTION:"Prescription history",REPORT:"Medical report",FOLLOW_UP:"Follow-up",NOTE:"Doctor note"};
const chartOptions={gcTime:0,staleTime:0,retry:false,refetchOnWindowFocus:"always"};
const readable=v=>dateLabel(v.day)+" · "+time(v.time);
const date=d=>d?dateLabel(d):"—";
const eligible=v=>v.status==="COMPLETED"||(["BOOKED","RESCHEDULED"].includes(v.status)&&v.phase==="IN_CONSULTATION");

function Editor({patient,visits,initial,close,saved}){
  const api=useApiService();
  const [kind,setKind]=useState(actions[initial]?initial:"NOTE");
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    const form=new FormData(e.currentTarget);
    const visit=form.get("visit"),content=form.get("content").trim();
    if(!content)return setError("Enter a description.");
    const file=form.get("file");
    if(file&&(!file.size||file.size>5242880))return setError("Choose a file up to 5 MB.");
    setBusy(true);
    try{
      let result;
      if(kind==="REPORT"){
        const upload=new FormData();
        upload.append("visit",visit);upload.append("title",content);upload.append("file",file);
        result=await api.post(base+"/"+patient+"/reports",upload);
      }else{
        result=await api.post(base+"/"+patient+"/entries",{visit,kind,content,followUp:form.get("followUp")});
      }
      if(!result?.success)throw Error();
      saved(kind);
    }catch{
      setError("Save could not be confirmed. Refresh the profile before submitting again.");
      setBusy(false);
    }
  }
  return <Modal name="Add clinical record" close={close} busy={busy}>
    <form className="mp-editor" onSubmit={submit}>
      <h2>Add record</h2>
      <label>Consultation<select required name="visit">{visits.map(v=><option key={v.id} value={v.id}>{readable(v)}</option>)}</select></label>
      <label>Record type<select value={kind} onChange={e=>setKind(e.target.value)}>
        {Object.entries(actions).map(([k,title])=><option value={k} key={k}>{title}</option>)}
      </select></label>
      {kind==="REPORT"&&<label>PDF, PNG or JPEG · up to 5 MB<input name="file" type="file" required accept="application/pdf,image/jpeg,image/png"/></label>}
      {kind==="FOLLOW_UP"&&<label>Follow-up date<input required type="date" name="followUp"/></label>}
      {kind==="PRESCRIPTION"&&<p>Record an existing prescription here. This does not issue or send a prescription.</p>}
      <label>{kind==="REPORT"?"Report title":"Details"}<textarea key={kind} name="content" required rows={kind==="REPORT"?2:5} maxLength={kind==="REPORT"?150:4000}/></label>
      <p>Saved entries remain in your clinical history. Add a new entry for corrections.</p>
      {error&&<p role="alert">{error}</p>}
      <button className="mp-main" disabled={busy}>{busy?"Saving…":"Save record"}</button>
    </form>
  </Modal>
}

function Profile({id,back}){
  const api=useApiService();
  const [tab,choose]=useState("Visits"),[editor,edit]=useState(false),[error,fail]=useState("");
  const q=useQuery({...chartOptions,queryKey:["doctorSchedule","profile",id],
    queryFn:async({signal})=>(await api.get(base+"/"+id,{}, {signal})).data});
  const data=q.data;
  async function download(r){
    fail("");
    try{
      const blob=await api.get(base+"/"+id+"/reports/"+r.id,{}, {responseType:"blob"});
      if(!(blob instanceof Blob))throw Error();
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");a.href=url;a.download="medical-report."+r.fileType;
      a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
    }catch{fail("Report unavailable. Refresh the profile to check access.")}
  }
  if(q.isError||!data)return <section className="mp-card"><button onClick={back}>← My Patients</button>
    {q.isError?<p>This profile is unavailable.</p>:<Shimmer variant="profile" label="Loading profile…"/>}</section>;
  const consults=data.visits.filter(eligible);
  const entries=data.entries.filter(e=>e.kind===tab);
  const rows=tab==="Visits"?data.visits:tab==="CONSULTATION"?consults:[];
  return <>
    <div className="mp-line"><button onClick={back}><ArrowLeft size={16}/> My Patients</button>
      <button className="mp-main" disabled={!consults.length} onClick={()=>edit(true)}><Plus size={16}/> Add record</button>
    </div>
    <section className="mp-card">
      <div className="mp-person"><Initials name={data.name}/><div><h1>{data.name}</h1>
        <small>Patient · {id.slice(-8)}</small></div></div>
      <div className="mp-info">
        <div>Phone<strong>{data.phone||"Not provided"}</strong></div>
        <div>Patient email<strong>{data.email||"Not provided"}</strong></div>
        <div>Completed visits<strong>{data.visits.filter(v=>v.status==="COMPLETED").length}</strong></div>
      </div>
      <p className="mp-alert">Allergy history · {data.entries.filter(e=>e.kind==="ALLERGY").map(e=>e.content).join(" · ")||"Not recorded"}</p>
      {!consults.length&&<p>Start a consultation to add clinical records.</p>}
    </section>
    <section className="mp-card">
      <nav aria-label="Patient records">{Object.entries({Visits:"Appointments",...labels}).map(([k,title])=>
        <button key={k} aria-pressed={tab===k} onClick={()=>{choose(k);fail("")}}>{title}</button>)}</nav>
      {error&&<p role="alert">{error}</p>}
      {rows.map(v=><div className="mp-line mp-visit" key={v.id}>
        <strong>{readable(v)}</strong>{eligible(v)&&<Link className="text-teal-700 underline" to={"/doctor/consultations/"+v.id}>Consultation record</Link>}<span>{v.status.replaceAll("_"," ")} · {v.phase.replaceAll("_"," ")}</span>
      </div>)}
      {!rows.length&&!entries.length&&<p>No entries recorded for this section.</p>}
      {entries.map(e=>{
        const visit=data.visits.find(v=>v.id===e.visit);
        return <article key={e.id}>
          <small>{visit&&"Visit "+readable(visit)} · Recorded {new Date(e.recordedAt).toLocaleDateString()}</small>
          {e.followUp&&<h3>Follow-up · {date(e.followUp)}</h3>}
          <p>{e.content}</p>
          {e.fileType&&<button onClick={()=>download(e)}><Download size={16}/> Download {e.fileType.toUpperCase()}</button>}
        </article>
      })}
    </section>
    {editor&&<Editor visits={consults} initial={tab} patient={id} close={()=>edit(false)}
      saved={kind=>{edit(false);choose(kind);q.refetch()}}/>}
  </>;
}

function Directory({initial}){
  const api=useApiService();
  const [term,change]=useState(initial),[query,search]=useState(initial);
  const [page,setPage]=useState(0),[patient,open]=useState(null);
  const q=useQuery({...chartOptions,enabled:!patient,queryKey:["doctorSchedule","directory",query,page],
    queryFn:async({signal})=>(await api.post(base+"/search",{term:query,page},{signal})).data});
  if(patient)return <Profile id={patient} back={()=>open(null)}/>;
  return <>
    <div className="mp-line">
      <div><h1>My Patients</h1><p><ShieldCheck size={16}/> Only your treatment relationships</p></div>
      <form onSubmit={e=>{e.preventDefault();setPage(0);search(term.trim())}}>
        <input aria-label="Filter my patients" placeholder="Find a patient by name" maxLength={100} value={term} onChange={e=>change(e.target.value)}/>
        <button className="mp-main" aria-label="Find patient"><Search size={17}/></button>
      </form>
    </div>
    <section className="mp-card">
      <div className="mp-row mp-header"><span>Patient</span><span>Last visit</span><span>Total visits</span><span>Next appointment</span><span/></div>
      {q.isError?<button onClick={()=>q.refetch()}>Could not load patients · Retry</button>:!q.data?<Shimmer variant="profile" label="Loading patients…"/>:!q.data.rows.length?<p>No patients found.</p>:
        q.data.rows.map(r=><button className="mp-row" key={r.id} onClick={()=>open(r.id)}>
          <span className="mp-person"><Initials name={r.name}/><strong>{r.name}<small>Ref · {r.id.slice(-8)}</small></strong></span>
          <span data-label="Last visit">{date(r.lastVisit)}</span><span data-label="Total visits">{r.visits}</span>
          <span data-label="Next appointment">{date(r.nextVisit)}</span>
          <strong>View <ArrowRight size={15}/></strong>
        </button>)}
      <div className="mp-line"><button disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>
        <small>Page {page+1}</small><button disabled={!q.data?.more} onClick={()=>setPage(page+1)}>Next</button></div>
    </section>
  </>
}

export default function MyPatients(){
  const {patientSearch}=useOutletContext();
  const location=useLocation();
  return <div className="dw-home mp"><Directory key={location.key} initial={patientSearch||""}/></div>;
}
