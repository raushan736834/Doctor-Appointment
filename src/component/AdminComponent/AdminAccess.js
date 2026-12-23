import { createContext, useContext } from "react";
export const AdminContext = createContext({ scope: "FULL", initial: "" });
export const useAdmin = () => useContext(AdminContext);
