import { Check, Calendar, Clock, User, MapPin, CheckCircle } from "lucide-react";
import { Link } from "react-router-dom";

export default function BookingSuccess({
  successPanelRef,
  selectedPayment,
  bookingId,
  doctorData,
  formatDate,
  date,
  time,
  reservation,
  navigate,
}) {
  return (
    <>
      <div className="co-success-panel" ref={successPanelRef}>
        {/* Success Icon */}
        <div className="co-sp-icon-wrap">
          <Check className="co-sp-icon" strokeWidth={3} />
        </div>

        {/* Title */}
        <div className="co-sp-title">
          {selectedPayment === "online" ? "Booking & Payment Confirmed" : "Booking Confirmed"}
        </div>

        <p>Booking reference {bookingId}</p>
        <div className="co-sp-msg">
          {selectedPayment === "online"
            ? "Your appointment is fully paid and confirmed."
            : `Please pay ₹${doctorData?.professional?.consultationFees || "500"} at the clinic during your visit. A reminder will be sent before your appointment.`}
        </div>

        {/* Appointment Mini-Card */}
        <div className="co-sp-mini-card">
          <div className="co-sp-row">
            <div className="co-sp-row-icon">
              <Calendar size={20} />
            </div>
            <div className="co-sp-row-content">
              <div className="co-sp-row-label">Date</div>
              <div className="co-sp-row-val">{formatDate(date)}</div>
            </div>
          </div>

          <div className="co-sp-row">
            <div className="co-sp-row-icon">
              <Clock size={20} />
            </div>
            <div className="co-sp-row-content">
              <div className="co-sp-row-label">Time</div>
              <div className="co-sp-row-val">{time}</div>
            </div>
          </div>

          <div className="co-sp-row">
            <div className="co-sp-row-icon">
              <User size={20} />
            </div>
            <div className="co-sp-row-content">
              <div className="co-sp-row-label">Doctor</div>
              <div className="co-sp-row-val">
                Dr. {doctorData?.firstName} {doctorData?.lastName}
              </div>
            </div>
          </div>

          <div className="co-sp-row">
            <div className="co-sp-row-icon">
              <MapPin size={20} />
            </div>
            <div className="co-sp-row-content">
              <div className="co-sp-row-label">Clinic</div>
              <div className="co-sp-row-val">
                {doctorData?.clinicInfos?.clinicName}, {doctorData?.clinicInfos?.clinicCity}
              </div>
            </div>
          </div>

          {/* Payment Status Badge */}
          <div className={`co-sp-badge ${selectedPayment === "online" ? "paid" : "clinic"}`}>
            {selectedPayment === "online" ? (
              <>
                <CheckCircle size={16} /> Paid Online — ₹{doctorData?.professional?.consultationFees || "500"}
              </>
            ) : (
              <>
                <Clock size={16} /> Pay at Clinic — ₹{doctorData?.professional?.consultationFees || "500"}
              </>
            )}
          </div>
        </div>

        {reservation && (
          <Link className="block py-3 font-bold underline" to="/assistant">
            Return to chat
          </Link>
        )}
        <div className="co-sp-actions">
          {/* Primary */}
          <button
            className="co-sp-btn-primary"
            onClick={() => {
              const event = {
                title: `Doctor Appointment - Dr. ${doctorData?.firstName} ${doctorData?.lastName}`,
                details: `Consultation at ${doctorData?.clinicInfos?.clinicName}`,
              };
              window.open(
                `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&details=${encodeURIComponent(event.details)}`,
                "_blank",
              );
            }}
            style={{ animationDelay: "0.7s" }}
          >
            <Calendar size={20} /> Add to Calendar
          </button>

          {/* Secondary Row */}
          <div className="co-sp-secondary-row">
            <button
              className="co-sp-btn-secondary"
              onClick={() =>
                window.open(
                  `https://maps.google.com/?q=${encodeURIComponent(
                    `${doctorData?.clinicInfos?.clinicName} ${doctorData?.clinicInfos?.clinicAddress} ${doctorData?.clinicInfos?.clinicCity}`,
                  )}`,
                  "_blank",
                )
              }
              style={{ animationDelay: "0.8s" }}
            >
              <MapPin size={18} className="co-sp-btn-icon" /> Get Directions
            </button>

            <button
              className="co-sp-btn-secondary"
              onClick={() => navigate("/booking-details")}
              style={{ animationDelay: "0.9s" }}
            >
              <CheckCircle size={18} className="co-sp-btn-icon" /> My Appointments
            </button>
          </div>

          {/* Tertiary Link */}
          <button
            className="co-sp-btn-tertiary"
            onClick={() => navigate("/")}
            style={{ animationDelay: "1s" }}
          >
            Book another appointment →
          </button>
        </div>
      </div>
    </>
  );
}
