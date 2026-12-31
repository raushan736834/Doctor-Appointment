import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowUp, CalendarDays, Clock3, Mic, Sparkles, Square, Users, Wallet, X } from "lucide-react";
import { useAuth } from "../GlobalComponent/AuthProvider";
import { doctorTurn } from "./doctorAgent";
import "./doctorAssistant.css";

const shortcuts = [
  [CalendarDays,"Tomorrow’s visits","How many appointments do I have tomorrow?"],
  [Clock3,"Open slots","Show my available slots this Friday"],
  [Users,"Check-ins","Which patients haven’t checked in yet?"],
  [Wallet,"Weekly earnings","Summarize my weekly earnings"],
  [CalendarDays,"Cancellations","Show my cancellations this month"],
  [Clock3,"Follow-ups","Show overdue follow-ups"],
];
const errors = {
  400:"Check the date and time. Blocks must start in the future.",
  401:"Session expired. Sign in again.",403:"An approved doctor account is required.",
  404:"This record is unavailable.",409:"The confirmation expired or source material is unavailable.",
  413:"Use a text PDF with at most 12 pages and 12,000 characters.",
  415:"This report needs a readable text PDF. Scanned images are not supported.",
  422:"Try one of the examples. For blocks, specify the day and both times with AM or PM.",
  503:"The local clinical model is unavailable. Continue with manual notes.",
};

function useTurn(){
  const {accessToken}=useAuth();
  const client=useQueryClient();
  const [busy,setBusy]=useState(false), [answer,setAnswer]=useState(null), [error,setError]=useState("");
  const request=useRef(null);
  function reset(){
    request.current?.abort();
    request.current=null;
    setBusy(false);setAnswer(null);setError("");
  }
  useEffect(()=>()=>{request.current?.abort();request.current=null},[]);
  async function send(body){
    if(request.current)return;
    const controller=new AbortController();
    request.current=controller;
    const timer=setTimeout(()=>controller.abort(),60000);
    setBusy(true);setAnswer(null);setError("");
    try{
      const result=await doctorTurn(body,accessToken,controller.signal);
      if(request.current!==controller)return;
      setAnswer(result);
      if(body.confirmation) client.invalidateQueries({queryKey:["doctorSchedule"]});
    }catch(e){
      if(request.current===controller) setError(errors[e.status] ||
        (body.confirmation?"Check Availability before trying again. The update may have succeeded.":"Assistant unavailable. Please try again."));
    }finally{
      clearTimeout(timer);
      if(request.current===controller){request.current=null;setBusy(false)}
    }
  }
  return {send,busy,answer,error,reset};
}

export default function DoctorAssistant(){
  const {user}=useAuth();
  return <Workspace key={user?.email}/>;
}

function Workspace(){
  const {send,busy,answer,error,reset}=useTurn();
  const [text,change]=useState(""), [question,ask]=useState("");
  function submit(message){
    if(!message.trim()||busy)return;
    ask(message);change("");send({message});
  }
  return <section className="da-page">
    <div className="da-intro">
      <span><Sparkles size={18}/> Practice assistant</span>
      <h1>What’s on your schedule?</h1>
      <p>Ask about your clinic, check collections or plan time away.</p>
    </div>
    <form className="da-compose" onSubmit={e=>{e.preventDefault();submit(text)}}>
      <input aria-label="Ask your assistant" value={text} maxLength={500} onChange={e=>change(e.target.value)}
        placeholder="Ask about your clinic…" autoComplete="off"/>
      <button aria-label="Send question" disabled={busy||!text.trim()}><ArrowUp/></button>
    </form>
    {(question||error)&&<section className="da-result" aria-live="polite">
      <div className="da-row"><strong>{question}</strong>
        {!busy&&<button aria-label="Clear answer" onClick={()=>{reset();ask("")}}><X size={18}/></button>}</div>
      {busy&&<p role="status">Checking your clinic…</p>}
      {error&&<p role="alert">{error}</p>}
      {answer&&<>
        <p>{answer.response}</p>
        {answer.rows?.length>0&&<ul>{answer.rows.map((row,i)=><li key={i}>{row}</li>)}</ul>}
        {answer.confirmation&&<div className="da-actions">
          <button className="da-primary" onClick={()=>send({confirmation:answer.confirmation})}>Confirm block</button>
          <button onClick={()=>{reset();ask("")}}>Discard</button>
        </div>}
      </>}
    </section>}
    <h2>Quick questions</h2>
    <div className="da-grid">{shortcuts.map(([Icon,title,message])=>
      <button key={title} disabled={busy} onClick={()=>submit(message)}>
        <Icon size={19}/><b>{title}</b><span>{message}</span>
      </button>)}</div>
    <div className="da-links">
      <button disabled={busy} onClick={()=>submit("Block my availability tomorrow between 2 PM and 4 PM")}>Preview a 2–4 PM block tomorrow</button>
      <Link to="/doctor/availability">Availability →</Link>
    </div>
    <p>For clinical drafts, open a visit in <Link to="/doctor/queue">Live queue</Link>. Keep patient details out of schedule questions.</p>
  </section>;
}

function Dictation({value,change,busy}){
  const Speech=window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognizer=useRef(null);
  const [active,setActive]=useState(false), [warning,warn]=useState("");
  useEffect(()=>()=>{recognizer.current?.abort();recognizer.current=null},[]);
  function toggle(){
    if(active){recognizer.current?.stop();return}
    try{
      if(!Speech || !("processLocally" in Speech.prototype))throw Error();
      const mic=new Speech();
      mic.processLocally=true;
      if(!mic.processLocally)throw Error();
      mic.lang="en-US";
      mic.onresult=e=>{if(recognizer.current===mic)change((value+" "+e.results[0][0].transcript).trim().slice(0,4000))};
      mic.onerror=()=>warn("Local dictation unavailable. Type your observations instead.");
      mic.onend=()=>{recognizer.current=null;setActive(false)};
      recognizer.current=mic;
      mic.start();setActive(true);warn("");
    }catch{warn("On-device speech recognition requires a supported browser and local English language pack. You can type instead.")}
  }
  return <>
    <textarea value={value} maxLength={4000} disabled={active||busy} aria-label="Observations" placeholder="Type or dictate observations. Review the transcript before drafting." onChange={e=>change(e.target.value)}/>
    <button type="button" disabled={busy} onClick={toggle}>{active?<Square size={15}/>:<Mic size={15}/>} {active?"Stop":"Dictate locally"}</button>
    {warning&&<p role="status">{warning}</p>}
  </>;
}

export function ClinicalDraft({visit,report}){
  const {send,busy,answer,error,reset}=useTurn();
  const [notes,change]=useState("");
  return <section className="da-clinical">
    {!report&&<><strong>Clinical assistant</strong>
      <p>Uses saved visit data and your reviewed text with local Ollama. Verify every draft. Nothing is added to the chart.</p>
      <Dictation value={notes} change={change} busy={busy}/>
    </>}
    <div className="da-actions">
      {(report?[["REPORT","Summarize PDF"]]:[["HISTORY","Visit history"],["NOTES","Structure notes"],["INSTRUCTIONS","Patient instructions"],["FOLLOWUP","Follow-up checklist"]]).map(([draft,title])=>
        <button type="button" disabled={busy} key={draft} onClick={()=>send({visit,report,draft,...(draft==="NOTES"?{dictation:notes}:{})})}>{title}</button>)}
      {(error||answer)&&<button type="button" onClick={()=>{change("");reset()}}>Clear draft</button>}
    </div>
    {busy&&<p role="status">Preparing a draft…</p>}
    {error&&<p role="alert">{error}</p>}
    {answer&&<div className="da-result"><strong>Unsigned draft · Review against the source</strong><p>{answer.response}</p></div>}
  </section>;
}
