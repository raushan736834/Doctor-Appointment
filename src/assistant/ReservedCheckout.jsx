import {useEffect, useState} from "react";
import {Link, Navigate, useParams} from "react-router-dom";
import AppointmentDetails from "../component/UserComponent/AppointmentDetails";
import {useAuth} from "../component/GlobalComponent/AuthProvider";
import {useApiService} from "../hooks/useAuthWithAxios";
import {readReservation} from "./client";

export default function ReservedCheckout() {
  const {id, slotId} = useParams();
  const {user} = useAuth();
  if (user?.userStatus === "SUSPENDED") return <Navigate to="/booking-details" replace />;
  return <Verify key={JSON.stringify([id,slotId,user?.email])} id={id} slotId={slotId}/>;
}

function Verify({id,slotId}) {
  const api = useApiService();
  const [reservation,setReservation] = useState(null);
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    readReservation(api,id,slotId,request.signal)
      .then(data => { if (!request.signal.aborted) setReservation(data); })
      .catch(() => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, [api,id,slotId]);
  if (failed) return <section role="alert" className="mx-auto max-w-xl p-8">
    We could not verify this reservation. It may have expired or already been booked.{" "}
    <Link className="underline" to="/booking-details">Check My Appointments</Link> before{" "}
    <Link className="underline" to="/assistant">starting another request</Link>.
  </section>;
  if (!reservation) return <p role="status" className="p-8">Checking your reservation…</p>;
  return <AppointmentDetails reservation={reservation}/>;
}
