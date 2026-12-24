import { experience } from "./experience";
import { MapPin, Star, Award, Stethoscope, Building2, CheckCircle, MessageCircle } from "lucide-react";
import defaultImage from "../../assets/img/defaultClinicImage.jpg";

export default function DoctorOverview({
  availability,
  doctor,
  averageRating,
  reviews,
  formatLocation,
  suspended,
}) {
  return (
    <div className="dp-header-card">
      {/* Left Column: Image Area */}
      <div className="dp-left">
        <div className="dp-image-wrap">
          {/* Status Indicator */}
          {availability.length > 0 && (
            <div className="dp-status">
              <div className="dp-status-dot"></div>
              Available Today
            </div>
          )}

          <img
            src={defaultImage}
            alt={doctor?.firstName}
            className="dp-image"
            onError={(e) => {
              e.target.style.display = "none";
              e.target.nextElementSibling.style.display = "flex";
            }}
          />
          <div
            className="w-full h-full bg-gradient-to-br from-teal-400 to-teal-600 hidden items-center justify-center text-white font-bold text-5xl rounded-3xl"
            style={{ display: !defaultImage ? "flex" : "none", position: "absolute", top: 0, left: 0 }}
          >
            {doctor?.firstName?.charAt(0) || "D"}
          </div>

          <div className="dp-verified">
            <CheckCircle className="w-5 h-5 text-white" strokeWidth={3} />
          </div>
        </div>
      </div>

      {/* Right Column: Info Area */}
      <div className="dp-right">
        <div>
          <h1 className="dp-name">
            Dr. {doctor?.firstName} {doctor?.lastName}
          </h1>
          <p className="dp-specialty mt-2">
            <Stethoscope className="w-5 h-5" />
            {doctor?.professional?.specialization || "General Practice"}
          </p>
        </div>

        {/* Rating Row */}
        <div className="dp-rating-row">
          <div className="dp-stars">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-5 h-5 dp-star ${star > Math.round(averageRating || 5) ? "empty" : ""}`}
              />
            ))}
          </div>
          <span className="dp-score">{averageRating || "5.0"}</span>
          <span className="dp-reviews">({reviews.length} reviews)</span>
        </div>

        {/* Meta Info Row */}
        <div className="dp-meta-row">
          <div className="dp-meta-item">
            <Award className="w-5 h-5 dp-meta-icon" />
            <span>Experience · {experience(doctor?.professional?.yearOfExp)}</span>
          </div>
          {doctor?.clinicInfos?.clinicName && (
            <div className="dp-meta-item">
              <Building2 className="w-5 h-5 dp-meta-icon" />
              <span>{doctor?.clinicInfos?.clinicName}</span>
            </div>
          )}
          {formatLocation(doctor) && (
            <div className="dp-meta-item">
              <MapPin className="w-5 h-5 dp-meta-icon" />
              <span>{formatLocation(doctor)}</span>
            </div>
          )}
        </div>

        {/* Consultation Fee */}
        <div>
          <div className="dp-fee-box">
            <span className="dp-fee-price">₹{doctor?.professional?.consultationFees || "500"}</span>
            <span className="dp-fee-label">consultation fee</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="dp-actions">
          <button
            disabled={suspended}
            className="dp-btn-primary"
            onClick={() => document.getElementById("booking-section")?.scrollIntoView({ behavior: "smooth" })}
          >
            Book Appointment
          </button>
          {(doctor?.clinicInfos?.clinicPhone?.trim() || doctor?.clinicInfos?.clinicEmail?.trim()) && (
            <a className="dp-btn-secondary" href="#clinic-info">
              <MessageCircle className="w-5 h-5" /> Contact clinic
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
