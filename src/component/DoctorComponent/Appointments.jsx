import Shimmer from "../Shimmer/Shimmer";
import { Link, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useToast } from "@chakra-ui/react";
import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw, Users, Clock3, CalendarClock } from "lucide-react";
import { invalidateVisits } from "../../query/client";
import { useSchedule } from "../../query/schedule";
import { useApiService, useAuthWithAxios } from "../../hooks/useAuthWithAxios";
import { cancelAppointmentByDoctor } from "../../constants/Method";
import { AppointmentStatus, ROLES } from "../../constants/slots";
import RescheduleModal from "./RescheduleModal";
import CancelReasonModal from "./CancelReasonModal";
import { Modal, Initials, shift, dateLabel, time } from "./DoctorUI";
import { useRescheduleWindow, withinWindow } from "./useRescheduleWindow";
import "./visit-list.css";

const tabs = {
  Scheduled:[AppointmentStatus.BOOKED, AppointmentStatus.RESCHEDULED],
  Rescheduled:[AppointmentStatus.RESCHEDULED],
  Completed:[AppointmentStatus.COMPLETED],
  Cancelled:[AppointmentStatus.CANCELLED],
};
const labels={BOOKED:"Booked",RESCHEDULED:"Rescheduled",COMPLETED:"Completed",CANCELLED:"Cancelled",CHECKED_IN:"Checked in",WAITING:"Waiting",CALLED:"Called",IN_CONSULTATION:"In consultation",SKIPPED:"Skipped",NO_SHOW:"No-show",PENDING:"Under review"};
const fee=v=>v.consultationFees==null?"—":"₹"+v.consultationFees.toLocaleString("en-IN");
const method=v=>v.paymentType==="CASH"?"Cash at clinic":v.paymentType==="ONLINE"?"Online":v.paymentType||"—";
function stage(v){
  if(v.noShow)return "NO_SHOW";
  if(v.pending)return "PENDING";
  if(["CANCELLED","COMPLETED"].includes(v.status))return v.status;
  return v.phase && v.phase!=="SCHEDULED"?v.phase:v.status;
}
function Status({v}){
  return <span className="da-status" data-status={stage(v)}>{labels[stage(v)]||stage(v)}</span>;
}
function Range({range,apply,close}){
  const [from,start]=useState(range.from),[to,end]=useState(range.to);
  return <Modal name="Date range" close={close}>
    <h2>Date range</h2>
    <form className="da-range" onSubmit={e=>{e.preventDefault();if(from&&to&&to>=from)apply({from,to})}}>
      <label>From<input type="date" required value={from} onChange={e=>start(e.target.value)}/></label>
      <label>To<input type="date" required min={from} value={to} onChange={e=>end(e.target.value)}/></label>
      {to<from && <p role="alert">Choose an end date on or after the start date.</p>}
      <button className="dw-primary" disabled={!from||!to||to<from}>Apply dates</button>
    </form>
  </Modal>;
}

export default function Appointments() {
  const [params] = useSearchParams();
  const today = new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"});
  const param=params.get("date");
  const first=/^\d{4}-\d{2}-\d{2}$/.test(param) && Number.isFinite(Date.parse(param))?param:today;
  const [dateRange,setDateRange]=useState({from:first,to:first});
  const [walkInsOnly,setWalkInsOnly]=useState(false);
  const [activeTab,setActiveTab]=useState("Scheduled");
  const [showFilterModal,setShowFilterModal]=useState(false);
  const [detailId,inspect]=useState(null);
  const [showRescheduleModal,setShowRescheduleModal]=useState(false);
  const [showCancelModal,setShowCancelModal]=useState(false);
  const [selectedAppointment,setSelectedAppointment]=useState(null);
  const [isCancelling,setIsCancelling]=useState(false);
  const [updating,setIsLoading]=useState(false);
  const {user}=useAuthWithAxios();
  const doctorId=user?.doctorId;
  const toast=useToast(),client=useQueryClient(),api=useApiService();
  const [currentPage,setCurrentPage]=useState(0);
  const [pageSize,size]=useState(5);
  const {todayAppointments:rows,paginationInfo:page,isLoading,failed,retry}=useSchedule(
    doctorId,dateRange.from,dateRange.to,tabs[activeTab],currentPage,pageSize,walkInsOnly);
  const detail=rows.find(v=>v.appointmentId===detailId);
  const allowed=useRescheduleWindow(rows);
  const single=dateRange.from===dateRange.to;
  function range(next){
    setDateRange(next);setCurrentPage(0);setShowFilterModal(false);
  }
  function day(date){range({from:date,to:date})}
  useEffect(()=>{
    if(!isLoading&&!failed&&page.totalPages<=currentPage&&currentPage>0)setCurrentPage(Math.max(0,page.totalPages-1));
  },[isLoading,failed,currentPage,page.totalPages]);
  const handleReschedule = (appointment) => {
    setSelectedAppointment(appointment);
    setShowRescheduleModal(true);
    inspect(null);
  };

  const handleRescheduleSuccess = async (updatedAppointment) => {
    setShowRescheduleModal(false);
    setSelectedAppointment(null);

    await invalidateVisits(client);
  };
  const handleCloseRescheduleModal = () => {
    setShowRescheduleModal(false);
    setSelectedAppointment(null);
  };

  const handleCancelAppointment = (appointment) => {
    setSelectedAppointment(appointment);
    setShowCancelModal(true);
    inspect(null);
  };

  const handleConfirmCancel = async (cancelReason) => {
    if (!selectedAppointment) return;

    setIsCancelling(true);

    try {
      await cancelAppointmentByDoctor(
        selectedAppointment,
        cancelReason,
        toast,
        setIsLoading,
        api,
        (appointment, reason) => {
          // Success callback

          // Update the appointments list to reflect the cancellation
          invalidateVisits(client);

          setShowCancelModal(false);
          setSelectedAppointment(null);
        },
        (error, appointment) => {
          // Error callback
          setShowCancelModal(false);
          setSelectedAppointment(null);
        },
      );
    } finally {
      setIsCancelling(false);
    }
  };

  const handleCloseCancelModal = () => {
    setShowCancelModal(false);
    setSelectedAppointment(null);
  };


  const live=detail && !detail.pending && !detail.noShow && ["BOOKED","RESCHEDULED"].includes(detail.status);
  const running=live && detail.phase==="IN_CONSULTATION";
  return (<div className="dw-home da-page">
    <header className="da-line">
      <div><h1>Appointments</h1><p>{single?dateLabel(dateRange.from,{weekday:"long",day:"numeric",month:"long",year:"numeric"}):"Custom date range"} · India time</p></div>
      <Link to="/doctor/queue" className="dw-primary"><Users size={17}/>Live queue</Link>
    </header>
    <section className="da-panel">
      <div className="da-line da-tools">
        <div className="da-buttons">
          <button className="da-btn" onClick={()=>day(today)}>Today</button>
          <button className="da-btn" aria-label="Previous day" onClick={()=>day(shift(dateRange.from,-1))}><ChevronLeft/></button>
          <button className="da-btn da-date" onClick={()=>setShowFilterModal(true)}><CalendarDays/>{dateLabel(dateRange.from)}{!single && " – "+dateLabel(dateRange.to)}</button>
          <button className="da-btn" aria-label="Next day" onClick={()=>day(shift(dateRange.to,1))}><ChevronRight/></button>
        </div>
        <div className="da-buttons">
          <label><input type="checkbox" checked={walkInsOnly} onChange={e=>{setWalkInsOnly(e.target.checked);setCurrentPage(0)}}/>In-person walk-ins only</label>
          <button className="da-btn" disabled={isLoading} onClick={()=>retry()}><RefreshCw/>Refresh</button>
        </div>
      </div>
      <div className="da-tabs" role="group" aria-label="Appointment status">
        {Object.keys(tabs).map(tab=><button key={tab} aria-pressed={activeTab===tab}
          onClick={()=>{setActiveTab(tab);setCurrentPage(0)}}>{tab}
          {tab===activeTab&&!isLoading&&!failed&&<span>{page.totalElements}</span>}</button>)}
      </div>
      {!doctorId?<p role="alert">Doctor profile unavailable. Please sign in again.</p>:
        failed?<p className="da-empty" role="alert">Unable to load appointments. <button onClick={()=>retry()}>Retry</button></p>:
        isLoading?<Shimmer variant="table" label="Loading appointments…"/>:
        !rows.length?<div className="da-empty"><CalendarDays/><h2>No appointments in this period</h2>
          <p>Try another date or appointment status.</p></div>:
        <>
          <div className="da-row da-labels"><span>Patient</span><span>Visit time</span><span>Status</span><span>Fee &amp; method</span><span>Details</span></div>
          {rows.map(v=><button key={v.appointmentId} className="da-row da-visit" disabled={updating} onClick={()=>inspect(v.appointmentId)}>
            <span className="da-person"><Initials name={v.patientName||"Patient"}/><span><strong>{v.patientName||"Patient"}</strong>
              <small>{v.inPersonWalkIn?"In-person walk-in":"Clinic visit"}{v.token?" · #"+v.token:""}</small></span></span>
            <span className="da-when"><strong><Clock3 size={14}/>{time(v.appointmentTime)}</strong><small>{dateLabel(v.appointmentDate)}</small></span>
            <Status v={v}/>
            <span className="da-pay"><strong>{fee(v)}</strong><small>{method(v)}</small></span>
            <span className="da-open">View <ChevronRight size={15}/></span>
          </button>)}
        </>}
      <footer className="da-line">
        <label>Per page <select value={pageSize} onChange={e=>{size(Number(e.target.value));setCurrentPage(0)}}>
          {[5,10,20].map(n=><option key={n}>{n}</option>)}</select></label>
        {page.totalPages>1&&<div className="da-buttons">
          <button className="da-btn" aria-label="Previous page" disabled={currentPage===0} onClick={()=>setCurrentPage(currentPage-1)}><ChevronLeft/></button>
          Page {currentPage+1} of {page.totalPages}
          <button className="da-btn" aria-label="Next page" disabled={currentPage+1>=page.totalPages} onClick={()=>setCurrentPage(currentPage+1)}><ChevronRight/></button>
        </div>}
      </footer>
    </section>
    {showFilterModal && <Range range={dateRange} close={()=>setShowFilterModal(false)} apply={range}/>}
    {detail && <Modal className="dw-drawer" name="Appointment details" close={()=>inspect(null)}>
      <h2>Appointment details</h2>
      <div className="dw-person"><Initials name={detail.patientName||"Patient"}/><div><strong>{detail.patientName||"Patient"}</strong><br/><Status v={detail}/></div></div>
      <dl>{[["Date",dateLabel(detail.appointmentDate)],["Time",time(detail.appointmentTime)],["Booking",labels[detail.status]],
        ["Token",detail.token],["Phone",detail.phone],["Email",detail.patientEmail],["Fee",fee(detail)],["Payment method",method(detail)],["Booking ID",detail.appointmentId]]
        .filter(([,value])=>value).map(([title,value])=><div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
      <div className="da-actions">
        {detail.noShow && <Link className="dw-primary" to="/doctor/attendance">Review attendance</Link>}
        {(running||detail.status==="COMPLETED") && <Link className="dw-primary" to={"/doctor/consultations/"+detail.appointmentId}>{running?"Resume consultation":"View consultation"}</Link>}
        {live&&!running&&detail.appointmentDate===today && <Link className="dw-primary" to="/doctor/queue" state={{visitId:detail.appointmentId}}>Manage in live queue</Link>}
        {live&&!running&&allowed(detail)&&<button className="da-btn" onClick={()=>withinWindow(detail)&&handleReschedule(detail)}><CalendarClock/>Reschedule</button>}
        {live&&!running&&<button className="da-btn da-danger" onClick={()=>handleCancelAppointment(detail)}>Cancel appointment</button>}
      </div>
    </Modal>}
      {/* Reschedule Modal */}
      {showRescheduleModal && selectedAppointment && (
        <RescheduleModal
          selectedAppointment={selectedAppointment}
          onClose={handleCloseRescheduleModal}
          onRescheduleSuccess={handleRescheduleSuccess}
          rescheduledBy={ROLES.doctor}
        />
      )}

      {/* Cancel Reason Modal */}
      {showCancelModal && selectedAppointment && (
        <CancelReasonModal
          isOpen={showCancelModal}
          onClose={handleCloseCancelModal}
          onConfirm={handleConfirmCancel}
          appointment={selectedAppointment}
          isLoading={isCancelling}
        />
      )}

    </div>
  );
}
