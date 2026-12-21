import {useState,useEffect} from "react";
import {useApiService} from "../../hooks/useAuthWithAxios";

export default function PaymentHistory(){
  const api=useApiService();
  const [page,move]=useState(0);
  const [result,setResult]=useState(null);
  const [retry,reload]=useState(0);
  useEffect(()=>{
    let current=true;
    setResult(null);
    api.get("/api/payment/history",{page}).then(({data})=>{
      if(!Array.isArray(data?.content))throw new Error();
      if(current)setResult(data);
    }).catch(()=>{if(current)setResult({error:true})});
    return ()=>{current=false};
  },[api,page,retry]);
  return <section className="bg-white border rounded-xl p-4 my-4">
    <h2 className="font-semibold">Online payment history</h2>
    {!result?<p>Loading payments…</p>:result.error?
      <p role="alert">Could not load payments. <button onClick={()=>reload(r=>r+1)}>Retry</button></p>:
      <>
        {!result.content.length&&<p>No captured online payments.</p>}
        {result.content.map(p=><div className="flex flex-wrap justify-between gap-3 py-3 border-b" key={p.receiptId}>
          <span>{new Date(p.capturedAtMs).toLocaleDateString("en-IN")}</span>
          <span>{p.receiptId}</span>
          <strong>{p.amountPaise==null?"Amount unavailable":"₹"+(p.amountPaise/100).toFixed(2)}</strong>
          <span>Refund · {(p.refundStatus||"Unknown").replaceAll("_"," ")}</span>
        </div>)}
        {page>0&&<button className="mr-4" onClick={()=>move(page-1)}>Previous payments</button>}
        {!result.last&&<button onClick={()=>move(page+1)}>More payments</button>}
      </>}
  </section>;
}
