import {useState} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {invalidateVisits} from "../../query/client";
import {useApiService} from "../../hooks/useAuthWithAxios";
import {CalendarClock} from "lucide-react";

const root="/appointment/user/reschedule-requests";
const format=(value,zone)=>new Intl.DateTimeFormat("en-IN",{
  dateStyle:"medium",timeStyle:"short",timeZone:zone
}).format(new Date(value));

export default function RescheduleRequests({email}){
  const api=useApiService(),client=useQueryClient();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const query=useQuery({
    queryKey:["bookings","proposals",email],
    queryFn:async({signal})=>{
      const result=await api.get(root,{}, {signal});
      if(!Array.isArray(result?.data))throw Error();
      return result.data;
    },
    enabled:!!email,refetchInterval:15000,refetchOnWindowFocus:"always",gcTime:0,staleTime:0
  });
  async function decide(r,choice){
    if(busy||r.expiresAt<=Date.now())return;
    setBusy(true);setMessage("");
    try{
      const result=await api.post(root+"/"+r.bookingId+"/"+r.id+"/"+choice,{});
      if(!result?.success)throw Error();
      setMessage(choice==="ACCEPT"?"New appointment time confirmed.":"Request declined. Your original time stays booked.");
    }catch(e){
      setMessage(e.status===409?"The request or slot is no longer available. Check your current appointment.":"Could not confirm your response. Check your appointment before trying again.");
    }finally{
      await invalidateVisits(client);
      setBusy(false);
    }
  }
  return <section className="mx-auto max-w-7xl px-5" aria-label="Appointment change requests">
    {message&&<p role="status" className="pt-4 font-semibold text-teal-900">{message}</p>}
    {query.isError&&<button className="pt-4 text-red-800" onClick={()=>query.refetch()}>Could not refresh change requests · Retry</button>}
    {query.data?.filter(r=>r.expiresAt>Date.now()).map(r=><article key={r.id} className="mt-5 rounded-2xl border border-teal-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 font-bold text-lg text-teal-900"><CalendarClock size={20}/> New appointment time proposed</h2>
      <p className="mt-1 text-slate-700">{r.patient} · Dr. {r.doctor} · {r.zone}</p>
      <div className="my-4 grid gap-3 sm:grid-cols-2">
        {[["Currently booked",r.originalTime],["Proposed time",r.proposedTime]].map(([title,value])=>
          <div key={title} className="rounded-xl bg-slate-50 p-3"><span className="block text-sm text-slate-600">{title}</span>
            <strong>{format(value+"Z","UTC")}</strong></div>)}
      </div>
      <p>Your original time stays booked unless you accept. The new slot is subject to availability.</p>
      <p className="mb-4 text-sm text-slate-600">Respond by {format(r.expiresAt,r.zone)} ({r.zone}).</p>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy||query.isError} className="rounded-xl bg-teal-700 px-4 py-2 font-semibold text-white disabled:opacity-50" onClick={()=>decide(r,"ACCEPT")}>Accept new time</button>
        <button disabled={busy||query.isError} className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 disabled:opacity-50" onClick={()=>decide(r,"DECLINE")}>Decline and keep original</button>
      </div>
    </article>)}
  </section>
}
