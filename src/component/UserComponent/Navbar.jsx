import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { NAV_LINKS } from "../data/constants";
import { useScrollY } from "../hooks/useScrollY";
import logo from "../assets/logo.png";
import "./Navbar.css";

/* ── Phone SVG ── */
const PhoneIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/>
  </svg>
);
const ChevronDown = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);
const ChevronRight = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>
);
const ChevronLeft = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);
const CloseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

/* ── Desktop dropdown ── */
function Dropdown({ items, visible, onItemClick }) {
  return (
    <div className={`nb-dropdown${visible ? " nb-dropdown--open" : ""}`}>
      {items.map((item) => (
        <button
          key={item}
          type="button"
          className="nb-dropdown-item"
          onClick={() => onItemClick(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

const NAV_ROUTES = {
  Products: "/products",
  "Contact Us": "/contact",
  Careers: "/careers",
};

const SUBMENU_ROUTES = {
  "About Us": "/about",
  Overview: "/about",
  "Open Positions": "/careers",
  "Life at QGL": "/careers",
  Human: "/products",
  Veterinary: "/products",
  "Feed Supplement": "/products",
  "PCD Franchise": "/products",
};

/* ── Main Navbar ── */
export default function Navbar({ onNavClick }) {
  const [menuOpen,    setMenuOpen]    = useState(false);
  const [activeNav,   setActiveNav]   = useState(null);
  const [openSubmenu, setOpenSubmenu] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const scrollY = useScrollY();
  const isHome = location.pathname === "/";
  /* Home: transparent over hero until scroll. Other routes: solid bar immediately. */
  const navSolid = !isHome || scrollY > 100;

  /* lock body scroll when overlay is open */
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const resolveRoute = (label) => NAV_ROUTES[label] ?? SUBMENU_ROUTES[label];

  const handleNavClick = (label) => {
    if (label === "Contact Us" && location.pathname === "/" && onNavClick) {
      onNavClick(label);
    } else {
      const route = resolveRoute(label);
      if (route) navigate(route);
    }
    setMenuOpen(false);
    setOpenSubmenu(null);
  };

  const closeMobile = () => {
    setMenuOpen(false);
    setOpenSubmenu(null);
  };

  return (
    <>
      {/* ════════════════════════════════════
          MAIN NAVBAR
      ════════════════════════════════════ */}
      <nav className={`nb-nav${navSolid ? " nb-nav--scrolled" : ""}`}>
        <div className="nb-inner">

          {/* ── Logo ── */}
          <Link to="/" className="nb-logo" onClick={closeMobile} style={{ textDecoration: "none", color: "inherit" }}>
            <img
              src={logo}
              alt="Quick Global Lifesciences"
              className={`nb-logo-img${navSolid ? " nb-logo-img--scrolled" : ""}`}
            />
            <div className="nb-logo-text">
              <span className="nb-company-name">Quick Global Lifesciences</span>
              {/* <span className="nb-company-sub">Pharmaceutical Enterprises</span> */}
            </div>
          </Link>

          {/* ── Desktop Nav Links ── */}
          <ul className="nb-links" role="navigation">
            {NAV_LINKS.map(n => (
              <li
                key={n.label}
                className="nb-link-item"
                onMouseEnter={() => setActiveNav(n.label)}
                onMouseLeave={() => setActiveNav(null)}
              >
                <button
                  className={`nb-link${activeNav === n.label ? " nb-link--active" : ""}`}
                  onClick={() => {
                    if (NAV_ROUTES[n.label]) handleNavClick(n.label);
                    else if (!n.submenu) handleNavClick(n.label);
                  }}
                  aria-haspopup={!!n.submenu}
                  aria-expanded={activeNav === n.label}
                >
                  {n.label}
                  {n.submenu && (
                    <span className="nb-chevron"><ChevronDown /></span>
                  )}
                  {/* Underline */}
                  <span className="nb-underline" aria-hidden="true" />
                </button>

                {/* Dropdown */}
                {n.submenu && (
                  <Dropdown
                    items={n.submenu}
                    visible={activeNav === n.label}
                    onItemClick={handleNavClick}
                  />
                )}
              </li>
            ))}
          </ul>

          {/* ── Right side ── */}
          <div className="nb-right">
            {/* Call Us button (desktop) */}
            <a href="tel:+918958610251" className="nb-cta-btn">
              <PhoneIcon />
              Call Us
            </a>

            {/* Hamburger (mobile/tablet) */}
            <button
              className="nb-hamburger"
              onClick={() => setMenuOpen(v => !v)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              id="hamburger-btn"
            >
              <span className={`nb-ham-line${menuOpen ? " nb-ham-line--open" : ""}`} />
              <span className={`nb-ham-line${menuOpen ? " nb-ham-line--open" : ""}`} />
              <span className={`nb-ham-line${menuOpen ? " nb-ham-line--open" : ""}`} />
            </button>
          </div>
        </div>
      </nav>

      {/* ════════════════════════════════════
          MOBILE OVERLAY MENU
      ════════════════════════════════════ */}
      <div
        className={`nb-overlay${menuOpen ? " nb-overlay--open" : ""}`}
        aria-modal="true"
        role="dialog"
      >
        {/* Header */}
        <div className="nb-overlay-header">
          {openSubmenu ? (
            <button
              className="nb-overlay-back"
              onClick={() => setOpenSubmenu(null)}
            >
              <ChevronLeft />
              <span>Back</span>
            </button>
          ) : (
            <div className="nb-overlay-logo">
              <img src={logo} alt="" className="nb-overlay-logo-img" />
              <span className="nb-overlay-brand">Menu</span>
            </div>
          )}
          <button
            className="nb-overlay-close"
            onClick={closeMobile}
            aria-label="Close menu"
            id="drawer-close-btn"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Nav items */}
        <nav className="nb-overlay-nav">
          {!openSubmenu ? (
            /* ── Main menu ── */
            <ul className="nb-overlay-list">
              {NAV_LINKS.map((item, i) => (
                <li
                  key={item.label}
                  className={`nb-overlay-item${menuOpen ? " nb-overlay-item--visible" : ""}`}
                  style={{ transitionDelay: menuOpen ? `${i * 70 + 120}ms` : "0ms" }}
                >
                  <button
                    className="nb-overlay-link"
                    onClick={() => item.submenu
                      ? setOpenSubmenu(item)
                      : handleNavClick(item.label)
                    }
                  >
                    <span>{item.label}</span>
                    {item.submenu && (
                      <span className="nb-overlay-arrow"><ChevronRight /></span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            /* ── Submenu ── */
            <div className="nb-overlay-submenu-head">
              <span className="nb-overlay-submenu-title">{openSubmenu.label}</span>
            </div>
          )}

          {openSubmenu && (
            <ul className="nb-overlay-list nb-overlay-list--sub">
              {openSubmenu.submenu.map((sub, i) => (
                <li
                  key={sub}
                  className={`nb-overlay-item${menuOpen ? " nb-overlay-item--visible" : ""}`}
                  style={{ transitionDelay: `${i * 60 + 80}ms` }}
                >
                  <button
                    className="nb-overlay-link nb-overlay-link--sub"
                    onClick={() => handleNavClick(sub)}
                  >
                    {sub}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </nav>

        {/* Bottom CTA */}
        <div className="nb-overlay-footer">
          <a href="tel:+918958610251" className="nb-overlay-cta">
            <PhoneIcon />
            Call Us Now
          </a>
        </div>
      </div>

      {/* Backdrop */}
      {menuOpen && (
        <div
          className="nb-backdrop"
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}
    </>
  );
}
