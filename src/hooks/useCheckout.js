import { useEffect, useState } from "react";
import { usePublicDoctor } from "../query/directory";
import { useParams } from "react-router-dom";
import useDate from "./useDate";
import { useApiService, useAuthWithAxios } from "./useAuthWithAxios";
import { useAssistantSession } from "../assistant/AssistantSession";
import usePatientForm from "./usePatientForm";
import usePayment from "./usePayment";

export default function useCheckout(reservation, manual) {
  const { id } = useParams();
  const api = useApiService();
  const { user } = useAuthWithAxios();
  const { setData } = useDate();
  const selection = reservation;
  const deadline = reservation.expiresAt;
  const [expired, setExpired] = useState(false);
  const profile = usePublicDoctor(id, { checkout: true });
  // Require a fresh doctor/fee check before enabling the checkout form.
  const doctor =
    profile.isPending || (!profile.isFetchedAfterMount && profile.fetchStatus !== "idle")
      ? null
      : !profile.isError && profile.data?.professional?.consultationFees > 0
        ? profile.data
        : false;
  const patient = usePatientForm(user?.fullname);
  const payment = usePayment({
    api,
    slotId: selection.slotId,
    email: user?.email,
    selectedPatient: patient.selectedPatient,
    formData: patient.formData,
    validateAllFields: patient.validateAllFields,
    deadline,
    setSessionExpired: setExpired,
  });
  const { isSuccess, reconcile, bookingId } = payment;
  const finish = useAssistantSession()?.finish;
  useEffect(() => {
    if (!manual && (isSuccess || reconcile || expired)) finish?.(reservation.slotId, bookingId);
    if (manual && (isSuccess || reconcile)) setData(null);
  }, [isSuccess, setData, reconcile, manual, reservation, expired, bookingId, finish]);

  useEffect(() => {
    if (!deadline || isSuccess) return;
    const timer = setTimeout(() => setExpired(true), Math.max(0, deadline - Date.now()));
    return () => clearTimeout(timer);
  }, [deadline, isSuccess]);

  return {
    id,
    selection,
    deadline,
    doctor,
    patient,
    payment,
    user,
    unavailable: !selection.slotId || selection.doctorId !== id || expired,
  };
}
