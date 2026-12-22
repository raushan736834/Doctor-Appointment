import { useAssistantSession } from "../assistant/AssistantSession";
import { useEffect, useState } from "react";
import { useApiService } from "./useAuthWithAxios";
import { readReservation } from "../assistant/client";
export default function useReservation(id, slotId, manual) {
  const api = useApiService();
  const { remember, finish } = useAssistantSession() ?? {};
  const [reservation, setReservation] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    readReservation(api, id, slotId, request.signal)
      .then((data) => {
        if (!request.signal.aborted) {
          if (!manual) remember?.({ action: "CHECKOUT", slotId, doctorId: id, booking_confirmed: false }, data.expiresAt);
          setReservation(data);
        }
      })
      .catch((error) => {
        if (!request.signal.aborted) {
          if (!manual && [403, 409].includes(error.status)) finish?.(slotId, null);
          setFailed(true);
        }
      });
    return () => request.abort();
  }, [api, id, slotId, remember, finish, manual]);
  return { reservation, failed };
}
