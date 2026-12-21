import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import CapsuleSVG from "./CapsuleSVG";

// Returns the right capsule size based on current window width
function useCapsuleSize() {
  const getSize = () => {
    if (typeof window === "undefined") return 280;
    if (window.innerWidth <= 640) return 140;
    if (window.innerWidth <= 1024) return 200;
    return 280;
  };
  const [size, setSize] = useState(getSize);
  useEffect(() => {
    const handler = () => setSize(getSize());
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return size;
}

export default function HeroRevamped({ onNavClick, visible }) {
  const navigate = useNavigate();
  const [animPhase, setAnimPhase] = useState(0);
  const capsuleSize = useCapsuleSize();

  useEffect(() => {
    if (!visible) return;
    const t1 = setTimeout(() => setAnimPhase(1), 80);   // capsule + bg zoom
    const t2 = setTimeout(() => setAnimPhase(2), 420);  // content stagger
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [visible]);

  if (!visible) return null;

  return (
    <section id="hero-section" style={{
      position: "relative",
      height: "100vh",
      minHeight: 560,
      display: "flex",
      alignItems: "center",
      overflow: "hidden",
      background: "#0a0a0a",
    }}>
      <style>{`
        @keyframes capsuleBounce {
          0%, 100% { transform: translateY(0px) rotate(-15deg); }
          50% { transform: translateY(-18px) rotate(-15deg); }
        }
        @keyframes capsuleFloat {
          0% { transform: translateY(0px) rotate(-25deg) scale(1); }
          33% { transform: translateY(-15px) rotate(-20deg) scale(1.03); }
          66% { transform: translateY(8px) rotate(-30deg) scale(0.97); }
          100% { transform: translateY(0px) rotate(-25deg) scale(1); }
        }
        @keyframes capsuleGlow {
          0%, 100% { filter: drop-shadow(0 0 25px rgba(0, 0, 0, 0.5)) drop-shadow(0 0 60px rgba(0, 0, 0, 0.2)); }
          50% { filter: drop-shadow(0 0 40px rgba(0, 0, 0, 0.6)) drop-shadow(0 0 80px rgba(0, 0, 0, 0.25)); }
        }
        @keyframes heroContentSlide {
          0% { opacity: 0; transform: translateX(-60px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes heroBadgePop {
          0% { opacity: 0; transform: translateY(-20px) scale(0.8); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes heroButtonSlide {
          0% { opacity: 0; transform: translateY(30px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes heroDescFade {
          0% { opacity: 0; transform: translateY(20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes heroBgZoom {
          0% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
        @keyframes capsuleOrbitRing {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes particleDrift {
          0%, 100% { opacity: 0; transform: translateY(0) translateX(0); }
          20% { opacity: 0.8; }
          80% { opacity: 0.8; }
          100% { opacity: 0; transform: translateY(-100px) translateX(30px); }
        }
        @keyframes capsuleEntrance {
          0% { opacity: 0; transform: scale(0.2) rotate(0deg); }
          60% { opacity: 1; transform: scale(1.1) rotate(-30deg); }
          100% { opacity: 1; transform: scale(1) rotate(-25deg); }
        }
        @keyframes miniCapsuleFloat1 {
          0%, 100% { transform: translateY(0) rotate(30deg); }
          50% { transform: translateY(-14px) rotate(35deg); }
        }
        @keyframes miniCapsuleFloat2 {
          0%, 100% { transform: translateY(0) rotate(-45deg); }
          50% { transform: translateY(-10px) rotate(-40deg); }
        }
        @keyframes miniCapsuleFloat3 {
          0%, 100% { transform: translateY(0) rotate(60deg); }
          50% { transform: translateY(-12px) rotate(55deg); }
        }
        .hero-revamped-btn {
          position: relative;
          overflow: hidden;
        }
        .hero-revamped-btn::after {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          width: 0;
          height: 0;
          border-radius: 50%;
          background: rgba(255,255,255,0.15);
          transition: width 0.6s, height 0.6s;
          transform: translate(-50%, -50%);
        }
        .hero-revamped-btn:hover::after {
          width: 300px;
          height: 300px;
        }

        /* ── Responsive Grid ── */
        .hero-grid {
          display: grid;
          grid-template-columns: 1.1fr 1fr;
          gap: 60px;
          align-items: center;
          max-width: 1280px;
          margin: 0 auto;
          padding: 96px 32px 40px;
          position: relative;
          z-index: 2;
          width: 100%;
          box-sizing: border-box;
        }

        /* ── Badge ── */
        .hero-badge {
          font-size: 11px;
          padding: 6px 18px;
          letter-spacing: 2px;
        }

        /* ── Heading ── */
        .hero-heading {
          font-family: 'Inter', system-ui, sans-serif;
          font-size: clamp(28px, 4vw, 52px);
          font-weight: 900;
          color: #fff;
          line-height: 1.05;
          margin-bottom: 18px;
          letter-spacing: -1px;
        }

        /* ── Description ── */
        .hero-desc {
          font-size: clamp(13px, 1.5vw, 15px);
          color: rgba(255,255,255,0.7);
          line-height: 1.7;
          margin-bottom: 24px;
          max-width: 520px;
        }

        /* ── Buttons ── */
        .hero-btn-primary, .hero-btn-secondary {
          padding: 14px 32px;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .hero-btn-primary {
          background: linear-gradient(135deg, #dc6c4c 0%, #e8856a 100%);
          color: #fff;
          border: none;
          box-shadow: 0 4px 20px rgba(220,108,76,0.35);
        }
        .hero-btn-secondary {
          background: #000;
          color: #fff;
          border: 1.5px solid #fff;
          backdrop-filter: blur(8px);
        }

        /* ── Capsule area ── */
        .hero-capsule-area {
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          min-height: 450px;
        }
        .hero-orbit-1 { width: 340px; height: 340px; }
        .hero-orbit-2 { width: 420px; height: 420px; }
        .hero-capsule-glow { width: 250px; height: 250px; }

        /* ── Responsive capsule sizes ── */
        .hero-main-capsule-desktop { display: block; }
        .hero-main-capsule-tablet  { display: none; }
        .hero-main-capsule-mobile  { display: none; }

        /* ══════════════════════════════════════
           TABLET  (641px – 1024px)
        ══════════════════════════════════════ */
        @media (max-width: 1024px) {
          #hero-section {
            align-items: stretch !important;
          }
          /* Hero grid fills full screen height */
          .hero-grid {
            display: flex !important;
            flex-direction: column;
            gap: 0;
            padding: 0;
            text-align: left;
            position: relative;
            height: 100vh;
            box-sizing: border-box;
          }
          /* Text column fills remaining height, distributes children evenly */
          .hero-grid > div:first-child {
            display: flex;
            flex-direction: column;
            justify-content: space-evenly;
            align-items: flex-start;
            flex: 1;
            position: relative;
            z-index: 10;
            padding: 88px 16px 36px;
            box-sizing: border-box;
          }
          /* Capsule — absolute background behind all text */
          .hero-capsule-area {
            position: absolute !important;
            inset: 0;
            min-height: unset !important;
            display: flex !important;
            align-items: center;
            justify-content: center;
            z-index: 1 !important;
            opacity: 0.75;
            pointer-events: none;
            isolation: isolate;
          }
          .hero-badge {
            font-size: 10px;
            padding: 6px 14px;
          }
          .hero-badge-row {
            justify-content: flex-start !important;
            margin-bottom: 0 !important;
          }
          .hero-heading {
            font-size: clamp(28px, 5.5vw, 46px);
            letter-spacing: -0.5px;
            margin-bottom: 0;
          }
          .hero-desc {
            font-size: clamp(14px, 2.2vw, 17px);
            max-width: 600px;
            margin-left: 0;
            margin-right: 0;
            margin-bottom: 0;
            line-height: 1.85;
            text-align: left;
          }
          .hero-btn-row {
            justify-content: flex-start !important;
            gap: 20px !important;
            margin-bottom: 0;
          }
          /* Hide absolute bottom scroll indicator on tablet */
          .hero-scroll-indicator-abs { display: none !important; }
          /* Show inline scroll indicator, centered horizontally on tablet */
          .hero-scroll-mobile {
            display: block !important;
            text-align: center !important;
            width: 100%;
          }
          .hero-orbit-1 { width: 300px; height: 300px; }
          .hero-orbit-2 { width: 380px; height: 380px; }
          .hero-capsule-glow { width: 220px; height: 220px; }
        }

        /* ══════════════════════════════════════
           MOBILE  (≤ 640px)
        ══════════════════════════════════════ */
        @media (max-width: 640px) {
          #hero-section {
            align-items: flex-start !important;
          }
          /* Override tablet flex layout back to normal grid on mobile */
          .hero-grid {
            display: grid !important;
            grid-template-columns: 1fr;
            height: auto !important;
            gap: 0;
            padding: 88px 16px 28px;
            text-align: center;
          }
          /* Text column back to block on mobile */
          .hero-grid > div:first-child {
            display: block !important;
            flex: unset !important;
            position: relative;
            z-index: 10;
            text-align: center;
            padding: 0 !important;
          }
          /* Capsule area — absolute background, fully behind text */
          .hero-capsule-area {
            position: absolute !important;
            inset: 0;
            min-height: unset !important;
            display: flex !important;
            align-items: center;
            justify-content: center;
            z-index: 1 !important;
            opacity: 0.65;
            pointer-events: none;
            isolation: isolate;
          }
          .hero-heading {
            font-size: clamp(26px, 8vw, 38px);
            letter-spacing: -0.3px;
            margin-bottom: 24px;
          }
          .hero-desc {
            font-size: clamp(13px, 4vw, 16px);
            max-width: 100%;
            margin-bottom: 44px;
            line-height: 1.85;
          }
          .hero-badge {
            font-size: 9px;
            padding: 5px 12px;
            letter-spacing: 1px;
          }
          .hero-badge-row {
            justify-content: center !important;
            gap: 6px !important;
            margin-bottom: 32px !important;
          }
          .hero-btn-primary, .hero-btn-secondary {
            padding: 15px 22px;
            font-size: 12px;
            letter-spacing: 1px;
            width: 100%;
            box-sizing: border-box;
          }
          .hero-btn-row {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 14px !important;
            justify-content: unset !important;
          }
          .hero-orbit-1 { width: 220px; height: 220px; }
          .hero-orbit-2 { width: 280px; height: 280px; }
          .hero-capsule-glow { width: 160px; height: 160px; }
          /* Hide absolute scroll indicator on mobile */
          .hero-scroll-indicator-abs { display: none !important; }
          /* Show inline scroll indicator below buttons on mobile */
          .hero-scroll-mobile { display: block !important; }
        }
      `}</style>

      {/* Background Image */}
      <div style={{
        position: "absolute",
        inset: 0,
        backgroundImage: "url('/hero-bg.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        animation: animPhase >= 1 ? "heroBgZoom 8s ease-out forwards" : "none",
        transform: "scale(1.1)",
      }} />

      {/* Dark overlay */}
      <div style={{
        position: "absolute",
        inset: 0,
        background: "linear-gradient(135deg, rgba(2,44,34,0.9) 0%, rgba(0, 0, 0, 0.78) 30%, rgba(15,23,42,0.85) 100%)",
      }} />

      {/* Mesh gradient */}
      <div style={{
        position: "absolute",
        inset: 0,
        background: "radial-gradient(ellipse at 20% 50%, rgba(16,185,129,0.1) 0%, transparent 60%), radial-gradient(ellipse at 80% 30%, rgba(59,130,246,0.08) 0%, transparent 50%)",
        pointerEvents: "none",
      }} />

      {/* Content Grid */}
      <div className="hero-grid">
        {/* Left - Text Content */}
        <div style={{ textAlign: "left" }}>

          {/* ── Badges (label) — stagger item 1 ── */}
          <div className="hero-badge-row" style={{
            display: "flex",
            gap: 10,
            marginBottom: 20,
            flexWrap: "wrap",
            animation: animPhase >= 2 ? "heroBadgePop 0.6s 0.05s cubic-bezier(0.16, 1, 0.3, 1) both" : "none",
          }}>
            {[
              { text: "THIRD PARTY MANUFACTURING", color: "#a7f3d0" },
              { text: "PCD FRANCHISE",             color: "#bfdbfe" },
              { text: "GLOBAL QUALITY",             color: "#fcd34d" },
            ].map(badge => (
              <span key={badge.text} className="hero-badge" style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.15)",
                color: badge.color,
                borderRadius: 30,
                fontWeight: 800,
                textTransform: "uppercase",
                backdropFilter: "blur(8px)",
              }}>{badge.text}</span>
            ))}
          </div>

          {/* ── Heading — stagger item 2 ── */}
          <h1 className="hero-heading" style={{
            animation: animPhase >= 2
              ? "heroContentSlide 0.75s 0.15s cubic-bezier(0.16, 1, 0.3, 1) both"
              : "none",
          }}>
            {/* Premium Pharma<br />
            Solutions for Human,<br />
            Veterinary, and Feed<br />
            Health. */}
            Quick Global<br />
            Lifesciences<br />
          </h1>

          {/* ── Description — stagger item 3 ── */}
          <p className="hero-desc" style={{
            animation: animPhase >= 2
              ? "heroDescFade 0.7s 0.3s cubic-bezier(0.16, 1, 0.3, 1) both"
              : "none",
          }}>
            Quick Global Lifesciences delivers compliant, research-focused, and
            scalable pharmaceutical portfolios with robust quality controls from
            development to dispatch.
          </p>

          {/* ── Buttons — stagger item 4 ── */}
          <div className="hero-btn-row" style={{
            display: "flex",
            gap: 16,
            flexWrap: "wrap",
            animation: animPhase >= 2
              ? "heroButtonSlide 0.7s 0.45s cubic-bezier(0.16, 1, 0.3, 1) both"
              : "none",
          }}>
            <button
              className="hero-revamped-btn hero-btn-primary"
              onClick={() => navigate("/products")}
              onMouseEnter={e => {
                e.currentTarget.style.transform = "translateY(-3px)";
                e.currentTarget.style.boxShadow = "0 8px 30px rgba(220,108,76,0.5)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 4px 20px rgba(220,108,76,0.35)";
              }}
            >
              VIEW MEDICINE PORTFOLIO
            </button>
            <button
              className="hero-revamped-btn hero-btn-secondary"
              onClick={() => onNavClick && onNavClick("Contact Us")}
              onMouseEnter={e => {
                e.currentTarget.style.transform = "translateY(-3px)";
                e.currentTarget.style.background = "#fff";
                e.currentTarget.style.color = "#000";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.background = "#000";
                e.currentTarget.style.color = "#fff";
              }}
            >
              REQUEST CORPORATE PROFILE
            </button>
          </div>

          {/* Scroll indicator — mobile only */}
          <div className="hero-scroll-mobile" style={{
            display: "none",
            textAlign: "center",
            color: "rgba(255,255,255,0.45)",
            fontSize: 12,
            marginTop: 28,
            letterSpacing: 1,
            animation: animPhase >= 2 ? "bounce 2s 0.6s infinite" : "none",
            opacity: animPhase >= 2 ? 1 : 0,
            transition: "opacity 0.5s ease 0.6s",
          }}>
            ↓ scroll to explore
          </div>
        </div>

        {/* Right - Animated Capsule Area */}
        <div className="hero-capsule-area">
          {/* Orbit ring 1 */}
          <div className="hero-orbit-1" style={{
            position: "absolute",
            borderRadius: "50%",
            border: "1px solid rgba(16,185,129,0.15)",
            animation: "capsuleOrbitRing 20s linear infinite",
            opacity: animPhase >= 1 ? 0.6 : 0,
            transition: "opacity 1s ease",
          }}>
            <div style={{
              position: "absolute",
              top: -5,
              left: "50%",
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: "#10b981",
              boxShadow: "0 0 12px #10b981, 0 0 24px rgba(16,185,129,0.4)",
            }} />
          </div>

          {/* Orbit ring 2 */}
          <div className="hero-orbit-2" style={{
            position: "absolute",
            borderRadius: "50%",
            border: "1px dashed rgba(59,130,246,0.1)",
            animation: "capsuleOrbitRing 30s linear infinite reverse",
            opacity: animPhase >= 1 ? 0.4 : 0,
            transition: "opacity 1.5s ease 0.3s",
          }}>
            <div style={{
              position: "absolute",
              bottom: -4,
              right: "30%",
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: "#3b82f6",
              boxShadow: "0 0 10px #3b82f6, 0 0 20px rgba(59,130,246,0.4)",
            }} />
          </div>

          {/* Capsule glow background */}
          <div className="hero-capsule-glow" style={{
            position: "absolute",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(16,185,129,0.25) 0%, rgba(59,130,246,0.1) 40%, transparent 70%)",
            filter: "blur(50px)",
            opacity: animPhase >= 1 ? 1 : 0,
            transition: "opacity 1s ease",
          }} />

          {/* Floating particles */}
          {[...Array(10)].map((_, i) => (
            <div key={i} style={{
              position: "absolute",
              width: 2 + (i % 4) * 2,
              height: 2 + (i % 4) * 2,
              borderRadius: "50%",
              background: i % 3 === 0 ? "#10b981" : i % 3 === 1 ? "#3b82f6" : "#86efac",
              opacity: animPhase >= 1 ? 0.7 : 0,
              top: `${15 + Math.sin(i * 0.7) * 35}%`,
              left: `${15 + Math.cos(i * 0.7) * 35}%`,
              animation: `particleDrift ${3 + i * 0.3}s ${i * 0.4}s ease-in-out infinite`,
              transition: "opacity 1s ease",
            }} />
          ))}

          {/* MAIN CAPSULE */}
          <div style={{
            position: "relative",
            zIndex: 5,
            animation: animPhase >= 1
              ? animPhase >= 2
                ? "capsuleFloat 6s ease-in-out infinite, capsuleGlow 4s ease-in-out infinite"
                : "capsuleEntrance 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards"
              : "none",
            opacity: animPhase >= 1 ? 1 : 0,
          }}>
            <CapsuleSVG size={capsuleSize} />
          </div>

          {/* Small floating capsules */}
          <div style={{
            position: "absolute",
            top: "10%",
            right: "8%",
            opacity: animPhase >= 2 ? 0.6 : 0,
            transition: "opacity 1s ease 0.5s",
            animation: animPhase >= 2 ? "miniCapsuleFloat1 3.5s ease-in-out infinite" : "none",
          }}>
            <CapsuleSVG size={60} />
          </div>

          <div style={{
            position: "absolute",
            bottom: "15%",
            left: "3%",
            opacity: animPhase >= 2 ? 0.4 : 0,
            transition: "opacity 1s ease 0.8s",
            animation: animPhase >= 2 ? "miniCapsuleFloat2 4s 0.5s ease-in-out infinite" : "none",
          }}>
            <CapsuleSVG size={42} />
          </div>

          <div style={{
            position: "absolute",
            top: "60%",
            right: "3%",
            opacity: animPhase >= 2 ? 0.3 : 0,
            transition: "opacity 1s ease 1s",
            animation: animPhase >= 2 ? "miniCapsuleFloat3 3s 1s ease-in-out infinite" : "none",
          }}>
            <CapsuleSVG size={35} />
          </div>
        </div>
      </div>

      {/* Bottom scroll indicator — desktop & tablet only */}
      <div className="hero-scroll-indicator-abs" style={{
        position: "absolute",
        bottom: 28,
        left: "50%",
        transform: "translateX(-50%)",
        textAlign: "center",
        color: "rgba(255,255,255,0.4)",
        fontSize: 12,
        animation: "bounce 2s infinite",
        opacity: animPhase >= 2 ? 1 : 0,
        transition: "opacity 0.5s ease 1s",
      }}>
        ↓ scroll to explore
      </div>
    </section>
  );
}
