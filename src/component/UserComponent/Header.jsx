import { useAuth } from "../GlobalComponent/AuthProvider";
import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  UserIcon,
  SettingsIcon,
  LogOutIcon,
  CalendarIcon,
  ChevronDownIcon,
  PersonStandingIcon,
  BellIcon,
  SearchIcon,
  XCircleIcon,
  Stethoscope,
  Star,
} from "lucide-react";
import { useNotifications } from "../NotificationComponent/NotificationContext";
import { useApiService } from "../../hooks/useAuthWithAxios";
import defaultDoctorImage from "../../assets/img/defaultClinicImage.jpg";
import "./Header.css";

/* ─── SVG icons (matching Navbar style) ──────────────────── */
const CloseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

/* ─── Logo SVG ────────────────────────────────────────────── */
const LogoSVG = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="4" x2="4" y2="14" />
    <line x1="4" y1="9" x2="10" y2="9" />
    <line x1="10" y1="4" x2="10" y2="14" />
    <circle cx="17" cy="18" r="2.5" strokeWidth="1.8" />
    <path d="M14 10c0 3 1.5 5 3 5.5" strokeWidth="1.8" />
  </svg>
);

/* ─── NavSearchbar ────────────────────────────────────────── */
const NavSearchbar = () => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [suggestions, setSuggestions]   = useState([]);
  const [searchText, setSearchText]     = useState("");
  const [isFocused, setIsFocused]       = useState(false);
  const [isLoading, setIsLoading]       = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const navigate    = useNavigate();
  const debounceRef = useRef();
  const inputRef    = useRef();
  const api         = useApiService();

  /* ── keyboard shortcut Ctrl+K / ⌘K ── */
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ── debounced API search ── */
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (searchText.trim() === "") { 
      setSuggestions([]); 
      setIsLoading(false);
      return; 
    }
    
    setIsLoading(true);
    setSelectedIndex(-1);
    
    debounceRef.current = setTimeout(async () => {
      try {
        const response = await api.get("/api/public/search", {keyword: searchText});
        const raw  = response?.data;
        const data = Array.isArray(raw) ? raw
                   : Array.isArray(raw?.data) ? raw.data
                   : [];
        setSuggestions(data);
        setShowDropdown(true);
      } catch { setSuggestions([]); setShowDropdown(true); }
      finally { setIsLoading(false); }
    }, 400);
    return () => clearTimeout(debounceRef.current);
  }, [searchText]);

  const handleSuggestionClick = (doctor) => {
    setShowDropdown(false);
    setSearchText("");
    navigate(
      `/specialist/${encodeURIComponent(doctor?.professional?.specialization)}/${doctor.doctorId}`,
      { state: { doctor } }
    );
  };
  
  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      clearSearch();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (suggestions.length > 0) {
        setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : prev));
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (suggestions.length > 0) {
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
        handleSuggestionClick(suggestions[selectedIndex]);
      } else {
        setShowDropdown(false);
      }
    }
  };

  const clearSearch = () => { 
    setSearchText(""); 
    setSuggestions([]); 
    setShowDropdown(false); 
    setSelectedIndex(-1);
    inputRef.current?.focus(); 
  };

  /* detect OS for shortcut hint */
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <div className={`ns-wrap${isFocused ? " ns-wrap--focused" : ""}`}>

      {/* Search icon */}
      <span className={`ns-icon${isFocused ? " ns-icon--active" : ""}`}>
        <SearchIcon size={20} />
      </span>

      {/* Input */}
      <input
        ref={inputRef}
        id="navbar-search"
        type="text"
        className="ns-input"
        placeholder="Search doctors, clinics, hospitals..."
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        onFocus={() => { setIsFocused(true); if (searchText.trim() !== "") setShowDropdown(true); }}
        onBlur={() => { setIsFocused(false); setTimeout(() => setShowDropdown(false), 200); }}
        onKeyDown={handleKeyDown}
        autoComplete="off"
      />

      {/* Keyboard shortcut hint — only when empty + not focused */}
      {!searchText && !isFocused && (
        <span className="ns-kbd" aria-hidden="true">{isMac ? "⌘K" : "Ctrl K"}</span>
      )}

      {/* Clear button — only when there's text */}
      {searchText && (
        <button className="ns-clear" onClick={clearSearch} tabIndex={-1} aria-label="Clear search">
          <XCircleIcon size={18} />
        </button>
      )}

      {/* Suggestions dropdown */}
      {showDropdown && searchText.trim() !== "" && (
        <div className="ns-dropdown">
          <div className="ns-dropdown-content">
            {isLoading ? (
              /* Loading State */
              <>
                {[1, 2, 3].map((i) => (
                  <div key={i} className="ns-suggestion ns-skeleton">
                    <div className="ns-skeleton-avatar"></div>
                    <div className="ns-suggestion-info">
                      <div className="ns-skeleton-line" style={{ width: "120px" }}></div>
                      <div className="ns-skeleton-line" style={{ width: "80px" }}></div>
                    </div>
                  </div>
                ))}
              </>
            ) : suggestions.length === 0 ? (
              /* Empty State */
              <div className="ns-empty">
                <SearchIcon size={40} className="ns-empty-icon" />
                <div className="ns-empty-title">No results found</div>
                <div className="ns-empty-subtitle">Try searching with a different name or specialty</div>
              </div>
            ) : (
              /* Results List */
              <>
                <div className="ns-section-header">Doctors</div>
                {suggestions.map((doctor, index) => {
                  /* Highlight matching text */
                  const name = `${doctor.firstName} ${doctor.lastName}`;
                  const regex = new RegExp(`(${searchText})`, "gi");
                  const parts = name.split(regex);
                  
                  return (
                    <div
                      key={doctor.doctorId || doctor.id}
                      className={`ns-suggestion ${selectedIndex === index ? "ns-suggestion--active" : ""}`}
                      onMouseDown={() => handleSuggestionClick(doctor)}
                      onMouseEnter={() => setSelectedIndex(index)}
                    >
                      <img
                        src={doctor.profileImage || defaultDoctorImage}
                        alt={doctor.firstName}
                        className="ns-suggestion-avatar"
                        onError={(e) => { e.target.src = defaultDoctorImage; }}
                      />
                      <div className="ns-suggestion-info">
                        <span className="ns-suggestion-name">
                          {parts.map((part, i) => 
                            regex.test(part) ? <span key={i} style={{ color: "#14b8a6", fontWeight: 700 }}>{part}</span> : part
                          )}
                        </span>
                        <div className="ns-suggestion-meta">
                          <span className="ns-suggestion-spec">
                            <Stethoscope size={12} color="#14b8a6" />
                            {doctor?.professional?.specialization || "General"}
                          </span>
                          {/* Static rating for demo since API doesn't have it yet */}
                          <span className="ns-suggestion-rating">
                            <Star size={12} color="#fbbf24" fill="#fbbf24" />
                            <span style={{ fontWeight: 600, color: "rgba(255,255,255,0.7)" }}>4.9</span>
                            <span style={{ color: "rgba(255,255,255,0.3)" }}>(120)</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
          
          {/* Footer */}
          <div className="ns-dropdown-footer">
            <span>Press Enter to search</span>
            <span className="ns-kbd" style={{ position: "relative", right: "auto", top: "auto", transform: "none" }}>↵</span>
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── NavBell ─────────────────────────────────────────────── */
const NavBell = () => {
  const { unreadCount, connected, reconnect } = useNotifications();
  return (
    <Link to="/notifications" onClick={() => { if (!connected) reconnect(); }} style={{ textDecoration: "none" }}>
      <button id="navbar-notification-btn" className="bell-btn" aria-label="Notifications">
        <span className="bell-icon"><BellIcon size={22} /></span>
        {(unreadCount > 0 || !connected) && (
          <span className="badge-pulse" style={{ position: "absolute", top: 6, right: 6, width: 8, height: 8, borderRadius: "50%", background: "#ef4444", display: "block" }} />
        )}
      </button>
    </Link>
  );
};

/* ─── ProfileDropdown ─────────────────────────────────────── */
const ProfileDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, isAuthenticated, logout, logoutAll } = useAuth();
  const dropdownRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setIsOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const handleLogout = useCallback(async () => { await logout(); setIsOpen(false); }, [logout]);

  if (!isAuthenticated) {
    return <Link to="/auth/login" className="login-btn" id="navbar-login-btn">Login</Link>;
  }

  const initials = user?.fullname?.split(" ")?.map((n) => n[0])?.join("")?.slice(0, 2) || "DU";

  return (
    <div style={{ position: "relative" }} ref={dropdownRef}>
      <button id="navbar-profile-btn" className="profile-trigger"
        onClick={() => setIsOpen((o) => !o)} aria-expanded={isOpen} aria-label="Profile menu">
        <div className="avatar-circle">{initials}</div>
        <ChevronDownIcon size={16} className={"chevron-icon" + (isOpen ? " open" : "")} />
      </button>

      {isOpen && (
        <div className="profile-dropdown" id="navbar-profile-dropdown">
          <div style={{ padding: "8px 12px 10px", borderBottom: "1px solid rgba(255,255,255,0.08)", marginBottom: 4 }}>
            <p style={{ margin: 0, fontWeight: 600, fontSize: 14, color: "#fff", fontFamily: "Inter, sans-serif" }}>{user?.fullname || "User"}</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "rgba(255,255,255,0.4)", fontFamily: "Inter, sans-serif" }}>{user?.email}</p>
          </div>
          <Link to="/profile"       className="dropdown-item" id="navbar-profile-link"       onClick={() => setIsOpen(false)}><UserIcon size={16} />My Profile</Link>
          <Link to="/booking-details" className="dropdown-item" id="navbar-appointments-link" onClick={() => setIsOpen(false)}><CalendarIcon size={16} />My Appointments</Link>
          <button className="dropdown-item" id="navbar-settings-btn" onClick={() => setIsOpen(false)}><SettingsIcon size={16} />Settings</button>
          <div className="dropdown-divider" />
          <button className="dropdown-item" onClick={async()=>{
            try{await logoutAll();setIsOpen(false)}catch{window.alert("Could not sign out all devices. Please try again.")}
          }}>Sign out all devices</button>
          <button className="dropdown-item logout" id="navbar-logout-btn" onClick={handleLogout}><LogOutIcon size={16} />Logout</button>
        </div>
      )}
    </div>
  );
};

/* ─── Main Header ─────────────────────────────────────────── */
const ModernHeader = () => {
  const [menuOpen, setMenuOpen]   = useState(false);
  const [scrolled, setScrolled]   = useState(false);
  const location  = useLocation();
  const { isAuthenticated, user } = useAuth();
  const role = user?.roles?.includes("DOCTOR") ? "doctor" : "user";

  /* scroll detection */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* body scroll lock */
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const navigation = [
    { name: "Home",       href: role === "doctor" ? "/doctor/dashboard" : "/", current: location.pathname === "/" || location.pathname === "/doctor/dashboard" },
    { name: "About Us",   href: "/about",   current: location.pathname === "/about" },
    { name: "Contact Us", href: "/contact", current: location.pathname === "/contact" },
  ];

  const isHome   = location.pathname === "/";
  const navSolid = !isHome || scrolled;

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      {/* ══════════════ NAVBAR ══════════════ */}
      <header
        id="heydoctor-navbar"
        className={`hdr-nav navbar-enter${navSolid ? " hdr-nav--solid" : ""}`}
      >
        <div className="hdr-inner">

          {/* Logo */}
          <Link to="/" id="navbar-logo" className="hdr-logo logo-link" onClick={closeMenu}>
            <div className="hdr-logo-icon logo-icon">
              <LogoSVG size={22} />
            </div>
            <span className="hdr-brand navbar-brand-text">HeyDoctor</span>
          </Link>

          {/* Desktop nav links */}
          <nav className="hdr-links">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                id={`navbar-link-${item.name.replace(/\s+/g, "-").toLowerCase()}`}
                className={"nav-link" + (item.current ? " active" : "")}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Desktop spacer */}
          <div className="hdr-spacer" />

          {/* Desktop search */}
          <div className="hdr-search"><NavSearchbar /></div>

          {/* Desktop spacer */}
          <div className="hdr-spacer" />

          {/* Desktop: Bell + Profile */}
          <div className="hdr-right">
            {isAuthenticated && <NavBell />}
            <ProfileDropdown />
          </div>

          {/* Mobile: Hamburger */}
          <button
            id="navbar-hamburger"
            className="hdr-hamburger menu-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <span className={`hdr-ham-line${menuOpen ? " hdr-ham-line--open" : ""}`} />
            <span className={`hdr-ham-line${menuOpen ? " hdr-ham-line--open" : ""}`} />
            <span className={`hdr-ham-line${menuOpen ? " hdr-ham-line--open" : ""}`} />
          </button>

          {/* Mobile: center logo */}
          <Link to="/" className="logo-link mobile-only-center-logo" onClick={closeMenu}>
            <div className="logo-icon" style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #14b8a6, #0d9488)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <LogoSVG size={18} />
            </div>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 18, color: "#fff", letterSpacing: "-0.02em" }}>HeyDoctor</span>
          </Link>

          {/* Mobile: profile far-right */}
          <div className="navbar-mobile-profile"><ProfileDropdown /></div>
        </div>
      </header>

      {/* ══════════════ MOBILE DRAWER ══════════════ */}
      <div
        id="navbar-mobile-overlay"
        className={`hdr-overlay${menuOpen ? " hdr-overlay--open" : ""}`}
        aria-modal="true"
        role="dialog"
      >
        {/* Drawer header */}
        <div className="hdr-overlay-header">
          <Link to="/" onClick={closeMenu} style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #14b8a6, #0d9488)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <LogoSVG size={18} />
            </div>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 20, color: "#fff", letterSpacing: "-0.02em" }}>HeyDoctor</span>
          </Link>
          <button id="navbar-mobile-close" className="menu-btn" onClick={closeMenu} aria-label="Close menu">
            <CloseIcon />
          </button>
        </div>

        {/* Mobile search */}
        <div className="hdr-overlay-search"><NavSearchbar /></div>

        {/* Nav links – staggered */}
        <nav className="hdr-overlay-nav">
          <ul className="hdr-overlay-list">
            {navigation.map((item, i) => (
              <li
                key={item.name}
                className={`hdr-overlay-item${menuOpen ? " hdr-overlay-item--visible" : ""}`}
                style={{ transitionDelay: menuOpen ? `${i * 70 + 120}ms` : "0ms" }}
              >
                <Link
                  to={item.href}
                  className={"hdr-overlay-link" + (item.current ? " hdr-overlay-link--active" : "")}
                  onClick={closeMenu}
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Bottom: Notifications shortcut */}
        {isAuthenticated && (
          <div className="hdr-overlay-footer">
            <NavBell />
            <span style={{ fontFamily: "Inter, sans-serif", fontSize: 14, color: "rgba(255,255,255,0.5)" }}>Notifications</span>
          </div>
        )}
      </div>

      {/* Backdrop */}
      {menuOpen && <div className="hdr-backdrop" onClick={closeMenu} aria-hidden="true" />}

      {/* Spacer: skip on homepage — hero handles its own top spacing with the transparent nav floating over it */}
      {!isHome && <div style={{ height: 72 }} />}
    </>
  );
};

export default ModernHeader;
