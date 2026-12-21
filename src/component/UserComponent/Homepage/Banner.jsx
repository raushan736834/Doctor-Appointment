import React, { useState, useEffect,useRef } from "react";
import {
  Search, MapPin, Stethoscope, Navigation, AlertCircle, ChevronDown, Check, Locate
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useApiService } from "../../../hooks/useAuthWithAxios";
import CapsuleSVG from "../CapsuleSVG";
import heroBg from "../../../assets/img/background image.webp";
import "./Banner.css";

const SEARCH_URL  = "api/public/searchByCityAndSpecialist";
const NEARBY_URL  = "api/public/nearby";
const GEO = { IDLE: "idle", REQUESTING: "requesting", DETECTED: "detected", DENIED: "denied", ERROR: "error" };

/* ── Custom Dropdown Component ── */
const CustomDropdown = ({ icon: Icon, placeholder, value, options, onChange, isOpen, onToggle, disabled }) => {
  const [search, setSearch] = useState("");
  const [openUpwards, setOpenUpwards] = useState(false);
  const dropdownRef = useRef(null);
  
  // Close on Escape and measure space
  useEffect(() => {
    if (!isOpen) return;
    
    // Check available space
    if (dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      // If there's less than 300px below and more space above, open upwards
      if (spaceBelow < 300 && rect.top > spaceBelow) {
        setOpenUpwards(true);
      } else {
        setOpenUpwards(false);
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onToggle(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onToggle]);

  const filtered = options.filter(o => o.toLowerCase().includes(search.toLowerCase()));

  return (
    <div 
      className={`bd-dropdown-wrap ${isOpen ? "open" : ""}`} 
      ref={dropdownRef}
      style={{ zIndex: isOpen ? 100 : 1 }}
    >
      <button 
        type="button" 
        className={`bd-dropdown-trigger ${isOpen ? "open" : ""} ${disabled ? "disabled" : ""}`}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) onToggle();
        }}
        disabled={disabled}
      >
        <Icon size={20} className="bd-dropdown-icon" />
        <span className={`bd-dropdown-label ${!value ? "empty" : ""}`}>
          {value || placeholder}
        </span>
        {!disabled && <ChevronDown size={16} className="bd-dropdown-chevron" />}
      </button>

      {isOpen && !disabled && (
        <div className={`bd-dropdown-menu ${openUpwards ? "dropup" : ""}`} onClick={e => e.stopPropagation()}>
          {options.length > 5 && (
            <div className="bd-dropdown-search">
              <input 
                type="text" 
                placeholder={`Search ${placeholder.toLowerCase()}...`}
                value={search}
                onChange={e => setSearch(e.target.value)}
                autoFocus
              />
            </div>
          )}
          {filtered.length === 0 ? (
            <div className="bd-dropdown-item empty">No results</div>
          ) : (
            filtered.map((opt) => (
              <div 
                key={opt}
                className={`bd-dropdown-item ${value === opt ? "selected" : ""}`}
                onClick={() => {
                  onChange(opt);
                  setSearch("");
                  onToggle(null);
                }}
              >
                {opt}
                {value === opt && <Check size={16} className="bd-dropdown-check" />}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

/* ── Responsive capsule size ── */
function useCapsuleSize() {
  const getSize = () => {
    if (typeof window === "undefined") return 280;
    if (window.innerWidth <= 640)  return 140;
    if (window.innerWidth <= 1024) return 200;
    return 280;
  };
  const [size, setSize] = useState(getSize);
  useEffect(() => {
    const h = () => setSize(getSize());
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return size;
}

/* ============================================================
   Main Banner Component
   ============================================================ */
const Banner = ({ specialists, cities, isLoading, setIsLoading }) => {
  const capsuleSize = useCapsuleSize();
  const [animPhase, setAnimPhase] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setAnimPhase(1), 80);
    const t2 = setTimeout(() => setAnimPhase(2), 420);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  const [err, setErr]                     = useState("");
  const [searchMode, setSearchMode]       = useState("manual");
  const [selectedSpecialist, setSelectedSpecialist] = useState("");
  const [selectedCity, setSelectedCity]   = useState("");
  const [geoState, setGeoState]           = useState(GEO.IDLE);
  const [coords, setCoords]               = useState(null);
  const [activeDropdown, setActiveDropdown] = useState(null);

  /* ── Close dropdowns on outside click ── */
  useEffect(() => {
    const handleGlobalClick = () => setActiveDropdown(null);
    window.addEventListener("click", handleGlobalClick);
    return () => window.removeEventListener("click", handleGlobalClick);
  }, []);

  const api      = useApiService();
  const navigate = useNavigate();

  /* ── Geolocation ── */
  const requestGeolocation = () => {
    setErr("");
    if (!navigator.geolocation) { setGeoState(GEO.DENIED); return; }
    setGeoState(GEO.REQUESTING);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoState(GEO.DETECTED);
      },
      (e) => setGeoState(e.code === e.PERMISSION_DENIED ? GEO.DENIED : GEO.ERROR),
      { timeout: 10000, maximumAge: 0, enableHighAccuracy: true }
    );
  };

  const handleModeSwitch = (mode) => {
    setSearchMode(mode);
    setErr("");
    if (mode === "nearby" && geoState === GEO.IDLE) requestGeolocation();
  };

  /* ── Search ── */
  const handleSearch = async () => {
    setErr("");
    if (searchMode === "manual") {
      if (!selectedCity || !selectedSpecialist) {
        setErr("Please select both city and specialist."); return;
      }
      setIsLoading(true);
      try {
        const response = await api.get(SEARCH_URL, { city: selectedCity, specialist: selectedSpecialist });
        if (response?.success) {
          navigate(`/specialist/${encodeURIComponent(selectedSpecialist)}`, {
            state: { doctors: Array.isArray(response.data) ? response.data : [], flag: true },
          });
        } else { setErr(response?.error || "Failed to search doctors. Please try again."); }
      } catch { setErr("Failed to search doctors. Please try again."); }
      finally { setIsLoading(false); }
      return;
    }
    // Near Me
    if (!coords) { setErr("Please allow location access first."); return; }
    if (!selectedSpecialist) { setErr("Please select a specialist type."); return; }
    setIsLoading(true);
    try {
      const response = await api.post(NEARBY_URL, {
        latitude: coords.lat, longitude: coords.lng, specialist: selectedSpecialist,
      });
      const doctors = Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : [];
      navigate(`/specialist/${encodeURIComponent(selectedSpecialist)}`, { state: { doctors, flag: true } });
    } catch (error) {
      setErr(error?.message || "Failed to find nearby doctors. Please try again.");
    } finally { setIsLoading(false); }
  };

  /* ── Headline words (staggered) ── */
  const headlineWords = ["Book", "your", "appointment", "online", "with"];
  const wordDelays    = [0.3, 0.38, 0.46, 0.54, 0.62];

  return (
    <section className="hero-section" id="hero">

      {/* ── Background image ── */}
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: `url(${heroBg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        animation: animPhase >= 1 ? "heroBgZoom 8s ease-out forwards" : "none",
        transform: "scale(1.05)",
        zIndex: 0,
      }} />

      {/* ── Dark overlay ── */}
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(135deg, rgba(2,44,34,0.88) 0%, rgba(0,0,0,0.75) 35%, rgba(15,23,42,0.82) 100%)",
        zIndex: 0,
      }} />

      {/* ── Mesh radial accents ── */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0,
        background: "radial-gradient(ellipse at 20% 50%, rgba(20,184,166,0.1) 0%, transparent 60%), radial-gradient(ellipse at 80% 30%, rgba(59,130,246,0.07) 0%, transparent 50%)",
      }} />

      <div className="hero-container">
        <div className="hero-grid">

          {/* ════ LEFT COLUMN ════ */}
          <div className="hero-left">
            {/* Headline */}
            <h1 className="hero-headline">
              {headlineWords.map((word, i) => (
                <span
                  key={word}
                  className="hero-headline-word"
                  style={{ animationDelay: `${wordDelays[i]}s`, marginRight: "0.28em" }}
                >
                  {word}
                </span>
              ))}
              <span
                className="hero-headline-brand"
                style={{ animationDelay: "0.70s" }}
              >
                HeyDoctor
              </span>
            </h1>

            {/* Sub */}
            <p className="hero-sub">
              Find and book appointments with top-rated doctors near you.
              Easy, fast, and secure.
            </p>

            {/* ── Search Card ── */}
            <div className="hero-search-card">
              <p className="hero-card-title">Find Your Doctor</p>

              {/* Mode tabs */}
              <div className="hero-tabs">
                <div className={`hero-tab-indicator${searchMode === "nearby" ? " nearby" : ""}`} />
                <button
                  className={`hero-tab${searchMode === "manual" ? " active" : ""}`}
                  onClick={() => handleModeSwitch("manual")}
                >
                  <Search size={16} />
                  Manual
                </button>
                <button
                  className={`hero-tab${searchMode === "nearby" ? " active" : ""}`}
                  onClick={() => handleModeSwitch("nearby")}
                >
                  <Navigation size={16} />
                  Near Me
                </button>
              </div>

              {/* Error */}
              {err && (
                <div className="hero-err">
                  <AlertCircle size={15} />
                  {err}
                </div>
              )}

              {/* ── Manual mode ── */}
              {searchMode === "manual" && (
                <div className="hero-input-row">
                  <CustomDropdown
                    icon={MapPin}
                    placeholder="City"
                    value={selectedCity}
                    options={(Array.isArray(cities) ? cities : []).filter((c) => typeof c === "string" && c.trim())}
                    onChange={setSelectedCity}
                    isOpen={activeDropdown === "city"}
                    onToggle={() => setActiveDropdown(activeDropdown === "city" ? null : "city")}
                  />
                  <CustomDropdown
                    icon={Stethoscope}
                    placeholder="Specialist"
                    value={selectedSpecialist}
                    options={(Array.isArray(specialists) ? specialists : []).map(s => s.specialist)}
                    onChange={setSelectedSpecialist}
                    isOpen={activeDropdown === "specialist"}
                    onToggle={() => setActiveDropdown(activeDropdown === "specialist" ? null : "specialist")}
                  />


                  <button
                    className="hero-search-btn"
                    onClick={handleSearch}
                    disabled={isLoading || !selectedCity || !selectedSpecialist}
                    aria-label="Search doctors"
                  >
                    {isLoading ? <div className="hero-spinner" /> : <Search size={22} color="#fff" />}
                  </button>
                </div>
              )}

              {/* ── Near Me mode ── */}
              {searchMode === "nearby" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                  {/* Location status */}
                  {geoState === GEO.IDLE && (
                    <button className="hero-geo-tap" onClick={requestGeolocation}>
                      <Navigation size={16} />
                      Tap to detect my location
                    </button>
                  )}
                  {geoState === GEO.REQUESTING && (
                    <div className="hero-geo-status requesting" style={{ marginBottom: 12 }}>
                      <div className="hero-spinner" style={{ borderColor: "rgba(29,78,216,0.3)", borderTopColor: "#1d4ed8" }} />
                      Detecting your location…
                    </div>
                  )}
                  {geoState === GEO.DETECTED && coords && (
                    <div className="hero-geo-status detected" style={{ marginBottom: 12 }}>
                      <MapPin size={16} />
                      <span style={{ flex: 1 }}>
                        {coords.lat.toFixed(4)}°, {coords.lng.toFixed(4)}°
                      </span>
                      <button
                        onClick={requestGeolocation}
                        style={{ fontSize: 12, color: "#64748b", background: "none", border: "none", cursor: "pointer" }}
                      >
                        Refresh
                      </button>
                    </div>
                  )}
                  {(geoState === GEO.DENIED || geoState === GEO.ERROR) && (
                    <div className="hero-geo-status error" style={{ marginBottom: 12 }}>
                      <AlertCircle size={16} />
                      <span style={{ flex: 1 }}>
                        {geoState === GEO.DENIED ? "Location access denied." : "Could not detect location."}
                      </span>
                      <button
                        onClick={requestGeolocation}
                        style={{ fontSize: 12, color: "#0d9488", background: "none", border: "none", cursor: "pointer" }}
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {/* Specialist */}
                  <CustomDropdown
                    icon={Stethoscope}
                    placeholder="Specialist"
                    value={selectedSpecialist}
                    options={(Array.isArray(specialists) ? specialists : []).map(s => s.specialist)}
                    onChange={setSelectedSpecialist}
                    isOpen={activeDropdown === "specialist"}
                    onToggle={() => setActiveDropdown(activeDropdown === "specialist" ? null : "specialist")}
                  />

                  <button
                    className="hero-nearby-search-btn"
                    onClick={handleSearch}
                    disabled={isLoading || geoState !== GEO.DETECTED || !selectedSpecialist}
                  >
                    {isLoading ? <div className="hero-spinner" /> : <><Navigation size={16} /> Find Doctors Near Me</>}
                  </button>
                </div>
              )}
            </div>
            {/* /search card */}
          </div>
          {/* /left */}

          {/* ════ RIGHT COLUMN – Capsule Area ════ */}
          <div className="hero-capsule-area">

            {/* Orbit ring 1 */}
            <div className="hero-orbit-1" style={{
              position: "absolute", borderRadius: "50%",
              border: "1px solid rgba(20,184,166,0.15)",
              animation: "capsuleOrbitRing 20s linear infinite",
              opacity: animPhase >= 1 ? 0.6 : 0,
              transition: "opacity 1s ease",
            }}>
              <div style={{
                position: "absolute", top: -5, left: "50%",
                width: 10, height: 10, borderRadius: "50%",
                background: "#10b981",
                boxShadow: "0 0 12px #10b981, 0 0 24px rgba(16,185,129,0.4)",
              }} />
            </div>

            {/* Orbit ring 2 */}
            <div className="hero-orbit-2" style={{
              position: "absolute", borderRadius: "50%",
              border: "1px dashed rgba(59,130,246,0.1)",
              animation: "capsuleOrbitRing 30s linear infinite reverse",
              opacity: animPhase >= 1 ? 0.4 : 0,
              transition: "opacity 1.5s ease 0.3s",
            }}>
              <div style={{
                position: "absolute", bottom: -4, right: "30%",
                width: 8, height: 8, borderRadius: "50%",
                background: "#3b82f6",
                boxShadow: "0 0 10px #3b82f6, 0 0 20px rgba(59,130,246,0.4)",
              }} />
            </div>

            {/* Capsule glow */}
            <div className="hero-capsule-glow" style={{
              position: "absolute", borderRadius: "50%",
              background: "radial-gradient(circle, rgba(16,185,129,0.25) 0%, rgba(59,130,246,0.1) 40%, transparent 70%)",
              filter: "blur(50px)",
              opacity: animPhase >= 1 ? 1 : 0,
              transition: "opacity 1s ease",
            }} />

            {/* Floating particles */}
            {[...Array(10)].map((_, i) => (
              <div key={i} style={{
                position: "absolute",
                width: 2 + (i % 4) * 2, height: 2 + (i % 4) * 2,
                borderRadius: "50%",
                background: i % 3 === 0 ? "#10b981" : i % 3 === 1 ? "#3b82f6" : "#86efac",
                opacity: animPhase >= 1 ? 0.7 : 0,
                top: `${15 + Math.sin(i * 0.7) * 35}%`,
                left: `${15 + Math.cos(i * 0.7) * 35}%`,
                animation: `particleDrift ${3 + i * 0.3}s ${i * 0.4}s ease-in-out infinite`,
                transition: "opacity 1s ease",
              }} />
            ))}

            {/* Main capsule */}
            <div style={{
              position: "relative", zIndex: 5,
              animation: animPhase >= 1
                ? animPhase >= 2
                  ? "capsuleFloat 6s ease-in-out infinite, capsuleGlow 4s ease-in-out infinite"
                  : "capsuleEntrance 1.2s cubic-bezier(0.16,1,0.3,1) forwards"
                : "none",
              opacity: animPhase >= 1 ? 1 : 0,
            }}>
              <CapsuleSVG size={capsuleSize} />
            </div>

            {/* Mini capsule 1 */}
            <div style={{
              position: "absolute", top: "10%", right: "8%",
              opacity: animPhase >= 2 ? 0.6 : 0,
              transition: "opacity 1s ease 0.5s",
              animation: animPhase >= 2 ? "miniCapsuleFloat1 3.5s ease-in-out infinite" : "none",
            }}>
              <CapsuleSVG size={60} />
            </div>

            {/* Mini capsule 2 */}
            <div style={{
              position: "absolute", bottom: "15%", left: "3%",
              opacity: animPhase >= 2 ? 0.4 : 0,
              transition: "opacity 1s ease 0.8s",
              animation: animPhase >= 2 ? "miniCapsuleFloat2 4s 0.5s ease-in-out infinite" : "none",
            }}>
              <CapsuleSVG size={42} />
            </div>

            {/* Mini capsule 3 */}
            <div style={{
              position: "absolute", top: "60%", right: "3%",
              opacity: animPhase >= 2 ? 0.3 : 0,
              transition: "opacity 1s ease 1s",
              animation: animPhase >= 2 ? "miniCapsuleFloat3 3s 1s ease-in-out infinite" : "none",
            }}>
              <CapsuleSVG size={35} />
            </div>
          </div>
          {/* /capsule area */}

        </div>
      </div>
    </section>
  );
};

export default Banner;
