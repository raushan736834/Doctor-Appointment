import { useCatalog } from "../query/directory";
export default function useSpecializations(){
  const {data=[],isError}=useCatalog();
  return {names:data.map(row=>row.specialist),error:isError};
}
