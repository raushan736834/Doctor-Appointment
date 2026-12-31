import LayoutShimmer from "../Shimmer/LayoutShimmer";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthProvider";
import { loginDestination, sessionRoles } from "./loginDestination";

export function PatientArea() {
  const {loading,isAuthenticated,user}=useAuth();
  if(loading) return <LayoutShimmer label="Loading session…"/>;
  const roles=sessionRoles(user?.roles);
  if(isAuthenticated && roles.some(role=>["DOCTOR","ADMIN","RECEPTIONIST"].includes(role)))
    return <Navigate replace to={loginDestination(user)}/>;
  return <Outlet/>;
}

export default function RequireAuth({ allowedRoles }) {
  const location=useLocation();
  const {isAuthenticated,accessToken,user,loading}=useAuth();
  if(loading) return <LayoutShimmer label="Loading session…"/>;
  if(!isAuthenticated || !accessToken)
    return <Navigate to="/auth/login" state={{from:location}} replace/>;
  const roles=sessionRoles(user?.roles);
  if(allowedRoles?.length && !sessionRoles(allowedRoles).some(role=>roles.includes(role)))
    return <Navigate to={loginDestination(user)} replace/>;
  return <Outlet/>;
}
