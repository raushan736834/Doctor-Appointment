import { useToast } from "@chakra-ui/react";
import { useAuth } from "../component/GlobalComponent/AuthProvider";
import { cancelAppointment } from "../constants/Method";
import RescheduleModal from "../component/DoctorComponent/RescheduleModal";
import { ROLES } from "../constants/slots";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApiService } from "../hooks/useAuthWithAxios";

export default function Receipt({ id }) {
  const api = useApiService();
  const toast = useToast();
  const { user } = useAuth();
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);
  function reload() {
    setAction(null);
    setRecord(null);
    refresh((value) => value + 1);
  }
  const [record, setRecord] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/appointment/user/appointments/" + encodeURIComponent(id) + "/receipt", null, {
        signal: controller.signal,
      })
      .then((result) => {
        if (controller.signal.aborted) return;
        const data = result?.data;
        setRecord(result?.success && data?.appointmentId === id && data.status ? data : false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRecord(false);
      });
    return () => controller.abort();
  }, [api, id, revision]);
  if (record === null) return <p role="status">Checking your booking…</p>;
  return (
    <article className="my-3 rounded-xl bg-teal-50 p-4">
      {record ? (
        <>
          <h2 className="font-bold">
            {record.status === "BOOKED" ? "Appointment confirmed" : "Appointment status · " + record.status}
          </h2>
          <p>Dr. {record.doctorName}</p>
          <p>
            {record.date} · {record.time} ({record.zone})
          </p>
          <p>Payment method · {record.paymentMethod === "CASH" ? "Pay at clinic" : record.paymentMethod}</p>
          <p className="break-all text-sm">Booking reference {id}</p>
          <div className="mt-2 flex flex-wrap gap-4">
            {!action && record.upcoming && user?.userStatus !== "SUSPENDED" && (
              <button className="underline" onClick={() => setAction("reschedule")}>
                Reschedule
              </button>
            )}
            {!action && record.canCancel && (
              <button className="underline" onClick={() => setAction("cancel")}>
                Cancel appointment
              </button>
            )}
            {action === "cancel" && (
              <div role="group" aria-label="Confirm cancellation">
                <p>
                  Cancel this appointment with Dr. {record.doctorName} on {record.date}?
                </p>
                <button
                  disabled={busy}
                  className="mr-4 text-red-800 underline"
                  onClick={() => cancelAppointment(record, toast, setBusy, api, reload, reload)}
                >
                  Confirm cancellation
                </button>
                <button disabled={busy} onClick={() => setAction(null)}>
                  Keep appointment
                </button>
              </div>
            )}
            {action === "reschedule" && (
              <RescheduleModal
                selectedAppointment={{
                  ...record,
                  appointmentDate: record.date,
                  appointmentTime: record.time,
                }}
                onClose={() => setAction(null)}
                onRescheduleSuccess={reload}
                rescheduledBy={ROLES.user}
              />
            )}
          </div>
        </>
      ) : (
        <p>We could not verify the booking. Check your appointments before trying again.</p>
      )}
      <Link className="mt-2 inline-block font-semibold underline" to="/booking-details">
        View and manage appointments
      </Link>
    </article>
  );
}
