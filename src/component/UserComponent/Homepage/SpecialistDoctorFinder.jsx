import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Star,
  Check,
  Brain,
  Eye,
  Heart,
  Bone,
  Baby,
  Smile,
  Activity,
  Stethoscope,
  Microscope,
  FlaskConical,
} from "lucide-react";
import { Link } from "react-router-dom";
import defaultImage from "../../../assets/img/defaultClinicImage.jpg";
import { useApiService } from "../../../hooks/useAuthWithAxios";

/* ─────────────────────────────────────────────
   Specialty → icon mapping
───────────────────────────────────────────── */
const SPECIALTY_ICONS = {
  Cardiologist: Heart,
  Neurologist: Brain,
  Ophthalmologist: Eye,
  Orthopedic: Bone,
  Pediatrician: Baby,
  Dentist: Smile,
  Dermatologist: Activity,
  "General Physician": Stethoscope,
  Pathologist: Microscope,
  default: FlaskConical,
};

const getSpecialtyIcon = (name = "") => {
  for (const key of Object.keys(SPECIALTY_ICONS)) {
    if (key !== "default" && name.toLowerCase().includes(key.toLowerCase())) {
      return SPECIALTY_ICONS[key];
    }
  }
  return SPECIALTY_ICONS.default;
};

/* ─────────────────────────────────────────────
   Star rating helper
───────────────────────────────────────────── */
const StarRating = ({ rating = 4.5, count = 0 }) => (
  <div className="sdf-rating">
    {[1, 2, 3, 4, 5].map((s) => (
      <Star
        key={s}
        size={14}
        className={s <= Math.round(rating) ? "sdf-star filled" : "sdf-star"}
      />
    ))}
    <span className="sdf-rating-score">{rating.toFixed(1)}</span>
    {count > 0 && <span className="sdf-rating-count">({count})</span>}
  </div>
);

/* ─────────────────────────────────────────────
   Doctor Card
───────────────────────────────────────────── */
const DoctorCard = ({ doctor, index, visible }) => {
  const specialization =
    doctor?.professional?.specialization ||
    doctor?.profesional?.specialization ||
    "Specialist";
  const yearOfExp =
    doctor?.professional?.yearOfExp || doctor?.profesional?.yearOfExp || 0;
  const name = `${doctor?.firstName ?? ""} ${doctor?.lastName ?? ""}`.trim();
  const clinic = [
    doctor?.clinicInfos?.clinicName,
    doctor?.clinicInfos?.clinicCity,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div
      className="sdf-doctor-card"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(40px)",
        transition: `opacity 0.7s ease ${index * 0.1}s, transform 0.7s ease ${index * 0.1}s`,
      }}
    >
      {/* Card Body */}
      <div className="sdf-card-body">
        {/* Top row: avatar + info */}
        <div className="sdf-card-top">
          <div className="sdf-avatar-wrap">
            <img
              src={doctor?.profileImage || defaultImage}
              alt={name}
              className="sdf-avatar-img"
              loading="lazy"
              onError={(e) => { e.target.src = defaultImage; }}
            />
            <div className="sdf-verified-dot">
              <Check size={10} color="white" strokeWidth={3} />
            </div>
          </div>
          <div className="sdf-card-info">
            <h3 className="sdf-doctor-name">{name || "Doctor"}</h3>
            <p className="sdf-doctor-spec">{specialization}</p>
            <StarRating rating={4.5} />
          </div>
        </div>

        {/* Meta: exp + location inline */}
        <div className="sdf-meta-row">
          <div className="sdf-exp-badge">
            <Clock size={12} />
            <span>{yearOfExp} {yearOfExp === 1 ? "yr" : "yrs"} exp</span>
          </div>
          {clinic && (
            <div className="sdf-location">
              <MapPin size={12} className="sdf-location-pin" />
              <span>{clinic}</span>
            </div>
          )}
        </div>

        {/* Buttons */}
        <div className="sdf-btn-row">
          <Link
            to={`/specialist/${encodeURIComponent(specialization)}/${doctor?.doctorId}`}
            state={{ doctor }}
            className="sdf-btn-book"
          >
            Book Appointment
          </Link>
          <Link
            to={`/specialist/${encodeURIComponent(specialization)}/${doctor?.doctorId}`}
            className="sdf-btn-profile"
            title="Doctor Profile"
          >
            <ArrowRight size={16} className="sdf-arrow-icon" />
          </Link>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   Specialty Card
───────────────────────────────────────────── */
const SpecialtyCard = ({ specialty, index, isSelected, onClick }) => {
  const Icon = getSpecialtyIcon(specialty.specialist);
  return (
    <div
      className={`sdf-specialty-card${isSelected ? " sdf-specialty-card--active" : ""}`}
      onClick={() => onClick(index)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick(index)}
    >
      <div className="sdf-icon-wrap">
        <Icon size={28} className="sdf-specialty-icon" />
      </div>
      <span className="sdf-specialty-label">{specialty.specialist}</span>
    </div>
  );
};

/* ─────────────────────────────────────────────
   Main Component
───────────────────────────────────────────── */
const SPECIALIST_URL = "api/public/getSpecialist";

const SpecialistDoctorsFinder = ({ isLoading, setIsLoading }) => {
  const [selectedSpecialty, setSelectedSpecialty] = useState(0);
  const [specialties, setSpecialties] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [err, setErr] = useState(null);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [cardsVisible, setCardsVisible] = useState(false);
  const carouselRef = useRef(null);
  const sectionRef = useRef(null);
  const cardsRef = useRef(null);
  const api = useApiService();

  /* Intersection Observer: header */
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setHeaderVisible(true); },
      { threshold: 0.15 }
    );
    if (sectionRef.current) obs.observe(sectionRef.current);
    return () => obs.disconnect();
  }, []);

  /* Intersection Observer: cards */
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setCardsVisible(true); },
      { threshold: 0.1 }
    );
    if (cardsRef.current) obs.observe(cardsRef.current);
    return () => obs.disconnect();
  }, []);

  /* Fetch specialists on mount */
  useEffect(() => { fetchSpecialist(); }, []);

  /* Fetch doctors when specialty changes */
  useEffect(() => {
    if (specialties.length > 0 && specialties[selectedSpecialty]) {
      fetchDoctor(specialties[selectedSpecialty].specialist);
    }
  }, [selectedSpecialty, specialties]);

  const fetchDoctor = async (specialist) => {
    if (!specialist) return;
    setIsLoading(true);
    setErr(null);
    try {
      const url = `/api/public/search?keyword=${encodeURIComponent(specialist)}`;
      const response = await api.get(url);
      setDoctors(response?.data || []);
    } catch (error) {
      console.warn("Request failed");
      setErr("Failed to load doctors. Please try again later.");
      setDoctors([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSpecialist = async () => {
    try {
      const response = await api.get(SPECIALIST_URL);
      setSpecialties(response?.data || []);
    } catch (error) {
      console.warn("Request failed");
      setErr("Failed to load specialists. Please try again later.");
    }
  };

  const CARD_W = 196;

  const scrollCarousel = useCallback((index) => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollTo({ left: CARD_W * index, behavior: "smooth" });
  }, []);

  const handleSpecialtyClick = (index) => {
    setSelectedSpecialty(index);
    scrollCarousel(index);
  };

  const handlePrev = () => {
    const next = selectedSpecialty > 0 ? selectedSpecialty - 1 : specialties.length - 1;
    setSelectedSpecialty(next);
    scrollCarousel(next);
  };

  const handleNext = () => {
    const next = selectedSpecialty < specialties.length - 1 ? selectedSpecialty + 1 : 0;
    setSelectedSpecialty(next);
    scrollCarousel(next);
  };

  return (
    <section className="sdf-section" ref={sectionRef}>
      <style>{SDF_CSS}</style>

      <div className="sdf-container">
        {/* Section Header */}
        <div className={`sdf-header${headerVisible ? " sdf-header--visible" : ""}`}>
          <div className="sdf-accent-line" />
          <h2 className="sdf-title">Find top specialist doctors here</h2>
          <p className="sdf-subtitle">
            Browse by specialty and book with the best doctors in your area
          </p>
        </div>

        {/* Specialty Carousel */}
        <div className="sdf-carousel-wrap">
          <button
            className={`sdf-nav-btn sdf-nav-btn--left${specialties.length === 0 ? " sdf-nav-btn--disabled" : ""}`}
            onClick={handlePrev}
            disabled={specialties.length === 0}
            aria-label="Previous specialty"
          >
            <ChevronLeft size={20} />
          </button>

          <div ref={carouselRef} className="sdf-carousel-track">
            {specialties.map((specialty, index) => (
              <SpecialtyCard
                key={`${specialty.specialist}-${index}`}
                specialty={specialty}
                index={index}
                isSelected={selectedSpecialty === index}
                onClick={handleSpecialtyClick}
              />
            ))}
            {specialties.length === 0 &&
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="sdf-specialty-skeleton" />
              ))}
          </div>

          <button
            className={`sdf-nav-btn sdf-nav-btn--right${specialties.length === 0 ? " sdf-nav-btn--disabled" : ""}`}
            onClick={handleNext}
            disabled={specialties.length === 0}
            aria-label="Next specialty"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Doctor Cards */}
        <div className="sdf-doctors-section" ref={cardsRef}>
          {isLoading ? (
            <div className="sdf-grid">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="sdf-card-skeleton">
                  <div className="sdf-skeleton-img" />
                  <div className="sdf-card-body">
                    <div className="sdf-skeleton-line sdf-skeleton-line--title" />
                    <div className="sdf-skeleton-line sdf-skeleton-line--sub" />
                    <div className="sdf-skeleton-line sdf-skeleton-line--short" />
                  </div>
                </div>
              ))}
            </div>
          ) : err ? (
            <div className="sdf-empty"><p>{err}</p></div>
          ) : doctors.length === 0 ? (
            <div className="sdf-empty">
              <Stethoscope size={40} className="sdf-empty-icon" />
              <p>No doctors found for this specialty.</p>
            </div>
          ) : (
            <>
              <div className="sdf-grid">
                {doctors.slice(0, 3).map((doc, index) => (
                  <DoctorCard
                    key={doc.doctorId || index}
                    doctor={doc}
                    index={index}
                    visible={cardsVisible}
                  />
                ))}
              </div>
              {doctors.length > 3 && (
                <div className="sdf-view-all-wrap">
                  <Link
                    to={`/specialist/${encodeURIComponent(specialties[selectedSpecialty]?.specialist)}`}
                    state={{ doctors }}
                    className="sdf-view-all-btn"
                  >
                    View All {doctors.length} Doctors
                    <ArrowRight size={18} />
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
};

const SDF_CSS = `
.sdf-section {
  background: #fafaf9;
  padding: 50px 0;
}
.sdf-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px;
}
.sdf-header {
  text-align: center;
  opacity: 0;
  transform: translateY(32px);
  transition: opacity 0.7s ease, transform 0.7s ease;
}
.sdf-header--visible {
  opacity: 1;
  transform: translateY(0);
}
.sdf-accent-line {
  width: 40px;
  height: 3px;
  background: linear-gradient(90deg, #14b8a6, transparent);
  margin: 0 auto 20px;
  border-radius: 2px;
}
.sdf-title {
  font-size: 40px;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.02em;
  margin: 0 0 12px;
  line-height: 1.15;
}
.sdf-subtitle {
  font-size: 16px;
  color: #64748b;
  margin: 0;
  line-height: 1.6;
}
.sdf-carousel-wrap {
  position: relative;
  margin-top: 48px;
  display: flex;
  align-items: center;
}
.sdf-carousel-track {
  display: flex;
  gap: 16px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  -ms-overflow-style: none;
  padding-bottom: 16px;
  padding-left: 8px;
  padding-right: 8px;
  flex: 1;
}
.sdf-carousel-track::-webkit-scrollbar { display: none; }
.sdf-specialty-card {
  min-width: 180px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 20px;
  padding: 24px 16px;
  text-align: center;
  scroll-snap-align: start;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  flex-shrink: 0;
  outline: none;
}
.sdf-specialty-card:hover {
  transform: translateY(-6px);
  border-color: rgba(20,184,166,0.3);
  box-shadow: 0 16px 40px rgba(20,184,166,0.08);
}
.sdf-specialty-card:hover .sdf-icon-wrap {
  background: #14b8a6;
  transform: scale(1.1) rotate(5deg);
}
.sdf-specialty-card:hover .sdf-specialty-icon { color: white; }
.sdf-specialty-card--active {
  background: linear-gradient(135deg, #0f172a, #1e293b);
  border-color: transparent;
}
.sdf-specialty-card--active .sdf-icon-wrap { background: rgba(255,255,255,0.1); }
.sdf-specialty-card--active .sdf-specialty-icon { color: white; }
.sdf-specialty-card--active .sdf-specialty-label { color: white; }
.sdf-icon-wrap {
  width: 56px;
  height: 56px;
  background: #f0fdfa;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}
.sdf-specialty-icon { color: #14b8a6; transition: color 0.3s ease; }
.sdf-specialty-label {
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  line-height: 1.3;
  transition: color 0.3s ease;
}
.sdf-nav-btn {
  width: 48px;
  height: 48px;
  min-width: 48px;
  border-radius: 50%;
  background: white;
  border: 1px solid #e2e8f0;
  box-shadow: 0 4px 20px rgba(0,0,0,0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #334155;
  transition: all 0.3s ease;
  z-index: 2;
}
.sdf-nav-btn--left { margin-right: 12px; }
.sdf-nav-btn--right { margin-left: 12px; }
.sdf-nav-btn:hover {
  background: #0f172a;
  color: white;
  border-color: #0f172a;
  transform: scale(1.1);
}
.sdf-nav-btn--disabled { opacity: 0.3; pointer-events: none; }
.sdf-specialty-skeleton {
  min-width: 180px;
  height: 134px;
  background: linear-gradient(90deg, #f0f4f8 25%, #e8edf2 50%, #f0f4f8 75%);
  background-size: 400% 100%;
  animation: sdf-shimmer 1.4s ease infinite;
  border-radius: 20px;
  flex-shrink: 0;
}
.sdf-doctors-section { margin-top: 48px; }
.sdf-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}
@media (max-width: 1024px) { .sdf-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 640px) {
  .sdf-grid { grid-template-columns: 1fr; }
  .sdf-title { font-size: 28px; }
}
.sdf-doctor-card {
  background: white;
  border-radius: 20px;
  border: 1px solid rgba(226,232,240,0.6);
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0,0,0,0.04);
  transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
}
.sdf-doctor-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 20px 50px rgba(0,0,0,0.08);
  border-color: rgba(20,184,166,0.3);
}
.sdf-doctor-card:hover .sdf-arrow-icon { transform: translateX(3px); }
/* Compact card body */
.sdf-card-body { padding: 16px; }
/* Top row: avatar + info side by side */
.sdf-card-top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
.sdf-avatar-wrap {
  position: relative;
  flex-shrink: 0;
}
.sdf-avatar-img {
  width: 60px;
  height: 60px;
  border-radius: 16px;
  object-fit: cover;
  border: 2px solid #f0fdfa;
}
.sdf-verified-dot {
  position: absolute;
  bottom: -3px;
  right: -3px;
  width: 18px;
  height: 18px;
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid white;
  box-shadow: 0 2px 6px rgba(20,184,166,0.35);
  animation: sdf-popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.3s both;
}
.sdf-card-info { flex: 1; min-width: 0; }
.sdf-doctor-name {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sdf-doctor-spec {
  font-size: 12px;
  color: #64748b;
  margin: 0 0 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* Meta row: exp + location inline */
.sdf-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.sdf-exp-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #f0fdfa;
  color: #0f766e;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 500;
}
.sdf-location {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.sdf-location-pin { color: #f87171; flex-shrink: 0; }
.sdf-location span {
  font-size: 12px;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sdf-rating {
  display: flex;
  align-items: center;
  gap: 3px;
  margin-top: 2px;
}
.sdf-star { color: #e2e8f0; }
.sdf-star.filled { color: #fbbf24; fill: #fbbf24; }
.sdf-rating-score { font-size: 12px; font-weight: 600; color: #0f172a; margin-left: 3px; }
.sdf-rating-count { font-size: 11px; color: #94a3b8; }
.sdf-btn-row { display: flex; gap: 8px; }
.sdf-btn-book {
  flex: 1;
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  color: white;
  border: none;
  border-radius: 12px;
  padding: 10px;
  font-size: 13px;
  font-weight: 600;
  text-align: center;
  text-decoration: none;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  cursor: pointer;
}
.sdf-btn-book::before {
  content: '';
  position: absolute;
  top: 0; left: -100%;
  width: 100%; height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent);
  transition: left 0.5s ease;
}
.sdf-btn-book:hover::before { left: 100%; }
.sdf-btn-book:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(20,184,166,0.3);
  color: white;
}
.sdf-btn-book:active { transform: scale(0.97); }
.sdf-btn-profile {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  background: transparent;
  border: 1px solid #e2e8f0;
  color: #475569;
  border-radius: 12px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  transition: all 0.3s ease;
  cursor: pointer;
}
.sdf-btn-profile:hover {
  border-color: #14b8a6;
  color: #14b8a6;
  background: rgba(20,184,166,0.05);
}
.sdf-arrow-icon { transition: transform 0.3s ease; }
.sdf-view-all-wrap { text-align: center; margin-top: 40px; }
.sdf-view-all-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 14px 32px;
  background: linear-gradient(135deg, #0f172a, #1e293b);
  color: white;
  border-radius: 16px;
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.3s ease;
  box-shadow: 0 4px 20px rgba(15,23,42,0.15);
}
.sdf-view-all-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 30px rgba(15,23,42,0.25);
  color: white;
}
.sdf-view-all-btn svg { transition: transform 0.3s ease; }
.sdf-view-all-btn:hover svg { transform: translateX(4px); }
.sdf-empty {
  text-align: center;
  padding: 64px 0;
  color: #94a3b8;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  font-size: 15px;
}
.sdf-empty-icon { color: #cbd5e1; }
.sdf-card-skeleton {
  background: white;
  border-radius: 24px;
  border: 1px solid rgba(226,232,240,0.6);
  overflow: hidden;
}
.sdf-skeleton-img {
  height: 200px;
  background: linear-gradient(90deg, #f0f4f8 25%, #e8edf2 50%, #f0f4f8 75%);
  background-size: 400% 100%;
  animation: sdf-shimmer 1.4s ease infinite;
}
.sdf-skeleton-line {
  height: 14px;
  border-radius: 8px;
  margin-bottom: 12px;
  background: linear-gradient(90deg, #f0f4f8 25%, #e8edf2 50%, #f0f4f8 75%);
  background-size: 400% 100%;
  animation: sdf-shimmer 1.4s ease infinite;
}
.sdf-skeleton-line--title { width: 70%; height: 18px; }
.sdf-skeleton-line--sub { width: 50%; }
.sdf-skeleton-line--short { width: 40%; }
@keyframes sdf-shimmer {
  0%   { background-position: 100% 0; }
  100% { background-position: -100% 0; }
}
@keyframes sdf-popIn {
  0%   { transform: scale(0); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
`;

export default SpecialistDoctorsFinder;
