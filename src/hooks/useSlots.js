import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { useApiService } from "./useAuthWithAxios";

function normalize(slot) {
  const t = slot.slotTime;
  const pad = (n) => String(n).padStart(2, "0");
  const time =
    typeof t === "string"
      ? t.split(":").slice(0, 2).join(":")
      : t && typeof t === "object"
        ? pad(t.hour ?? t.hours ?? 0) + ":" + pad(t.minute ?? t.minutes ?? 0)
        : t;
  return { slotId: slot.slotId, time, status: slot.status };
}

export function useSlotList(id, date, booked) {
  const api = useApiService();
  const day = date ? format(date, "yyyy-MM-dd") : null;
  const path = booked ? "/api/public/booked-slots" : "/api/slots";
  return useQuery({
    queryKey: ["slots", id, day, booked],
    enabled: Boolean(id && day),
    staleTime: 0,
    gcTime: 60000,
    queryFn: async ({ signal }) => {
      const result = await api.get(path + "?doctorId=" + encodeURIComponent(id) + "&date=" + day, null, {
        signal,
      });
      const rows = Array.isArray(result) ? result : result?.data;
      if (result?.success === false || !Array.isArray(rows))
        throw new Error("Could not load appointment slots");
      return booked ? rows.map((value) => value.trim()) : rows.map(normalize);
    },
  });
}

export function useSlots(id, date) {
  const query = useSlotList(id, date, false);
  return {
    slots: query.isError ? [] : (query.data ?? []),
    isLoading: query.isLoading,
    error: query.error?.message ?? "",
  };
}
