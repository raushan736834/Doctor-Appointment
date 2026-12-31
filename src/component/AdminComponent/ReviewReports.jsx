import Shimmer from "../Shimmer/Shimmer";
import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {useApiService} from "../../hooks/useAuthWithAxios";
import {button, panel} from "./ReportControls";

const root = "/admin/review-reports";

export default function ReviewReports() {
  const api = useApiService();
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState(false);
  const query = useQuery({queryKey:["admin","review-reports",page], gcTime:0, staleTime:0,
    queryFn: async ({signal}) => (await api.get(root, {page}, {signal})).data});
  async function decide(id, decision) {
    setBusy(true);
    fail(false);
    try {
      await api.put(root + "/" + id, {decision});
      if (page && query.data.rows.length === 1) setPage(page - 1);
      else await query.refetch();
    } catch {
      fail(true);
    } finally {
      setBusy(false);
    }
  }
  return <div className="space-y-4">
    <h1 className="text-2xl font-bold">Reported reviews</h1>
    <p>Hiding a public comment preserves its star rating and the original review.</p>
    {error && <p role="alert">Decision could not be confirmed. Refresh to check its status.</p>}
    {query.isError ? <button className={button} onClick={() => query.refetch()}>Retry</button> :
      !query.data ? <Shimmer variant="list" label="Loading reports…"/> : <>
      {!query.data.rows.length && <p>No reports on this page.</p>}
      {query.data.rows.map(row => <article key={row.id} className={panel}>
        <strong>{row.reason} · {row.stars}/5</strong> · {row.reportedAt.slice(0,10)}
        <p className="my-4 whitespace-pre-wrap break-words">{row.comment || "Rating only"}</p>
        <div className="flex flex-wrap gap-3">
          <button className={button} disabled={busy} onClick={() => decide(row.id,"DISMISSED")}>Dismiss report</button>
          {row.comment && <button className={button} disabled={busy} onClick={() => decide(row.id,"HIDDEN")}>Hide public comment</button>}
        </div>
      </article>)}
      <div className="flex gap-4">
        <button disabled={busy || !page} onClick={() => setPage(page-1)}>Previous</button>
        Page {page+1}
        <button disabled={busy || !query.data.more} onClick={() => setPage(page+1)}>Next</button>
      </div>
    </>}
  </div>;
}
