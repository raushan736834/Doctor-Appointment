import { useQuery } from "@tanstack/react-query";
import { useApiService } from "../hooks/useAuthWithAxios";

export function useSchedule(doctorId, from, to, statuses, page, size, walkInsOnly = false) {
  const api = useApiService();
  const schedule = useQuery({
    queryKey: ["doctorSchedule", doctorId, from, to, statuses, page, size, walkInsOnly],
    refetchInterval: 10000,
    refetchOnWindowFocus: "always",
    refetchOnMount: "always",
    enabled: Boolean(doctorId && from && to),
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ startDate: from, endDate: to, page, size });
      if (walkInsOnly) params.set("walkInsOnly", "true");
      statuses.forEach((status) => params.append("statuses", status));
      const { data } = await api.get(
        "/appointment/doctor/appointments/" + encodeURIComponent(doctorId) + "?" + params,
        null,
        { signal },
      );
      const meta = data.page ?? data;
      const rows = data.content ?? Object.values(data._embedded ?? {})[0] ?? [];
      if (!Array.isArray(rows)) throw new Error("Invalid appointment page");
      return {
        rows,
        totalElements: meta.totalElements ?? rows.length,
        totalPages: meta.totalPages ?? 0,
        number: meta.number ?? page,
        size,
        first: meta.first ?? page === 0,
        last: meta.last ?? page + 1 >= (meta.totalPages ?? 0),
      };
    },
  });
  return {
    todayAppointments: schedule.data?.rows ?? [],
    paginationInfo: schedule.data ?? { totalElements: 0, totalPages: 0 },
    isLoading: schedule.isPending,
    failed: schedule.isError,
    retry: () => schedule.refetch(),
  };
}
