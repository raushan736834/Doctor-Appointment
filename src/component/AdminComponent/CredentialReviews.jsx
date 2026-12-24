import {useEffect,useState} from "react";
import {useApiService} from "../../hooks/useAuthWithAxios";

function Credentials({json}){
  const info=JSON.parse(json);
  if(info.education)return <ul>{info.education.map((degree,i)=>
    <li key={i}>{degree.degreeName} · {degree.schoolName} · {degree.completionYear}</li>)}{!info.education.length&&<li>None</li>}</ul>;
  return <dl>{Object.entries({specialization:"Specialization",subSpeciality:"Subspecialty",practiceStartDate:"Practice start date",yearOfExp:"Legacy experience",medicalCouncil:"Medical council"})
    .map(([key,label])=><div key={key}><dt className="font-medium">{label}</dt><dd>{info[key]||"—"}</dd></div>)}</dl>;
}

export default function CredentialReviews(){
  const api=useApiService();
  const [page,move]=useState(0);
  const [items,setItems]=useState([]);
  const [revision,refresh]=useState(0);
  const [review,select]=useState(null);
  const [reason,setReason]=useState("");
  const [busy,save]=useState(false);
  const [error,fail]=useState("");
  const root="/admin/credential-reviews";
  useEffect(()=>{
    let valid=true;
    setItems([]);
    api.get(root,{page}).then(({data})=>{if(valid)setItems(data)})
      .catch(()=>{if(valid)fail("Could not load credential changes.")});
    return ()=>{valid=false};
  },[page,api,revision]);
  async function decide(event){
    event.preventDefault();
    if(busy||(!review.approve&&!reason.trim()))return;
    save(true);fail("");
    try{
      const response=await api.put(root+"/"+review.id,{approve:review.approve,reason:reason.trim()});
      if(!response.success)throw new Error();
      select(null);refresh(n=>n+1);
    }catch{
      fail("Could not record the decision. Refresh and check the latest request.");
      select(null);
    }finally{save(false)}
  }
  return <section className="p-5 bg-white border rounded-2xl mb-5 space-y-4">
    <div className="flex justify-between"><h2 className="font-bold text-xl">Credential changes</h2>
      <button disabled={busy} onClick={()=>{select(null);fail("");refresh(n=>n+1)}}>Refresh changes</button></div>
    {error&&<p role="alert">{error}</p>}
    {!items.length&&!error&&<p>No changes on this page.</p>}
    {items.map(r=><article key={r.id} className="border-t py-3 break-words space-y-3">
      <strong>{r.email} · {r.section}</strong>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><h3>Currently verified</h3><Credentials json={r.previousJson}/></div>
        <div className="bg-indigo-50 p-2"><h3>Proposed changes</h3><Credentials json={r.proposedJson}/></div>
      </div>
      {review?.id===r.id?<form onSubmit={decide} className="space-y-2">
        <label className="block">{review.approve?"Review note":"Rejection reason"}
          <textarea className="block border w-full p-2" required={!review.approve} maxLength={255} value={reason} onChange={e=>setReason(e.target.value)}/></label>
        <button className="bg-indigo-700 text-white px-3 py-2 rounded mr-3" disabled={busy||(!review.approve&&!reason.trim())}>
          {review.approve?"Confirm approval":"Confirm rejection"}</button>
        <button type="button" disabled={busy} onClick={()=>select(null)}>Cancel</button>
      </form>:<div>{[true,false].map(approve=><button key={String(approve)} className="border rounded p-2 mr-3"
        disabled={!!review} onClick={()=>{select({id:r.id,approve});setReason("")}}>{approve?"Approve change":"Reject change"}</button>)}</div>}
    </article>)}
    {page>0&&<button disabled={!!review} onClick={()=>move(page-1)}>Previous changes</button>}
    {items.length===20&&<button disabled={!!review} onClick={()=>move(page+1)}>Next changes</button>}
  </section>;
}
