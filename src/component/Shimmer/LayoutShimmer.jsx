import { useLocation } from "react-router-dom";
import Shimmer from "./Shimmer";

export function HeaderShimmer() {
  return <div className="hd-loading-header" aria-hidden="true">
    <Shimmer silent variant="header" />
  </div>;
}

export function SidebarShimmer() {
  return <div className="hd-loading-sidebar" aria-hidden="true">
    <Shimmer silent variant="sidebar" />
  </div>;
}

export default function LayoutShimmer({label = "Loading page…"}) {
  const {pathname} = useLocation();
  const section = pathname.split("/")[1];
  if (!section) return <>
    <HeaderShimmer />
    <Shimmer variant="home" label={label} />
  </>;
  if (section !== "doctor" && section !== "admin") return <Shimmer variant="page" label={label} />;
  return <div className={"hd-loading-shell hd-loading-" + section}>
    <SidebarShimmer />
    <div className="hd-loading-main">
      <Shimmer variant="toolbar" silent />
      <Shimmer variant="dashboard" label={label} />
    </div>
  </div>;
}
