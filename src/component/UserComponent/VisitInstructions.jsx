import Shimmer from "../Shimmer/Shimmer";
import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {useApiService} from "../../hooks/useAuthWithAxios";

export default function VisitInstructions({id}){
  const api=useApiService();
  const [open,toggle]=useState(false);
  const q=useQuery({
    queryKey:["bookings","instructions",id],enabled:open,staleTime:0,gcTime:0,retry:false,
    queryFn:async({signal})=>(await api.get("/appointment/user/appointments/"+id+"/instructions",{},{signal})).data
  });
  return <div className="mt-4 rounded-xl bg-teal-50 p-4">
    <button aria-expanded={open} className="font-semibold text-teal-800" onClick={()=>toggle(!open)}>
      {open?"Hide instructions":"View doctor’s instructions"}
    </button>
    {open&&(q.isError?<p>Instructions unavailable. Please try again.</p>:q.isFetching?<Shimmer variant="line" label="Loading…"/>:
      <div className="mt-2 whitespace-pre-wrap break-words">
        {q.data?.instructions||"No instructions shared for this visit."}
        {!!q.data?.revision&&<small className="block mt-2">Version {q.data.revision} · {new Date(q.data.updatedAt).toLocaleString()}</small>}
      </div>)}
  </div>
}
