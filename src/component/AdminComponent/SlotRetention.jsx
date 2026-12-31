import { useQuery } from "@tanstack/react-query";
import { History, RefreshCw } from "lucide-react";
import { useApiService } from "../../hooks/useAuthWithAxios";

export default function SlotRetention({doctorId,date}) {
  const api=useApiService();
  const report=useQuery({
    queryKey:["admin","slot-retention",doctorId,date],
    queryFn:async({signal})=>(await api.get("/admin/slots/cleanup",{doctorId,date},{signal})).data,
    staleTime:0, retry:false
  });
  const info=report.data, totals=info?.day?.totals, run=info?.last;
  const utilization=totals?.generated ? Number((100*totals.booked/totals.generated).toFixed(1)) : null;
  return <section className="as-retention" aria-label="Daily slot analytics">
    <div className="as-row">
      <h2><History size={18}/> Daily utilization</h2>
      <button disabled={report.isFetching} onClick={()=>report.refetch()}><RefreshCw/> Refresh preview</button>
    </div>
    {report.isError ? <p role="alert">Cleanup preview unavailable. No slots were changed.</p> :
      !totals ? <p>Checking retained slots…</p> : <>
      <p>{info.day.archived?"Saved before cleanup":"Current inventory"} · {date}</p>
      <div className="as-metrics">
        {[["Generated",totals.generated],["Utilization",utilization===null?"—":utilization+"%"],
          ["Booked slots",totals.booked],["Removed",totals.deleted]].map(([title,value])=>
            <div key={title}>{title}<strong>{value}</strong></div>)}
      </div>
      <p>Utilization counts booked slots out of all generated slots, including {totals.closed} closed and {totals.limited} capacity-limited slots.</p>
      <div className="as-run">
        <strong>Cleanup preview · {info.day.eligible} eligible · {info.day.reserved} held</strong>
        <p>{!info.enabled?"Disabled":info.dryRun?"Dry run only":"Automatic"} · Dates before {info.cutoff} ({info.zone}). Refreshing this preview never deletes data.</p>
        {run?<p>Last run across all doctors · {run.state} {run.previewOnly?"(dry run)":""} · {new Date(run.started).toLocaleString("en-IN",{timeZone:info.zone})}
          <br/>{run.eligible} eligible · {run.deleted} removed · {run.held} held · {run.snapshots} daily snapshots</p>:<p>No cleanup run recorded yet.</p>}
      </div>
    </>}
  </section>;
}
