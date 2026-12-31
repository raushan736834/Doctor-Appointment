import { useState, useEffect } from "react";
import { CalendarDays, Clock3, MapPin, Star, ChevronDown, CalendarSearch, ArrowUpRight } from "lucide-react";
import CashReceipt from "../CashReceipt";
import FollowUp from "../FollowUp";
import PatientPrescription from "./PatientPrescription";
import VisitInstructions from "./VisitInstructions";
import UpcomingBookings from "./UpcomingBookings";
import { experience } from "./experience";

const labels = {
  BOOKED:"Booked", RESCHEDULED:"Rescheduled", COMPLETED:"Completed", CANCELLED:"Cancelled",
  CANCEL_PENDING:"Cancellation pending", PAYMENT_PENDING:"Payment pending", NO_SHOW:"Missed", EXPIRED:"Expired"
};
const dayFormat = new Intl.DateTimeFormat("en-IN", {weekday:"short", day:"numeric", month:"short", year:"numeric", timeZone:"UTC"});
const timeFormat = new Intl.DateTimeFormat("en-IN", {hour:"numeric",minute:"2-digit",hour12:true,timeZone:"UTC"});
const clinicDate = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Kolkata"});

export function visitTime(value) {
  const date = new Date("2000-01-01T" + value + "Z");
  return Number.isFinite(+date) ? timeFormat.format(date).toUpperCase() : "Time unavailable";
}

export function visitDate(value) {
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(+date) ? dayFormat.format(date) : "Date unavailable";
}

function VisitCard({visit:v, now, handleReview, ...actions}) {
  const [open, toggle] = useState(false);
  const status = v.noShow ? "NO_SHOW" : v.status;
  const future = Date.parse(v.appointmentDate + "T" + v.appointmentTime + "+05:30") > now;
  const upcoming = future && ["BOOKED","RESCHEDULED"].includes(status);
  const complete = status === "COMPLETED";
  const name = v.doctorName?.trim().replace(/^dr\.?\s+/i,"");
  const initials = name?.split(/\s+/).slice(0,2).map(w => w[0]).join("").toUpperCase();
  const place = [v.clinicName,v.clinicAddress].filter(Boolean).join(", ");
  const today = clinicDate.format(now);
  const relative = v.appointmentDate === today ? "Today" : v.appointmentDate === clinicDate.format(now+86400000) ? "Tomorrow" : "";
  const years = experience(v.yearOfExp);
  return <article className="bk-card">
    <div className="bk-top">
      <span aria-hidden="true" className="bk-avatar">{initials || "Dr"}</span>
      <div className="bk-person"><h2>{name ? "Dr. "+name : "Doctor"}</h2><p>{v.specialization || "Clinic visit"}</p></div>
      <span className="bk-status" data-state={status}>{labels[status] || status?.replaceAll("_"," ") || "Unknown"}</span>
    </div>
    <div className="bk-info">
      <div><CalendarDays/>{relative ? relative+", " : ""}{visitDate(v.appointmentDate)}</div>
      <div><Clock3/>{visitTime(v.appointmentTime)}</div>
      <div><MapPin/>{v.clinicName || v.clinicAddress || "Clinic location unavailable"}</div>
    </div>
    <div className="bk-actions">
      {upcoming && <UpcomingBookings visit={v} {...actions}/>}
      {complete && (v.rating ? <span className="bk-rating"><Star size={16} fill="currentColor"/> {v.rating}/5</span> :
        !actions.suspended && <button className="bk-btn bk-change" onClick={()=>handleReview(v)}><Star size={16}/>Rate &amp; Review</button>)}
      <button className="bk-details" aria-expanded={open} aria-controls={"info-"+v.appointmentId} onClick={()=>toggle(!open)}>
        {open ? "Hide details" : "View details"}<ChevronDown size={16}/>
      </button>
    </div>
    {status==="NO_SHOW" && <p className="bk-note">Contact the clinic if this attendance record is incorrect.</p>}
    <div id={"info-"+v.appointmentId} hidden={!open}>
      {open && <div className="bk-extra">
        <dl>
          <div><dt>Consultation fee</dt><dd>{v.consultationFees == null ? "Unavailable" : "₹"+v.consultationFees.toLocaleString("en-IN")}</dd></div>
          <div><dt>Payment method</dt><dd>{v.cashCollected ? "Cash collected" : v.paymentType==="CASH" ? "Cash at clinic" : v.paymentType || "Unavailable"}</dd></div>
          {years!=="Not specified" && <div><dt>Experience</dt><dd>{years}</dd></div>}
          <div><dt>Appointment ID</dt><dd>{v.appointmentId}</dd></div>
        </dl>
        {place && <p>{place} {v.clinicAddress && <a href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(place)} target="_blank" rel="noreferrer">Open map <ArrowUpRight size={15}/></a>}</p>}
        {v.review && <p>Your review{v.anonymous?" (anonymous)":""} · {v.review}</p>}
        {!actions.suspended && v.cashCollected && <CashReceipt id={v.appointmentId}/>}
        {complete && <>
          {!actions.suspended && <VisitInstructions id={v.appointmentId}/>}
          <PatientPrescription id={v.appointmentId}/>
          {!actions.suspended && <FollowUp id={v.appointmentId} doctorName={v.doctorName}/>}
        </>}
      </div>}
    </div>
  </article>;
}

export default function BookingHistory({ rows, reset, ...props }) {
  const [now,setNow] = useState(Date.now);
  useEffect(()=>{
    const timer = setInterval(()=>setNow(Date.now()), 15000);
    return ()=>clearInterval(timer);
  },[]);
  if (!rows.length) return <section className="bk-empty">
    <CalendarSearch size={34}/><h2>No matching appointments</h2>
    {reset ? <button className="bk-btn" onClick={reset}>Show all appointments</button> :
      <p>When you book a visit, it will appear here.</p>}
  </section>;
  return <div className="bk-grid">{rows.map(v=><VisitCard key={v.appointmentId} visit={v} now={now} {...props}/>)}</div>;
}
