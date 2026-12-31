import { useState } from "react";
import { HeaderShimmer } from "../component/Shimmer/LayoutShimmer";
import { NavigationLoading } from "../component/Shimmer/NavigationLoading";
import Header from "../component/UserComponent/Header";
import Footer from "../component/UserComponent/Footer";
import AIChatWidget from "../assistant/AIChatWidget";
import { Outlet, useLocation } from "react-router-dom";

export default function UserLayout({ children }) {
  const [loadingNav, setLoadingNav] = useState(false);
  const {pathname} = useLocation();
  if (/^\/assistant\/?$/.test(pathname)) return <main>{children ?? <Outlet />}</main>;
  return (
    <>
      {loadingNav ? <HeaderShimmer /> : <Header />}
      <NavigationLoading.Provider value={pathname === "/" ? setLoadingNav : null}>
        <main>{children ?? <Outlet />}</main>
      </NavigationLoading.Provider>
      {!/^\/(assistant|auth|forget|appointment-details|thankyou)(\/|$)/.test(pathname) &&
        <AIChatWidget key={pathname} />}
      <Footer />
    </>
  );
}