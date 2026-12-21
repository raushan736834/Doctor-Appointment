import Header from "../component/UserComponent/Header";
import Footer from "../component/UserComponent/Footer";
import { Link, Outlet, useLocation } from "react-router-dom";

export default function UserLayout({ children }) {
  const {pathname} = useLocation();
  return (
    <>
      <Header />
      <main>{children ?? <Outlet />}</main>
      {!/^\/(assistant|auth|forget|appointment-details|thankyou)(\/|$)/.test(pathname) &&
        <Link to="/assistant" className="fixed bottom-5 right-5 z-40 rounded-full bg-teal-800 px-5 py-3 font-semibold text-white shadow-lg hover:bg-teal-900">
          Ask HeyDoctor
        </Link>}
      <Footer />
    </>
  );
}