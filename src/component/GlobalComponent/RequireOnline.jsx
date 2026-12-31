import { Outlet, useLocation } from "react-router-dom";
import useOnline from "../../hooks/useOnline";
import NoInternetPage from "../Common/NoInternetPage";

const RequireOnline = () => {
  const isOnline = useOnline();
  const { pathname } = useLocation();
  const desk = ["/doctor/desk", "/reception"].includes(pathname.replace(/\/$/, ""));
  return isOnline || desk ? (
    <Outlet />
  ) : (
    <NoInternetPage />
  );
};

export default RequireOnline;