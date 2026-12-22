import Header from "../component/UserComponent/Header";
import Footer from "../component/UserComponent/Footer";
import AIChatWidget from "../assistant/AIChatWidget";
import { Outlet, useLocation } from "react-router-dom";

export default function UserLayout({ children }) {
  const {pathname} = useLocation();
  if (/^\/assistant\/?$/.test(pathname)) return <main>{children ?? <Outlet />}</main>;
  return (
    <>
      <Header />
      <main>{children ?? <Outlet />}</main>
      {!/^\/(assistant|auth|forget|appointment-details|thankyou)(\/|$)/.test(pathname) &&
        <AIChatWidget key={pathname} />}
      <Footer />
    </>
  );
}