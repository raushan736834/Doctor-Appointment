import { useEffect, useState } from "react";
import { useApiService } from "../../hooks/useAuthWithAxios";

const button = "px-4 py-2 bg-indigo-700 text-white rounded-lg text-sm disabled:opacity-40";
const panel = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";
const money = (value) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value / 100);
function useReport(path, page) {
  const api = useApiService();
  const [revision, reload] = useState(0);
  const [state, set] = useState({});
  const key = JSON.stringify([path, page, revision]);
  useEffect(() => {
    let active = true;
    api
      .get(path, page == null ? undefined : { page })
      .then((result) => {
        if (!result?.success || !result.data) throw new Error();
        if (active) set({ key, data: result.data });
      })
      .catch(() => {
        if (active) set({ key, error: true });
      });
    return () => {
      active = false;
    };
  }, [api, path, page, key]);
  return { ...(state.key === key ? state : {}), refresh: () => reload((n) => n + 1) };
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
        !request.data && <p role="status">Loading records…</p>
      )}
    </>
  );
}
export { button, panel, money, useReport, Heading };
