import Shimmer from "../Shimmer/Shimmer";
import {useRef,useState} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {Link} from "react-router-dom";
import {CalendarPlus,Search,CheckCircle2} from "lucide-react";
import {useApiService} from "../../hooks/useAuthWithAxios";
import "./admin-slots.css";
import "./admin-booking.css";

const base="/admin/bookings";
const title=d=>d.name?"Dr. "+d.name:d.id;
export default function AdminBooking(){
  const api=useApiService(),client=useQueryClient();
  const [search,find]=useState({q:"",page:0}),[doctor,select]=useState(null);
  const [date,move]=useState(""),[slot,choose]=useState("");
  const [patient,setPatient]=useState({name:"",email:"",phone:""});
  const [review,setReview]=useState(null),[code,setCode]=useState("");
  const [busy,setBusy]=useState(false),[error,show]=useState(""),[receipt,done]=useState(null);
  const sending=useRef(false);
  const directory=useQuery({
    queryKey:["admin","booking-doctors",search],
    queryFn:async({signal})=>(await api.get(base+"/doctors",search,{signal})).data
  });
  const path=base+"/"+encodeURIComponent(doctor?.id||"");
  const day=useQuery({
    queryKey:["admin","booking-times",doctor?.id,date],
    enabled:!!doctor&&!!date&&!review&&!receipt,staleTime:0,
    queryFn:async({signal})=>(await api.get(path+"/openings",{date},{signal})).data
  });
  const times=day.data?.openings||[];
  const selected=times.find(t=>t.id===slot);
  function reset(){
    setCode("");setReview(null);show("");choose("");
  }
  async function submit(e){
    e.preventDefault();
    if(sending.current||(!review&&(!selected||day.isError||day.isFetching)))return;
    const form=review?.form||{name:patient.name.trim(),email:patient.email.trim(),phone:patient.phone,slot,walkIn:false};
    if(!form.name)return show("Enter the patient’s name.");
    sending.current=true;setBusy(true);show("");
    try{
      const response=await api.post(path+(review?"/book":"/code"),review?{...form,code}:form);
      if(!response?.success || (review&&!response.data))throw Error();
      if(!review){
        setReview({form,time:selected.time,fee:day.data.fee});
      }else{
        done({id:response.data,time:review.time,fee:review.fee});
        setPatient({name:"",email:"",phone:""});reset();
        for(const key of ["admin","slots","doctorSchedule","frontDesk"])client.invalidateQueries({queryKey:[key]});
      }
    }catch(err){
      const status=err.status;
      if(review)reset();
      show(status===409?"The slot or patient is no longer eligible. Refresh and check the details.":
        status===429?"Wait one minute before requesting another code.":
        status===400?"Check the details and request a fresh booking code.":
        review?"Booking could not be confirmed. Check Appointments before retrying.":"Could not send the code. Check the email and try again.");
      day.refetch();
    }finally{sending.current=false;setBusy(false)}
  }
  if(receipt)return <section className="as-page ab-page as-panel" role="status">
    <h2><CheckCircle2/> Appointment booked</h2>
    <p>{title(doctor)} · {doctor.clinic} · {date} at {receipt.time.slice(0,5)}</p>
    <p>₹{receipt.fee} due at clinic · Reference {receipt.id}</p>
    <div className="as-row"><Link to="/admin/appointments">View appointments</Link>
      <button className="as-primary" onClick={()=>done(null)}>Book another appointment</button></div>
  </section>;
  return <div className="as-page ab-page">
    <h1>Book appointment</h1>
    <p>Schedule a clinic visit on a patient’s behalf. Payment is due at the clinic.</p>
    <div className="as-columns">
      <fieldset disabled={busy||!!review} className="as-panel">
        <h2>1 · Choose a doctor</h2>
        <form onSubmit={e=>{e.preventDefault();find({q:e.currentTarget.elements.term.value.trim(),page:0})}}>
          <label className="as-search"><Search/><input name="term" maxLength={100} aria-label="Search doctors" placeholder="Doctor, clinic or city"/></label>
          <button>Search</button>
        </form>
        {directory.isError?<button onClick={()=>directory.refetch()}>Retry search</button>:!directory.data?<Shimmer variant="list" label="Loading doctors…"/>:
        !directory.data.rows.length?<p>No matching doctors.</p>:directory.data.rows.map(d=>
          <button className="as-doctor" key={d.id} aria-pressed={doctor?.id===d.id}
            onClick={()=>{reset();select(d);move(directory.data.today)}}>
            {title(d)}<small>{[d.clinic,d.city,d.id].filter(Boolean).join(" · ")}</small>
          </button>)}
        <div className="as-row">
          <button disabled={!search.page} onClick={()=>find({...search,page:search.page-1})}>Previous</button>
          <span>{search.page+1}</span>
          <button disabled={!directory.data?.more} onClick={()=>find({...search,page:search.page+1})}>Next</button>
        </div>
      </fieldset>
      {!doctor?<section className="as-panel as-empty"><CalendarPlus/><h2>Select a doctor to see available times</h2></section>:
      <form className="as-panel" onSubmit={submit}>
        <h2>{title(doctor)} · {doctor.clinic}</h2>
        {review?<>
          <p>{date} at {review.time.slice(0,5)} · {directory.data?.zone} · ₹{review.fee} due at clinic</p>
          <h3>Confirm with {review.form.name}</h3>
          <p>We requested a booking code for {review.form.email}. It expires in five minutes. The time is not reserved until confirmation.</p>
          <label>Patient booking code<input autoComplete="off" required inputMode="numeric" pattern="[0-9]{8}" maxLength={8} value={code} onChange={e=>setCode(e.target.value)}/></label>
          <div className="as-row"><button type="button" disabled={busy} onClick={reset}>Edit details</button>
            <button className="as-primary" disabled={busy}>{busy?"Booking…":"Confirm appointment"}</button></div>
        </>:<>
          <fieldset disabled={busy}>
            <h3>2 · Visit time</h3>
            <label>Date · {directory.data?.zone}<input type="date" required min={directory.data?.today} value={date} onChange={e=>{move(e.target.value);reset()}}/></label>
            {day.isError?<p>Cannot load times.</p>:!date?<p>Select a date.</p>:!day.data?<Shimmer variant="line" label="Loading…"/>:<>
              <p>Consultation fee ₹{day.data.fee}</p>
              <div className="ab-times">{times.length?times.map(t=>
                <button type="button" key={t.id} aria-pressed={slot===t.id} onClick={()=>choose(t.id)}>{t.time.slice(0,5)}</button>):<p>No available times. Choose another date.</p>}</div>
            </>}
            <button type="button" disabled={!date||day.isFetching} onClick={()=>day.refetch()}>Refresh times</button>
            <h3>3 · Patient details</h3>
            {Object.entries({name:"Patient name",email:"Patient email",phone:"Phone number"}).map(([k,label])=>
              <label key={k}>{label}<input required autoComplete="off" type={k==="email"?"email":k==="phone"?"tel":"text"}
                pattern={k==="phone"?"[0-9]{7,15}":undefined} maxLength={k==="name"?100:k==="phone"?15:254}
                value={patient[k]} onChange={e=>setPatient({...patient,[k]:e.target.value})}/></label>)}
            <p>New patients receive a HeyDoctor account after confirmation. Only request a code with their permission.</p>
            <button className="as-primary" disabled={!selected||day.isFetching||day.isError||busy}>{busy?"Sending…":"Send booking code"}</button>
          </fieldset>
        </>}
        {error&&<p role="alert">{error}</p>}
      </form>}
    </div>
  </div>
}
