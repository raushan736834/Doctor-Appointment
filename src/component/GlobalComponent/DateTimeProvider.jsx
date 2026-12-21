import { createContext, useState, useEffect } from "react";
import { useAuth } from "./AuthProvider";

const dateContext = createContext({});
export const DateTimeProvider = ({ children }) => {
  const {user,loading} = useAuth();
  const [selection, setData] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("hd_selection")); }
    catch { return null; }
  });
  const data = selection?.owner && selection.owner === user?.email ? selection : null;
  useEffect(() => {
    if (loading) return;
    if (data) sessionStorage.setItem("hd_selection", JSON.stringify(data));
    else {
      setData(null);
      sessionStorage.removeItem("hd_selection");
    }
  }, [data, loading]);
  return <dateContext.Provider value={{data, setData}}>{children}</dateContext.Provider>;
};
export default dateContext;
