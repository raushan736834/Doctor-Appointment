import { SidebarShimmer } from "../Shimmer/LayoutShimmer";
import { NavigationLoading } from "../Shimmer/NavigationLoading";
import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import { Bell, PanelLeft, Menu, Search, ChevronDown } from "lucide-react";
import { useAuth } from "../GlobalComponent/AuthProvider";
import { useNotifications } from "../NotificationComponent/NotificationContext";
import Sidebar, { groups } from "./Sidebar";
import { Modal, Initials } from "./DoctorUI";
import "@fontsource-variable/dm-sans";
import "./workspace.css";

export default function DoctorLayout() {
  const [loadingNav, setLoadingNav] = useState(false);
  const { accessToken, user, logout } = useAuth();
  const { unreadCount, connected } = useNotifications();
  const [narrow, setNarrow] = useState(false),
    [open, setOpen] = useState(false),
    [exit, setExit] = useState(false);
  const location = useLocation(),
    navigate = useNavigate(),
    search = useRef();
  const [term, setTerm] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const ready = user?.accountStatus === "COMPLETE";
  const path = location.pathname.split("/")[2];
  const title = groups.flatMap((g) => g[1]).find((r) => r[0] === path)?.[1] || (path === "consultations" ? "Consultation" : "Profile");
  const onboarding = ["PENDING", "REJECTED"].includes(user?.accountStatus)
    ? "afterReview"
    : "doctorOnboarding";
  const name = (user?.fullname || "Doctor").replace(/^Dr\.?\s+/i, "");
  useEffect(() => {
    function shortcut(e) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        search.current &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        search.current.focus();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    setTerm("");
    setOpen(false);
  }, [location]);
  if (!accessToken) return <Navigate to="/auth/login" replace />;
  if (!ready && path !== onboarding)
    return <Navigate to={"/doctor/" + onboarding} state={{ doctor: user }} replace />;
  if (ready && ["doctorOnboarding", "afterReview"].includes(path))
    return <Navigate to="/doctor/dashboard" replace />;
  const side = (
    <Sidebar
      approved={ready}
      unread={unreadCount}
      close={() => setOpen(false)}
      exit={() => {
        setOpen(false);
        setExit(true);
      }}
    />
  );
  return (
    <div className={"dw-shell" + (narrow ? " dw-narrow" : "")}>
      <aside className="dw-nav">{loadingNav && !narrow ? <SidebarShimmer /> : side}</aside>
      {open && (
        <Modal name="Navigation" className="dw-nav dw-slide" close={() => setOpen(false)}>
          {side}
        </Modal>
      )}
      <div className="dw-body">
        <div className="dw-bar">
          <button
            className="dw-desktop"
            aria-label={narrow ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setNarrow(!narrow)}
          >
            <PanelLeft size={20} />
          </button>
          <button className="dw-mobile" aria-label="Open navigation" onClick={() => setOpen(true)}>
            <Menu size={22} />
          </button>
          <strong>{title}</strong>
          {ready && path === "dashboard" && (
            <span
              className={"dw-sync" + (connected ? " live" : "")}
              title="The schedule updates every 15 seconds while this tab is active."
            >
              {connected ? "Live updates" : "Auto-refresh"}
            </span>
          )}
          {ready && (
            <>
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  setPatientSearch(term.trim());
                  setTerm("");
                  navigate("/doctor/patients");
                }}
              >
                <Search size={17} />
                <input
                  ref={search}
                  maxLength={100}
                  aria-label="Search patients"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Search patients…"
                />
                <kbd>Ctrl K</kbd>
              </form>
              <Link to="/doctor/patients" aria-label="Find patients" className="dw-find">
                <Search size={19} />
              </Link>
              <Link
                to="/doctor/notifications"
                className="dw-bell"
                aria-label={unreadCount + " unread notifications"}
              >
                <Bell size={20} />
                {unreadCount > 0 && <i />}
              </Link>
            </>
          )}
          <Link className="dw-profile" to={ready ? "/doctor/settings" : "/doctor/" + onboarding}>
            <Initials name={name} />
            <div>
              <strong>Dr. {name}</strong>
              <small>Doctor</small>
            </div>
            <ChevronDown size={16} />
          </Link>
        </div>
        <main>
          <NavigationLoading.Provider value={location.pathname.replace(/\/$/, "") === "/doctor/dashboard" ? setLoadingNav : null}>
                <Outlet context={{ connected, name, patientSearch }} />
              </NavigationLoading.Provider>
        </main>
      </div>
      {exit && (
        <Modal name="Sign out" close={() => setExit(false)}>
          <h2>Sign out of HeyDoctor?</h2>
          <p>Make sure any unsaved work is finished.</p>
          <div className="dw-buttons">
            <button onClick={() => setExit(false)}>Stay signed in</button>
            <button className="dw-primary" onClick={logout}>
              Sign out
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
