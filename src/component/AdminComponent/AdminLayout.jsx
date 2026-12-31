import LayoutShimmer, { SidebarShimmer } from "../Shimmer/LayoutShimmer";
import { NavigationLoading } from "../Shimmer/NavigationLoading";
import Shimmer from "../Shimmer/Shimmer";
import { useState, useRef, useEffect } from "react";
import { Outlet, useNavigate, useLocation, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../GlobalComponent/AuthProvider";
import { useApiService } from "../../hooks/useAuthWithAxios";
import AdminSidebar, { pages, permitted } from "./AdminSidebar";
import { AdminContext } from "./AdminAccess";
import { Bell, Menu, Search, ChevronDown, ArrowUpRight, ShieldCheck } from "lucide-react";
import "./admin.css";

function SearchBox() {
  const dialog = useRef(null);
  const [term, setTerm] = useState("");
  const [q, setQ] = useState("");
  const api = useApiService();
  const navigate = useNavigate();
  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        dialog.current?.showModal();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setQ(term.trim()), 350);
    return () => clearTimeout(timer);
  }, [term]);
  const results = useQuery({
    queryKey: ["admin", "search", q],
    gcTime: 0,
    enabled: q.length > 0,
    queryFn: async ({ signal }) => (await api.get("/admin/search", { q }, { signal })).data,
  });
  return (
    <>
      <button
        className="hd-search"
        onClick={() => dialog.current.showModal()}
        aria-label="Search all records"
      >
        <Search size={17} />
        <span>Search records…</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="hd-searchbox"
        onClose={() => {
          setTerm("");
          setQ("");
        }}
      >
        <div>
          <Search size={19} />
          <input
            autoFocus
            maxLength={120}
            aria-label="Search records"
            placeholder="Search names, IDs, payments and more…"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
          <button onClick={() => dialog.current.close()}>Esc</button>
        </div>
        {!term.trim() ? (
          <p>Search across all records available to your role.</p>
        ) : q !== term.trim() || results.isPending ? (
          <Shimmer variant="list" label="Searching…"/>
        ) : results.isError ? (
          <p>Search unavailable. Please try again.</p>
        ) : !Object.keys(results.data || {}).length ? (
          <p>No matching records</p>
        ) : (
          pages
            .filter(([id]) => results.data[id])
            .map(([id, title, Icon]) => (
              <button
                key={id}
                onClick={() => {
                  dialog.current.close();
                  navigate("/admin/" + id, { state: { q } });
                }}
              >
                <Icon size={18} />
                {title}
                <b>{results.data[id]}</b>
                <ArrowUpRight size={16} />
              </button>
            ))
        )}
      </dialog>
    </>
  );
}
export default function AdminLayout() {
  const [loadingNav, setLoadingNav] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const api = useApiService();
  const permissions = useQuery({
    queryKey: ["admin", "scope"],
    staleTime: 0,
    queryFn: async () => {
      const { data } = await api.get("/admin/scope", null, {timeout: 15000});
      if (!["FULL", "SUPPORT", "FINANCE"].includes(data)) throw new Error();
      return data;
    },
  });
  const scope = permissions.data;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const esc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const name = user?.fullname || user?.email || "Admin";
  const role = { FULL: "Administrator", SUPPORT: "Support operator", FINANCE: "Finance operator" }[scope];
  const route = pages.find(([id]) => location.pathname.split("/")[2] === id);
  if (!scope || permissions.isError)
    return (
      <div className={permissions.isError ? "p-8" : undefined}>
        {permissions.isError ? (
          <>
            <p role="alert">{permissions.error?.status === 403
              ? "Admin access denied. Check the account’s Spring Boot permission assignment."
              : permissions.error?.status === 404
                ? "The admin permissions endpoint is missing. Check the Spring Boot release and API address."
                : "Could not load administrator permissions. Check the Spring Boot connection."}</p>
            <button onClick={() => permissions.refetch()}>Retry loading permissions</button> ·{" "}
            <button onClick={logout}>Sign out</button>
          </>
        ) : (
          <LayoutShimmer label="Opening admin workspace…"/>
        )}
      </div>
    );
  return (
    <AdminContext.Provider
      value={{
        scope,
        initial: location.state?.q || "",
        status: location.state?.status,
        unresolved: location.state?.unresolved,
      }}
    >
      <div className="hd-admin">
        {open && <button aria-label="Dismiss menu" className="hd-scrim" onClick={() => setOpen(false)} />}
        <aside className={"hd-rail " + (open ? "is-open" : "")}>
          {loadingNav && !open ? <SidebarShimmer /> : <AdminSidebar
            scope={scope}
            close={() => setOpen(false)}
            logout={async () => {
              await logout();
              navigate("/auth/login");
            }}
          />}
        </aside>
        <div className="hd-work">
          <header className="hd-top">
            <button className="hd-mobile" onClick={() => setOpen(true)} aria-label="Open sidebar">
              <Menu />
            </button>
            <SearchBox />
            <div className="hd-tools">
              <span className="hd-secure">
                <ShieldCheck size={16} />
                Admin workspace
              </span>
              {scope === "FULL" && (
                <Link aria-label="Notifications" to="/admin/notifications">
                  <Bell size={19} />
                </Link>
              )}
              <Link className="hd-profile" to="/admin/settings">
                <i>
                  {name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((v) => v[0])
                    .join("")
                    .toUpperCase()}
                </i>
                <span>
                  {name}
                  <small>{role}</small>
                </span>
                <ChevronDown size={15} />
              </Link>
            </div>
          </header>
          <main className="hd-main" key={location.key}>
            {permitted(scope, route) || !route ? (
              <NavigationLoading.Provider value={location.pathname.replace(/\/$/, "") === "/admin/dashboard" ? setLoadingNav : null}>
                <Outlet />
              </NavigationLoading.Provider>
            ) : (
              <div className="hd-card">
                Your role does not include this page. <Link to="/admin/dashboard">Return to overview</Link>
              </div>
            )}
          </main>
        </div>
      </div>
    </AdminContext.Provider>
  );
}
