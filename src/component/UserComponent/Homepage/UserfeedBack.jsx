import React, { useState, useEffect, useRef, useCallback } from "react";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";
import image1 from "../../../assets/img/feedback4.png";
import image2 from "../../../assets/img/feedback2.png";
import image3 from "../../../assets/img/feedback3.png";

/* ── review data ──────────────────────────────────────────── */
const REVIEWS = [
  {
    id: 0,
    name: "Sara Tylor",
    rating: 4.5,
    text: "Using HeyDoctor was a wonderful experience for me. It has a simple and efficient user interface and I was able to easily book an appointment at the office I wanted at the time I wanted. Also, getting a booking confirmation and reminder before my appointment helped me to always be on time at the office.",
    image: image1,
    avatarColor: "#14b8a6",
  },
  {
    id: 1,
    name: "James Carter",
    rating: 5.0,
    text: "HeyDoctor completely changed how I manage my family's health appointments. The search filters are spot-on, and finding a verified specialist nearby has never been easier. I've recommended it to all my colleagues!",
    image: image2,
    avatarColor: "#6366f1",
  },
  {
    id: 2,
    name: "Priya Nair",
    rating: 4.5,
    text: "I was skeptical at first, but HeyDoctor exceeded every expectation. Booking is seamless, the doctors listed are highly qualified, and the reminders kept me organized. This is the future of healthcare access.",
    image: image3,
    avatarColor: "#f59e0b",
  },
];

/* ── avatar stack colours ─────────────────────────────────── */
const AVATAR_COLORS = ["#14b8a6", "#6366f1", "#f59e0b", "#f43f5e"];

/* ── star helper ──────────────────────────────────────────── */
const Stars = ({ rating }) => (
  <span className="ufb-rating-pill">
    <Star size={16} className="ufb-star" />
    <span className="ufb-rating-score">{rating.toFixed(1)}</span>
  </span>
);

/* ── main component ───────────────────────────────────────── */
export default function UserfeedBack() {
  const [current, setCurrent] = useState(0);
  const [fading, setFading] = useState(false);
  const [leftVisible, setLeftVisible] = useState(false);
  const [rightVisible, setRightVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const sectionRef = useRef(null);
  const timerRef = useRef(null);

  /* scroll reveal */
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setLeftVisible(true);
          setTimeout(() => setRightVisible(true), 200);
        }
      },
      { threshold: 0.1 }
    );
    if (sectionRef.current) obs.observe(sectionRef.current);
    return () => obs.disconnect();
  }, []);

  /* cross-fade transition helper */
  const goTo = useCallback((idx) => {
    setFading(true);
    setTimeout(() => {
      setCurrent(idx);
      setFading(false);
    }, 300);
  }, []);

  const next = useCallback(() => goTo((current + 1) % REVIEWS.length), [current, goTo]);
  const prev = useCallback(() => goTo((current - 1 + REVIEWS.length) % REVIEWS.length), [current, goTo]);

  /* auto-play */
  useEffect(() => {
    if (paused) return;
    timerRef.current = setInterval(next, 5000);
    return () => clearInterval(timerRef.current);
  }, [paused, next]);

  const review = REVIEWS[current];

  return (
    <section
      className="ufb-section"
      ref={sectionRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <style>{CSS}</style>

      <div className="ufb-container">
        {/* ── Left Column ── */}
        <div
          className="ufb-left"
          style={{
            opacity: leftVisible ? 1 : 0,
            transform: leftVisible ? "translateX(0)" : "translateX(-30px)",
            transition: "opacity 0.8s ease, transform 0.8s ease",
          }}
        >
          {/* Header */}
          <h2 className="ufb-heading">
            What Users Say About{" "}
            <span className="ufb-heading-accent">HeyDoctor</span>
          </h2>

          {/* Review Card */}
          <div className="ufb-card">
            {/* Decorative quote */}
            <span className="ufb-big-quote" aria-hidden="true">&ldquo;</span>

            {/* Reviewer info */}
            <div className="ufb-reviewer">
              <div
                className="ufb-avatar"
                style={{ background: review.avatarColor }}
              >
                {review.name.charAt(0)}
              </div>
              <div className="ufb-reviewer-info">
                <span className="ufb-reviewer-name">{review.name}</span>
                <Stars rating={review.rating} />
              </div>
            </div>

            {/* Review text */}
            <p
              className="ufb-review-text"
              style={{
                opacity: fading ? 0 : 1,
                transition: "opacity 0.3s ease",
              }}
            >
              &ldquo;{review.text}&rdquo;
            </p>

            {/* Nav buttons */}
            <div className="ufb-nav">
              <button className="ufb-nav-btn" onClick={prev} aria-label="Previous">
                <ChevronLeft size={18} />
              </button>
              <button className="ufb-nav-btn" onClick={next} aria-label="Next">
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Dots */}
            <div className="ufb-dots">
              {REVIEWS.map((_, i) => (
                <button
                  key={i}
                  className={`ufb-dot${i === current ? " ufb-dot--active" : ""}`}
                  onClick={() => goTo(i)}
                  aria-label={`Go to review ${i + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Trust badge */}
          <div className="ufb-trust">
            <div className="ufb-avatar-stack">
              {AVATAR_COLORS.map((color, i) => (
                <div
                  key={i}
                  className="ufb-stack-avatar"
                  style={{ background: color, marginLeft: i === 0 ? 0 : -10 }}
                />
              ))}
              <div className="ufb-stack-count">
                <span className="ufb-stack-num">+500</span>
                <span className="ufb-stack-sub">User reviews</span>
              </div>
            </div>
            <a href="#" className="ufb-see-all">See all reviews →</a>
          </div>
        </div>

        {/* ── Right Column — Person Image ── */}
        <div
          className="ufb-right"
          style={{
            opacity: rightVisible ? 1 : 0,
            transform: rightVisible ? "translateX(0)" : "translateX(30px)",
            transition: "opacity 0.8s ease 0.2s, transform 0.8s ease 0.2s",
          }}
        >
          <div className="ufb-image-wrap">
            {REVIEWS.map((r, i) => (
              <img
                key={r.id}
                src={r.image}
                alt={r.name}
                className="ufb-person-img"
                style={{
                  opacity: i === current && !fading ? 1 : 0,
                  transition: "opacity 0.5s cubic-bezier(0.16,1,0.3,1)",
                  position: i === 0 ? "relative" : "absolute",
                  inset: 0,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── scoped CSS ───────────────────────────────────────────── */
const CSS = `
/* Section */
.ufb-section {
  background: linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%);
  padding: 100px 0;
  position: relative;
  overflow: hidden;
}
.ufb-section::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(20,184,166,0.4), transparent);
}

/* Container */
.ufb-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px;
  display: grid;
  grid-template-columns: 60% 40%;
  gap: 60px;
  align-items: center;
}
@media (max-width: 900px) {
  .ufb-container { grid-template-columns: 1fr; gap: 40px; }
  .ufb-right { display: none; }
}

/* Heading */
.ufb-heading {
  font-size: 36px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 28px;
  line-height: 1.2;
  letter-spacing: -0.01em;
}
.ufb-heading-accent { color: #14b8a6; }

/* Card */
.ufb-card {
  background: white;
  border-radius: 28px;
  padding: 40px;
  box-shadow: 0 4px 30px rgba(0,0,0,0.04);
  border: 1px solid rgba(226,232,240,0.6);
  position: relative;
  overflow: hidden;
}
.ufb-big-quote {
  position: absolute;
  top: 20px; left: 30px;
  font-size: 120px;
  color: rgba(20,184,166,0.06);
  font-family: Georgia, serif;
  line-height: 1;
  pointer-events: none;
  user-select: none;
}

/* Reviewer info */
.ufb-reviewer {
  display: flex;
  align-items: center;
  gap: 12px;
  position: relative;
  z-index: 1;
}
.ufb-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 2px solid #14b8a6;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 18px;
  color: white;
  flex-shrink: 0;
}
.ufb-reviewer-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ufb-reviewer-name {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}
.ufb-rating-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #fef3c7;
  padding: 2px 8px;
  border-radius: 20px;
}
.ufb-star { color: #fbbf24; fill: #fbbf24; }
.ufb-rating-score {
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}

/* Review text */
.ufb-review-text {
  margin-top: 20px;
  font-size: 16px;
  color: #475569;
  line-height: 1.8;
  font-style: italic;
  position: relative;
  z-index: 1;
}

/* Nav buttons */
.ufb-nav {
  position: absolute;
  bottom: 24px;
  right: 24px;
  display: flex;
  gap: 8px;
}
.ufb-nav-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #f1f5f9;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #475569;
  cursor: pointer;
  transition: all 0.3s ease;
}
.ufb-nav-btn:hover {
  background: #0f172a;
  color: white;
  transform: scale(1.1);
}
.ufb-nav-btn:active { transform: scale(0.95); }

/* Dots */
.ufb-dots {
  display: flex;
  gap: 6px;
  margin-top: 32px;
}
.ufb-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #e2e8f0;
  border: none;
  cursor: pointer;
  transition: all 0.3s ease;
  padding: 0;
}
.ufb-dot--active {
  background: #14b8a6;
  width: 24px;
  border-radius: 4px;
}

/* Trust badge */
.ufb-trust {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  background: white;
  border-radius: 50px;
  padding: 12px 20px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.04);
  margin-top: 24px;
  flex-wrap: wrap;
}
.ufb-avatar-stack {
  display: flex;
  align-items: center;
}
.ufb-stack-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 2px solid white;
  flex-shrink: 0;
}
.ufb-stack-count {
  display: flex;
  flex-direction: column;
  margin-left: 8px;
  line-height: 1.2;
}
.ufb-stack-num {
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}
.ufb-stack-sub {
  font-size: 12px;
  color: #94a3b8;
}
.ufb-see-all {
  font-size: 13px;
  font-weight: 600;
  color: #14b8a6;
  text-decoration: none;
  margin-left: 4px;
  position: relative;
  transition: all 0.3s ease;
}
.ufb-see-all::after {
  content: '';
  position: absolute;
  bottom: -1px; left: 0;
  width: 100%;
  height: 1.5px;
  background: #14b8a6;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.3s ease;
}
.ufb-see-all:hover::after { transform: scaleX(1); }

/* Right image column */
.ufb-right {
  position: relative;
  height: 500px;
  display: flex;
  align-items: flex-end;
}
.ufb-image-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  animation: ufb-float 6s ease-in-out infinite;
}
.ufb-person-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: bottom;
  -webkit-mask-image: linear-gradient(to bottom, black 70%, transparent 100%);
  mask-image: linear-gradient(to bottom, black 70%, transparent 100%);
}

@keyframes ufb-float {
  0%, 100% { transform: translateY(0px); }
  50%       { transform: translateY(-14px); }
}

/* Mobile */
@media (max-width: 640px) {
  .ufb-section { padding: 60px 0; }
  .ufb-card { padding: 24px; }
  .ufb-heading { font-size: 26px; }
  .ufb-review-text { font-size: 15px; }
  .ufb-trust { padding: 10px 14px; gap: 8px; }
}
`;
