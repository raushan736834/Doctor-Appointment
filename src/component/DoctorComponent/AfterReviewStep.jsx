import {useEffect, useState} from "react";
import {useApiService} from "../../hooks/useAuthWithAxios";

export default function AfterReviewStep() {
  const api = useApiService();
  const [review,setReview] = useState(null);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [version,refresh] = useState(0);
  useEffect(()=>{
    let current=true;
    setError("");
    api.get("/api/doctors/verification").then(({data})=>{
      if (!current) return;
      if (data.status==="COMPLETE") window.location.replace("/doctor/dashboard");
      else setReview(data);
    }).catch(()=>{if(current) setError("Could not load the review status.")});
    return ()=>{current=false};
  },[api,version]);
  async function revise(){
    setBusy(true);
    try {
      await api.post("/api/doctors/revise",{});
      window.location.replace("/doctor/doctorOnboarding");
    } catch {
      setBusy(false);
      setError("Could not reopen your application. Refresh the status and try again.");
    }
  }
  return <main className="max-w-xl mx-auto mt-16 bg-white rounded-2xl p-8 shadow space-y-5">
    <h1 className="font-bold text-2xl">Doctor verification</h1>
    {error && <p role="alert">{error}</p>}
    {review?.status==="PENDING" && <p>Your application is awaiting review. Refresh to check for a decision.</p>}
    {review?.status==="REJECTED" && <>
      <h2 className="font-semibold text-red-700">Application rejected</h2>
      <p>{review.reason}</p>
      <button className="bg-indigo-700 text-white rounded-lg p-3" disabled={busy} onClick={revise}>Revise application</button>
    </>}
    <button className="block text-indigo-700" disabled={busy} onClick={()=>refresh(v=>v+1)}>Refresh status</button>
  </main>;
}
