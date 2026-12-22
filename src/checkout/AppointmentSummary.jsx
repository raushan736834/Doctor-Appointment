import {
  Stethoscope,
  Calendar,
  Clock,
  Edit3,
  GraduationCap,
  Building2,
  ShieldCheck,
  CreditCard,
} from "lucide-react";
import { Link } from "react-router-dom";
import defaultImage from "../assets/img/defaultClinicImage.jpg";

export default function AppointmentSummary({ formatDate, date, time, specialization, id, doctorData }) {
  return (
    <>
      <div className="co-left-col space-y-6">
        <div className="co-summary-card">
          {/* Header */}
          <div className="co-summary-header">
            <div className="co-sh-icon-wrap">
              <Stethoscope className="w-6 h-6 text-white" />
            </div>
            <div className="co-sh-text">
              <h1 className="co-sh-title">Appointment Summary</h1>
              <p className="co-sh-subtitle">Review your booking details</p>
            </div>
          </div>

          {/* Content */}
          <div className="co-summary-body">
            {/* Date & Time Card */}
            <div className="co-date-card co-inner-card" style={{ animationDelay: "0.1s" }}>
              <div className="co-date-icon">
                <Calendar className="w-5 h-5 text-blue-600" />
              </div>
              <div className="co-date-info">
                <div className="co-di-label">Appointment Date & Time</div>
                <div className="co-di-val">{formatDate(date)}</div>
                <div className="co-di-time">
                  <Clock className="w-3.5 h-3.5" />
                  {time}
                </div>
              </div>
              <Link to={"/specialist/" + specialization + "/" + id} className="co-edit-btn">
                <Edit3 className="w-4 h-4" />
              </Link>
            </div>

            {/* Doctor Info Card */}
            <div className="co-doc-card co-inner-card" style={{ animationDelay: "0.2s" }}>
              <img
                src={defaultImage || doctorData.profilePhoto}
                alt={doctorData.doctorName}
                className="co-doc-img"
                onError={(e) => {
                  e.target.style.display = "none";
                  e.target.nextElementSibling.style.display = "flex";
                }}
              />
              <div className="co-doc-details">
                <div className="co-doc-name">{doctorData?.firstName + " " + doctorData?.lastName}</div>
                <div className="co-doc-spec">{specialization}</div>
                <div className="co-doc-tags">
                  {doctorData?.doctorEducation?.map((qual, index) => (
                    <div key={index} className="co-doc-tag">
                      <GraduationCap className="w-3.5 h-3.5" />
                      {qual.degreeName}
                    </div>
                  ))}
                  <div className="co-doc-tag exp">
                    <Clock className="w-3.5 h-3.5" />
                    {doctorData?.professional?.yearOfExp} + years
                  </div>
                </div>
              </div>
            </div>

            {/* Clinic Location Card */}
            <div className="co-clinic-card co-inner-card" style={{ animationDelay: "0.3s" }}>
              <div className="co-clinic-icon">
                <Building2 className="w-5 h-5 text-green-600" />
              </div>
              <div className="co-clinic-info">
                <div className="co-ci-label">Clinic Location</div>
                <div className="co-ci-name">{doctorData?.clinicInfos?.clinicName}</div>
                <div className="co-ci-addr">
                  {doctorData?.clinicInfos?.clinicAddress}, {doctorData?.clinicInfos?.clinicCity}
                </div>
                <div className="co-ci-verified">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified Location</span>
                </div>
              </div>
            </div>

            {/* Consultation Fee Card */}
            <div className="co-fee-card co-inner-card" style={{ animationDelay: "0.4s" }}>
              <div className="co-fee-left">
                <div className="co-fee-icon">
                  <CreditCard className="w-5 h-5 text-teal-700" />
                </div>
                <span className="co-fee-label">Consultation Fee</span>
              </div>
              <div className="co-fee-val">
                <span className="co-fee-currency">₹</span>
                {doctorData?.professional?.consultationFees || "500"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
