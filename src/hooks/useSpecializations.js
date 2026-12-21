import {useState,useEffect} from "react";
import {useApiService} from "./useAuthWithAxios";

export default function useSpecializations(){
  const api=useApiService();
  const [names,setNames]=useState([]);
  const [error,setError]=useState(false);
  useEffect(()=>{
    let current=true;
    api.get("/api/public/getSpecialist").then(({data})=>{
      if(!Array.isArray(data))throw new Error();
      if(current)setNames(data.map(row=>row.specialist));
    }).catch(()=>{if(current)setError(true)});
    return ()=>{current=false};
  },[api]);
  return {names,error};
}
