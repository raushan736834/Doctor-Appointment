import { ClinicalDraft } from "./DoctorAssistant";
import Shimmer from "../Shimmer/Shimmer";
import FollowUp from "../FollowUp";
import Prescription from "./Prescription";
import {useEffect,useRef,useState} from "react";
import {Link,useParams} from "react-router-dom";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {Clock3,LockKeyhole,FileCheck2,Download,ArrowLeft} from "lucide-react";
import {useApiService} from "../../hooks/useAuthWithAxios";
import {invalidateVisits} from "../../query/client";
import {Modal,Initials,dateLabel,time} from "./DoctorUI";
import "./consultation.css";

const root="/appointment/doctor/consultations/";
const privateQuery={gcTime:0,retry:false,refetchOnWindowFocus:false,refetchOnReconnect:false};
const vitals=[["systolic","Systolic · mmHg",1,400,1],["diastolic","Diastolic · mmHg",1,300,1],
  ["weightKg","Weight · kg",0.001,1000,0.001],["temperatureC","Temperature · °C",10,60,0.01],["spo2","SpO₂ · %",0,100,1]];
const textFields=[["complaint","Chief complaint"],["findings","Clinical findings & observations"],["diagnosis","Diagnosis"],
  ["treatment","Treatment plan"],["privateNotes","Private clinical notes"],["instructions","Patient instructions"]];
export function elapsed(start,end){
  const seconds=Math.max(0,Math.floor((end-start)/1000));
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,"0")).join(":");
}
function Timer({info}){
  const [now,tick]=useState(Date.now());
  useEffect(()=>{
    if(info.ended)return;
    const id=setInterval(()=>tick(Date.now()),1000);
    return ()=>clearInterval(id);
  },[info.ended]);
  return <strong className="cw-time"><Clock3 size={17}/>{elapsed(info.started,info.ended||now)}</strong>;
}
function Context({patient,id}){
  const api=useApiService();
  const [tab,pick]=useState("Previous visits"),[error,fail]=useState(false);
  const path="/appointment/doctor/patients/"+patient;
  const q=useQuery({...privateQuery,queryKey:["visit-context",id],queryFn:async({signal})=>(await api.get(path,{},{signal})).data});
  if(q.isError)return <p>History unavailable.</p>;
  if(!q.data)return <Shimmer variant="text" label="Loading history…"/>;
  const entries=q.data.entries;
  const allergies=entries.filter(r=>r.kind==="ALLERGY");
  const rows=tab==="Previous visits"?q.data.visits.filter(v=>v.id!==id&&v.status==="COMPLETED"):
    entries.filter(e=>e.kind===(tab==="Reports"?"REPORT":"PRESCRIPTION"));
  async function download(r){
    try{
      const blob=await api.get(path+"/reports/"+r.id,{}, {responseType:"blob"});
      if(!(blob instanceof Blob))throw Error();
      const link=document.createElement("a");
      link.href=URL.createObjectURL(blob);link.download="report."+r.fileType;
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch{fail(true)}
  }
  return <>
    <div className="cw-alert"><b>Allergy history</b><p>{allergies.map(e=>e.content).join(" · ")||"Not recorded"}</p></div>
    <nav>{["Previous visits","Reports","Prescriptions"].map(t=>
      <button key={t} type="button" aria-pressed={tab===t} onClick={()=>{pick(t);fail(false)}}>{t}</button>)}</nav>
    {error&&<p role="alert">Report unavailable.</p>}
    {!rows.length&&<p>No records in this section.</p>}
    {rows.map(r=><article key={r.id}>{r.day?
      <Link target="_blank" rel="noopener noreferrer" to={"/doctor/consultations/"+r.id}>{dateLabel(r.day)} · {time(r.time)} ↗</Link>:
      <><small>{new Date(r.recordedAt).toLocaleDateString()}</small><p>{r.content}</p>
      {r.fileType==="pdf"&&<ClinicalDraft visit={id} report={r.id}/>}
      {r.fileType&&<button type="button" onClick={()=>download(r)}><Download size={15}/> Download {r.fileType.toUpperCase()}</button>}</>}
    </article>)}
  </>;
}
function Editor({id,info,refresh}){
  const api=useApiService(),client=useQueryClient();
  const latest=info.history.at(-1);
  const [selected,pick]=useState(latest?.number);
  const [amending,amend]=useState(false),[reason,explain]=useState("");
  const [form,setForm]=useState(info.draft||latest?.form||{});
  const [dirty,mark]=useState(false),[busy,working]=useState(false),[error,fail]=useState("");
  const [confirm,ask]=useState(false),[saved,setSaved]=useState(info.savedAt);
  const version=useRef(info.version),pending=useRef(false),generation=useRef(0);
  const readonly=!!latest&&!amending;
  const current=info.history.find(r=>r.number===selected);
  const fields=readonly?current.form:form;
  const stamp=value=>new Date(value).toLocaleString("en-IN",{timeZone:info.zone});
  function change(key,value){
    generation.current++;
    mark(true);setForm(old=>({...old,[key]:value}));
  }
  async function save(sign){
    if(pending.current||readonly)return;
    pending.current=true;working(true);fail("");
    const snapshot=generation.current;
    const payload={version:version.current,form:{...form},attest:sign,reason:amending?reason:null};
    for(const [key] of vitals){
      const raw=payload.form[key];
      payload.form[key]=raw==null||raw===""?null:Number(raw);
    }
    try{
      const response=sign?await api.post(root+id+"/sign",payload):await api.put(root+id+"/draft",payload);
      if(!response.success)throw Error();
      version.current=response.data.version;
      setSaved(response.data.savedAt);
      if(generation.current===snapshot)mark(false);
      if(sign){
        ask(false);
        invalidateVisits(client);
        await refresh();
      }
    }catch(e){
      ask(false);
      fail(e.status===409?"The record changed. Reload before continuing.":e.status===400?
        "Check the vitals and required fields. Signing requires both blood pressure values or neither.":
        "Could not confirm the save. Reload to check the latest version.");
    }finally{pending.current=false;working(false)}
  }
  useEffect(()=>{
    if(!dirty||busy||confirm||latest||error)return;
    const timeout=setTimeout(()=>save(false),1200);
    return ()=>clearTimeout(timeout);
  },[dirty,busy,confirm,form,error,latest]);
  useEffect(()=>{
    if(!dirty)return;
    const warn=e=>{e.preventDefault();e.returnValue=""};
    const leave=e=>{const link=e.target.closest?.("a");if(link&&link.target!=="_blank"&&!window.confirm("Leave without saving your edits?")){e.preventDefault();e.stopPropagation()}};
    window.addEventListener("beforeunload",warn);document.addEventListener("click",leave,true);
    return ()=>{window.removeEventListener("beforeunload",warn);document.removeEventListener("click",leave,true)};
  },[dirty]);
  function text([key,title]){
    return <label key={key} className={"cw-field "+key}>
      {key==="privateNotes"&&<LockKeyhole size={14}/>} {title}{["complaint","treatment"].includes(key)&&!readonly?" *":""}
      {key==="instructions"&&<small>Shared with the booking account, including when someone else booked this visit.</small>}
      <textarea aria-label={title} readOnly={readonly} required={["complaint","treatment"].includes(key)} rows={3}
        maxLength={6000} value={fields[key]??""} onChange={e=>change(key,e.target.value)}/>
    </label>;
  }
  return <div className="dw-home cw">
    <details><summary>AI clinical drafts</summary><ClinicalDraft key={id} visit={id}/></details>
    <Link to="/doctor/queue"><ArrowLeft size={16}/> Live queue</Link>
    <header><Initials name={info.name}/><div><small>{info.token?"Token #"+info.token:"Consultation"} · {latest?"Signed record":"In consultation"}</small>
      <h1>{info.name}</h1></div><Timer info={info}/>
      <div><small>Started · {stamp(info.started)}</small>{info.ended&&<small>Ended · {stamp(info.ended)}</small>}</div>
    </header>
    {readonly && <div className="cw-verified">
      <FileCheck2 size={17}/> Consultation complete
      <Link className="cw-primary" to="/doctor/queue">Return to live queue</Link>
    </div>}
    <div className="cw-columns">
      <form onSubmit={e=>{e.preventDefault();ask(true)}}>
        <section>
          <div className="cw-heading"><h2>{amending?"Amend consultation":readonly?"Signed consultation":"Consultation record"}</h2>
            <small role="status">{busy?"Saving…":error?"Save needs attention":dirty?"Unsaved edits":readonly?"Signature verified":saved?"Saved · "+stamp(saved):"New draft"}</small></div>
          {!info.signingReady&&<p role="alert">Signing keys are unavailable. Drafts can still be saved.</p>}
          {readonly&&<div className="cw-verified"><FileCheck2 size={19}/> Version {current.number} · {stamp(current.signedAt)} · {current.signer}
            {current.reason&&<p>Reason · {current.reason}</p>}</div>}
          {amending&&<label className="cw-field">Reason for amendment *<input required maxLength={500} value={reason} onChange={e=>{explain(e.target.value);mark(true)}}/></label>}
          {text(textFields[0])}
          <h3>Vitals</h3>
          <div className="cw-vitals">{vitals.map(([key,name,min,max,step])=><label key={key}>{name}
            <input type="number" readOnly={readonly} placeholder="—" value={fields[key]??""} min={min} max={max} step={step}
              onChange={e=>change(key,e.target.value)}/></label>)}</div>
          {textFields.slice(1).map(text)}
          {error&&<p role="alert">{error}</p>}
        </section>
        <footer>
          {readonly?<button type="button" className="cw-primary" disabled={!info.signingReady} onClick={()=>{pick(latest.number);amend(true)}}>Amend latest version</button>:<>
          {amending?<button type="button" onClick={()=>{amend(false);setForm(latest.form);explain("");mark(false);fail("")}}>Discard amendment</button>:
            <button type="button" disabled={busy} onClick={()=>save(false)}>Save draft</button>}
          <button className="cw-primary" type="submit" disabled={busy||!info.signingReady}>{amending?"Sign amendment":"Complete consultation"}</button></>}
        </footer>
      </form>
      <aside>
        {!!latest&&<section><h3>Signed history</h3>{info.history.map(r=><button type="button" key={r.number} disabled={amending}
          aria-pressed={selected===r.number} onClick={()=>pick(r.number)}>Version {r.number} · {stamp(r.signedAt)}</button>)}</section>}
        <section><h3>Patient history</h3><Context patient={info.patientId} id={id}/></section>
      </aside>
    </div>
    {readonly && <FollowUp id={id} doctor/>}
    {latest && <Prescription id={id}/>}
    {confirm&&<Modal busy={busy} close={()=>ask(false)} name="Confirm signature">
      <h2>{amending?"Sign amendment":"Sign and complete consultation"}</h2>
      <p>I confirm that I reviewed this record for {info.name}. Signed versions are retained. Changes require a signed amendment.</p>
      <p>Instructions for the booking account</p>
      <p className="cw-preview">{form.instructions||"None"}</p>
      <footer><button type="button" disabled={busy} onClick={()=>ask(false)}>Review</button>
      <button type="button" className="cw-primary" disabled={busy} onClick={()=>save(true)}>Confirm and sign</button></footer>
    </Modal>}
  </div>;
}

const visitMessages={
  VISIT_CANCELLATION_PENDING:"Cancellation is pending. Resolve it before opening the consultation.",
  VISIT_INACTIVE:"This appointment is no longer active. Check its status in Appointments.",
  VISIT_NOT_STARTED:"This visit has not started. Check in the patient and start the visit in Live Queue.",
  VISIT_NO_SIGNED_RECORD:"This completed appointment has no signed consultation available.",
  VISIT_START_TIME_MISSING:"The visit is marked in consultation but has no recorded start time. Ask an administrator to review the original visit.",
  VISIT_PHASE_CONFLICT:"The queue status conflicts with the recorded start. Review the visit and attendance before proceeding.",
  VISIT_TIMELINE_CONFLICT:"The start time, check-in or reserved slot could not be verified. Ask an administrator to review this visit.",
  VISIT_RECORD_CONFLICT:"The clinical record and appointment disagree. Ask an administrator to review the record."
};
export default function Consultation(){
  const {id}=useParams(),api=useApiService();
  const q=useQuery({...privateQuery,queryKey:["consultation",id],
    queryFn:async({signal})=>{
      let response;
      try{
        response=await api.get(root+id,{}, {signal});
      }catch(error){
        if(signal.aborted || error.status!==409 || !["VISIT_IDENTITY_REQUIRED","VISIT_PHASE_REPAIR_REQUIRED"].includes(error.data?.code))throw error;
        response=await api.post(root+id+"/prepare",{}, {signal});
      }
      if(!response?.data || !Array.isArray(response.data.history))throw new Error("Invalid workspace response");
      return response.data;
    }});
  if(q.isError && !q.data){
    const status=q.error?.status;
    const code=q.error?.data?.code;
    const known=Object.hasOwn(visitMessages,code);
    const message=known?visitMessages[code]:{
      401:"Your session has expired. Sign in again to access this consultation.",
      403:"This account does not have permission to open the consultation.",
      404:"This visit could not be found for your doctor account.",
      409:"The visit status or patient record needs review. If the visit is already in progress, contact support before making changes.",
      503:"The consultation service or clinical signature verification is currently unavailable."
    }[status] || (status?"The server could not load this consultation. Try again or contact support.":"Could not load the record. Check your connection and retry.");
    return <div className="dw-home cw"><section className="cw-load" role="alert">
      <h2>Could not open consultation</h2><p>{message}</p>
      <small>{status?"HTTP "+status+" · ":""}{known&&code+" · "}Booking ID {id}</small>
      <footer><button className="cw-primary" disabled={q.isFetching} onClick={()=>q.refetch()}>Retry</button>
        <Link to="/doctor/queue">Open live queue</Link></footer>
    </section></div>;
  }
  if(!q.data)return <Shimmer variant="details" label="Loading consultation…"/>;
  return <Editor key={id+"-"+q.data.version} id={id} info={q.data} refresh={q.refetch}/>;
}
