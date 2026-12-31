import { useEffect, useRef } from "react";
import { visitDate, visitTime } from "./BookingHistory";

export default function CancelBookingDialog({selectedAppointment:visit, setShowCancelModal, handleConfirmCancel, busy}) {
  const ref = useRef(null);
  useEffect(()=>{
    const dialog = ref.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog className="bk-dialog" ref={ref} aria-labelledby="bk-confirm-title"
    onCancel={e=>{e.preventDefault(); if(!busy)setShowCancelModal(false);}}>
    <h2 id="bk-confirm-title">Cancel appointment?</h2>
    <p>{visit.doctorName}<br/>{visitDate(visit.appointmentDate)} · {visitTime(visit.appointmentTime)} IST<br/>{visit.clinicName}</p>
    <div className="bk-tools">
      <button className="bk-btn" disabled={busy} onClick={()=>setShowCancelModal(false)}>Keep appointment</button>
      <button className="bk-btn bk-danger" disabled={busy} onClick={handleConfirmCancel}>{busy?"Cancelling…":"Yes, cancel"}</button>
    </div>
  </dialog>;
}
