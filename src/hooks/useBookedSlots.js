import { useSlotList } from "./useSlots";
export function useBookedSlots(id, date) {
  const query = useSlotList(id, date, true);
  return { bookedSlots: query.data ?? [], isLoading: query.isLoading, error: query.error?.message ?? "" };
}
