import React, { useEffect, useRef, useState } from "react";
import { Instagram, Twitter, MessageCircle, Facebook, ArrowUp } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

/* ─── data ────────────────────────────────────────────────── */
const FOOTER_SECTIONS = [
  {
    title: "Quick Links",
    links: [
      { text: "Patient registration", path: "/auth/signup", type: "internal" },
      { text: "Registration of doctors", path: "/auth/signup", type: "internal" },
      { text: "FAQ", path: "/faq", type: "faq" },
    ],
  },
  {
    title: "About",
    links: [
      { text: "Home", path: "/", type: "internal" },
      { text: "About Us", path: "/about", type: "internal" },
      { text: "Contact Us", path: "/contact", type: "internal" },
    ],
  },
  {
    title: "Specialists",
    links: [
      { text: "Cardiologist", path: "/specialist/Cardiologist", type: "internal" },
      { text: "Dermatologist", path: "/specialist/Dermatologist", type: "internal" },
      { text: "ENT Specialist", path: "/specialist/Ear-Nose-Throat (ENT) Specialist", type: "internal" },
      { text: "Orthopedist", path: "/specialist/Orthopedist", type: "internal" },
      { text: "General Physician", path: "/specialist/General Physician", type: "internal" },
      { text: "Gastroenterologist", path: "/specialist/Gastroenterologist", type: "internal" },
    ],
  },
  {
    title: "More Specialists",
    links: [
      { text: "Psychiatrist", path: "/specialist/Psychiatrist", type: "internal" },
      { text: "General Surgeon", path: "/specialist/General Surgeon", type: "internal" },
      { text: "Homoeopath", path: "/specialist/Homoeopath", type: "internal" },
      { text: "Pediatrician", path: "/specialist/pediatrician", type: "internal" },
      { text: "Nephrologist", path: "/specialist/Nephrologist/Renal Specialist", type: "internal" },
      { text: "Ophthalmologist", path: "/specialist/Ophthalmologist", type: "internal" },
    ],
  },
];

const SOCIAL_ICONS = [
  { icon: Instagram, label: "Instagram", url: "https://instagram.com/heydoctor" },
  { icon: Twitter, label: "Twitter", url: "https://twitter.com/heydoctor" },
  { icon: MessageCircle, label: "WhatsApp", url: "https://wa.me/yournumber" },
  { icon: Facebook, label: "Facebook", url: "https://facebook.com/heydoctor" },
];

/* ─── accordion hook for mobile ──────────────────────────── */
function useAccordion(count) {
  const [open, setOpen] = useState(null);
  const toggle = (i) => setOpen((prev) => (prev === i ? null : i));
  return { open, toggle };
}

/* ─── main component ─────────────────────────────────────── */
export default function Footer() {
  const location = useLocation();
  const navigate = useNavigate();
  const footerRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const { open, toggle } = useAccordion(FOOTER_SECTIONS.length);
  const [isMobile, setIsMobile] = useState(false);

  /* detect mobile */
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  /* scroll-reveal */
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.05 }
    );
    if (footerRef.current) obs.observe(footerRef.current);
    return () => obs.disconnect();
  }, []);

  const handleFAQClick = (e) => {
    e.preventDefault();
    if (location.pathname === "/") {
      const el = document.getElementById("faq");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      navigate("/#faq");
    }
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) { setSubscribed(true); setEmail(""); }
  };

  const renderLink = (link, i) => {
    const cls = "ftr-link";
    const content = link.text;
    if (link.type === "faq")
      return <button key={i} onClick={handleFAQClick} className={cls}>{content}</button>;
    if (link.type === "internal")
      return <Link key={i} to={link.path} className={cls}>{content}</Link>;
    return <a key={i} href={link.path} target="_blank" rel="noopener noreferrer" className={cls}>{content}</a>;
  };

  return (
    <footer className="ftr-root" ref={footerRef}>
      <style>{CSS}</style>

      {/* Back to Top */}
      <button className="ftr-top-btn" onClick={scrollToTop} aria-label="Back to top">
        <ArrowUp size={16} className="ftr-top-arrow" />
        Back to Top
      </button>

      <div className="ftr-container">

        {/* ── Main Grid ── */}
        <div className="ftr-grid">

          {/* Column 1 — Brand */}
          <div
            className="ftr-col ftr-brand-col"
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateY(0)" : "translateY(30px)",
              transition: "opacity 0.7s ease 0s, transform 0.7s ease 0s",
            }}
          >
            {/* Logo */}
            <div className="ftr-logo">
              <div className="ftr-logo-icon">
                <span>H</span>
              </div>
              <span className="ftr-logo-text">HeyDoctor</span>
            </div>

            {/* Tagline */}
            <p className="ftr-tagline">
              With HeyDoctor, you can easily book your desired doctor's appointment
              from anywhere and anytime.
            </p>

            {/* Social Icons */}
            <div className="ftr-social">
              {SOCIAL_ICONS.map(({ icon: Icon, label, url }) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ftr-social-btn"
                  aria-label={label}
                >
                  <Icon size={20} />
                </a>
              ))}
            </div>
          </div>

          {/* Columns 2-5 — Link Sections */}
          {FOOTER_SECTIONS.map((section, si) => (
            <div
              key={si}
              className="ftr-col"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? "translateY(0)" : "translateY(30px)",
                transition: `opacity 0.7s ease ${(si + 1) * 0.1}s, transform 0.7s ease ${(si + 1) * 0.1}s`,
              }}
            >
              {/* Mobile accordion header */}
              {isMobile ? (
                <button
                  className="ftr-accordion-header"
                  onClick={() => toggle(si)}
                >
                  <span className="ftr-col-title">{section.title}</span>
                  <span className={`ftr-chevron${open === si ? " ftr-chevron--open" : ""}`}>▾</span>
                </button>
              ) : (
                <h3 className="ftr-col-title">{section.title}</h3>
              )}

              <div className={`ftr-link-list${isMobile && open !== si ? " ftr-link-list--hidden" : ""}`}>
                {section.links.map(renderLink)}
              </div>
            </div>
          ))}
        </div>

        {/* ── Newsletter ── */}
        <div
          className="ftr-newsletter"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(30px)",
            transition: "opacity 0.7s ease 0.5s, transform 0.7s ease 0.5s",
          }}
        >
          <h4 className="ftr-nl-title">Stay Updated</h4>
          <p className="ftr-nl-sub">Get health tips and updates delivered to your inbox</p>
          {subscribed ? (
            <p className="ftr-nl-thanks">🎉 Thanks for subscribing!</p>
          ) : (
            <form className="ftr-nl-form" onSubmit={handleSubscribe}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="ftr-nl-input"
                required
              />
              <button type="submit" className="ftr-nl-btn">Subscribe</button>
            </form>
          )}
        </div>

        {/* ── Copyright ── */}
        <div className="ftr-copyright">
          <p>© 2025 HeyDoctor. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

/* ─── scoped CSS ─────────────────────────────────────────── */
const CSS = `
/* Root */
.ftr-root {
  position: relative;
  background: linear-gradient(180deg, #0f172a 0%, #020617 100%);
  padding: 80px 0 40px;
}
/* Dot pattern */
.ftr-root::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, rgba(255,255,255,0.03) 1px, transparent 1px);
  background-size: 30px 30px;
  pointer-events: none;
}

/* Back to Top */
.ftr-top-btn {
  position: absolute;
  top: -24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  border: 2px solid rgba(255,255,255,0.1);
  border-radius: 50px;
  padding: 12px 28px;
  color: white;
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 8px 30px rgba(20,184,166,0.3);
  cursor: pointer;
  transition: all 0.3s ease;
  white-space: nowrap;
  z-index: 10;
}
.ftr-top-btn:hover {
  transform: translate(-50%, -4px);
  box-shadow: 0 12px 40px rgba(20,184,166,0.4);
}
.ftr-top-arrow {
  transition: transform 0.3s ease;
}
.ftr-top-btn:hover .ftr-top-arrow {
  animation: ftr-bounce 0.6s ease infinite;
}
@keyframes ftr-bounce {
  0%, 100% { transform: translateY(0); }
  50%       { transform: translateY(-4px); }
}

/* Container */
.ftr-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px;
  position: relative;
  z-index: 1;
}

/* Grid */
.ftr-grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr 1fr 1fr 1fr;
  gap: 48px;
  align-items: start;
}
@media (max-width: 1024px) {
  .ftr-grid { grid-template-columns: repeat(2, 1fr); gap: 32px; }
  .ftr-brand-col { grid-column: 1 / -1; }
}
@media (max-width: 640px) {
  .ftr-grid { grid-template-columns: 1fr; gap: 0; }
}

/* Brand col */
.ftr-logo {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ftr-logo-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 18px;
  color: white;
  flex-shrink: 0;
  box-shadow: 0 4px 14px rgba(20,184,166,0.35);
}
.ftr-logo-text {
  font-size: 20px;
  font-weight: 700;
  color: white;
  letter-spacing: -0.01em;
}
.ftr-tagline {
  margin-top: 20px;
  font-size: 14px;
  color: rgba(255,255,255,0.5);
  line-height: 1.7;
  max-width: 260px;
}
.ftr-social {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}
@media (max-width: 640px) { .ftr-social { justify-content: center; } }
.ftr-social-btn {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  color: rgba(255,255,255,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  text-decoration: none;
}
.ftr-social-btn:hover {
  background: #14b8a6;
  border-color: #14b8a6;
  color: white;
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgba(20,184,166,0.2);
}

/* Link columns */
.ftr-col { }
.ftr-col-title {
  font-size: 16px;
  font-weight: 700;
  color: white;
  letter-spacing: 0.02em;
  margin: 0 0 20px;
  display: block;
}

/* Accordion (mobile) */
.ftr-accordion-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: none;
  border: none;
  border-bottom: 1px solid rgba(255,255,255,0.07);
  padding: 16px 0;
  cursor: pointer;
}
.ftr-accordion-header .ftr-col-title { margin: 0; }
.ftr-chevron {
  color: rgba(255,255,255,0.4);
  font-size: 18px;
  transition: transform 0.3s ease;
  display: inline-block;
}
.ftr-chevron--open { transform: rotate(180deg); }

/* Link list */
.ftr-link-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: hidden;
  max-height: 1000px;
  transition: max-height 0.35s ease, opacity 0.3s ease, padding 0.3s ease;
  padding-bottom: 0;
}
.ftr-link-list--hidden {
  max-height: 0;
  opacity: 0;
  pointer-events: none;
}
@media (max-width: 640px) {
  .ftr-link-list { padding: 12px 0 4px; }
  .ftr-link-list--hidden { padding: 0; }
  .ftr-col { border-bottom: 1px solid rgba(255,255,255,0.07); }
  .ftr-brand-col { border-bottom: none; margin-bottom: 8px; }
}

/* Links */
.ftr-link {
  position: relative;
  font-size: 14px;
  color: rgba(255,255,255,0.5);
  text-decoration: none;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  text-align: left;
  transition: all 0.25s ease;
  display: inline-block;
}
.ftr-link::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 100%;
  height: 2px;
  background: #14b8a6;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.3s ease;
}
.ftr-link:hover {
  color: rgba(255,255,255,0.9);
  transform: translateX(4px);
}
.ftr-link:hover::after { transform: scaleX(1); }

/* Newsletter */
.ftr-newsletter {
  margin: 60px auto 0;
  max-width: 500px;
  text-align: center;
}
.ftr-nl-title {
  font-size: 18px;
  font-weight: 600;
  color: white;
  margin: 0 0 8px;
}
.ftr-nl-sub {
  font-size: 14px;
  color: rgba(255,255,255,0.5);
  margin: 0;
}
.ftr-nl-form {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}
@media (max-width: 480px) { .ftr-nl-form { flex-direction: column; } }
.ftr-nl-input {
  flex: 1;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 12px;
  padding: 12px 16px;
  color: white;
  font-size: 14px;
  outline: none;
  transition: border-color 0.25s ease, box-shadow 0.25s ease;
}
.ftr-nl-input::placeholder { color: rgba(255,255,255,0.3); }
.ftr-nl-input:focus {
  border-color: #14b8a6;
  box-shadow: 0 0 0 3px rgba(20,184,166,0.1);
}
.ftr-nl-btn {
  background: #14b8a6;
  color: white;
  border: none;
  border-radius: 12px;
  padding: 12px 24px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.3s ease;
}
.ftr-nl-btn:hover {
  background: #0d9488;
  transform: translateY(-2px);
}
.ftr-nl-thanks {
  margin-top: 16px;
  font-size: 15px;
  color: #14b8a6;
  font-weight: 600;
}

/* Copyright */
.ftr-copyright {
  margin-top: 60px;
  padding-top: 24px;
  border-top: 1px solid rgba(255,255,255,0.08);
  text-align: center;
}
.ftr-copyright p {
  font-size: 14px;
  color: rgba(255,255,255,0.3);
  margin: 0;
}
`;
