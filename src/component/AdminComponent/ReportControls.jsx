import Shimmer from "../Shimmer/Shimmer";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useApiService } from "../../hooks/useAuthWithAxios";

const button = "px-4 py-2 bg-indigo-700 text-white rounded-lg text-sm disabled:opacity-40";
const panel = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";
const money = (value) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value / 100);
function useReport(path, page, filters = {}) {
  const api = useApiService();
  const client = useQueryClient();
  const report = useQuery({
    queryKey: ["admin", path, page ?? null, filters],
    queryFn: async () => {
      const result = await api.get(path, page == null ? filters : { page, ...filters });
      if (!result?.success || !result.data || (page != null && !Array.isArray(result.data.rows)))
        throw new Error("Invalid report");
      return result.data;
    },
  });
  return {
    data: report.isError ? undefined : report.data,
    fetching: report.isFetching,
    error: report.isError,
    refresh: () => client.invalidateQueries({ queryKey: ["admin", path] }),
  };
}

function Heading({ title, request }) {
  return (
    <>
      <div className="flex justify-between gap-3 items-center mb-5">
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <button className={button} onClick={request.refresh}>
          Refresh
        </button>
      </div>
      {request.error ? (
        <p role="alert">Could not load records. Please refresh.</p>
      ) : (
        !request.data && <Shimmer variant="table" label="Loading records…"/>
      )}
    </>
  );
}
export { button, panel, money, useReport, Heading };
