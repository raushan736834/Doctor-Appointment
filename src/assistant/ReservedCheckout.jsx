import Shimmer from "../component/Shimmer/Shimmer";
import useReservation from "../hooks/useReservation";
import { Link, Navigate, useParams } from "react-router-dom";
import AppointmentDetails from "../component/UserComponent/AppointmentDetails";
import { useAuth } from "../component/GlobalComponent/AuthProvider";
import useDate from "../hooks/useDate";
import { useRef } from "react";

export default function ReservedCheckout({ manual = false }) {
  const { id, slotId } = useParams();
  const { user } = useAuth();
  if (user?.userStatus === "SUSPENDED") return <Navigate to="/booking-details" replace />;
  return <Verify key={JSON.stringify([manual, id, slotId, user?.email])} id={id} routeSlot={slotId} manual={manual} />;
}

function Verify({ id, routeSlot, manual }) {
  const { data } = useDate();
  // Keep the success screen mounted when useCheckout clears the stored selection.
  const selection = useRef(data).current;
  const slotId = manual ? (String(selection?.doctorId) === id ? selection?.slotId : null) : routeSlot;
  const { reservation, failed } = useReservation(id, slotId, manual);
  if (failed)
    return (
      <section role="alert" className="mx-auto max-w-xl p-8">
        We could not verify this reservation. It may have expired or already been booked.{" "}
        <Link className="underline" to="/booking-details">
          Check My Appointments
        </Link>{" "}
        before{" "}
        <Link className="underline" to={manual ? "/" : "/assistant"}>
          starting another request
        </Link>
        .
      </section>
    );
  if (!reservation)
    return (
      <Shimmer variant="details" label="Checking your reservation…"/>
    );
  return <AppointmentDetails reservation={reservation} manual={manual} />;
}
