import useDoctorBooking from "./useDoctorBooking";
import ClinicContacts from "./ClinicContacts";
import {
  MapPin,
  Calendar,
  Clock,
  Building2,
  ChevronDown,
  CalendarCheck,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";

export default function DoctorBookingPanel({ doctor, availability, formatLocation }) {
  const {
    reserving,
    suspended,
    processedAvailability,
    setIsDateDropdownOpen,
    isDateDropdownOpen,
    selectedDate,
    setSelectedDate,
    setSelectedTimeSlot,
    setSelectedSlotId,
    setError,
    isLoadingSlots,
    availableSlots,
    selectedTimeSlot,
    slotsError,
    error,
    handleBookAppointment,
  } = useDoctorBooking(doctor, availability);
  return (
    <div id="booking-section" hidden={suspended} className="dp-right-col">
      <div className="dp-sidebar">
        <h2 className="dp-sidebar-header">Book Appointment</h2>

        {/* Date Selection Dropdown */}
        {processedAvailability?.dates && processedAvailability?.dates?.length > 0 && (
          <div className="dp-date-wrap">
            <div className="dp-label-row">
              <Calendar className="w-5 h-5 dp-label-icon" />
              <h3 className="dp-label-text">Select Date</h3>
            </div>

            <button onClick={() => setIsDateDropdownOpen(!isDateDropdownOpen)} className="dp-date-btn">
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-gray-400" />
                <span className="dp-date-text">
                  {selectedDate ? (
                    <>
                      <strong>{selectedDate.split(",")[0]}</strong>
                      {selectedDate.split(",")[1] ? `, ${selectedDate.split(",")[1]}` : ""}
                    </>
                  ) : (
                    "Choose a date"
                  )}
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-gray-400 transition-transform ${isDateDropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isDateDropdownOpen && (
              <div className="dp-date-dropdown">
                <div className="dp-date-dropdown-list scrollbar-thin">
                  {processedAvailability?.dates.map((dateObj, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setSelectedDate(dateObj?.date);
                        setIsDateDropdownOpen(false);
                        setSelectedTimeSlot(null);
                        setSelectedSlotId(null);
                        setError("");
                      }}
                      disabled={!dateObj?.available}
                      className={`dp-date-option ${selectedDate === dateObj.date ? "selected" : ""} ${!dateObj?.available ? "disabled" : ""}`}
                    >
                      <span>{dateObj?.date}</span>
                      <span className="text-xs">{dateObj?.available ? dateObj?.timeRange : "Closed"}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Time Slot Selection */}
        {selectedDate && isLoadingSlots && (
          <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-800 text-sm">
            Loading available slots...
          </div>
        )}

        {selectedDate && !isLoadingSlots && availableSlots.length > 0 && (
          <div className="dp-time-wrap">
            <div className="dp-label-row">
              <Clock className="w-5 h-5 dp-label-icon" />
              <h3 className="dp-label-text">Available Times</h3>
            </div>
            <div className="dp-time-grid">
              {availableSlots.map((slot, index) => (
                <button
                  key={slot?.slotId || index}
                  onClick={() => {
                    setSelectedTimeSlot(slot?.time);
                    setSelectedSlotId(slot?.slotId);
                    setError("");
                  }}
                  className={`dp-time-slot ${selectedTimeSlot === slot?.time ? "selected" : ""}`}
                  style={{ animationDelay: `${0.3 + index * 0.03}s` }}
                >
                  {slot?.time}
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedDate && !isLoadingSlots && availableSlots.length === 0 && (
          <div className="mb-6 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm">
            {slotsError
              ? "Failed to load slots. Please try again."
              : "No available slots for this date. All slots are booked."}
          </div>
        )}

        {/* Consultation Fee */}
        <div className="dp-fee-bar">
          <span className="dp-fee-bar-label">Consultation Fee</span>
          <span className="dp-fee-bar-val">₹{doctor?.professional?.consultationFees || "500"}</span>
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-3 mb-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
            {error}
          </div>
        )}

        {/* Primary CTA */}
        <button
          onClick={handleBookAppointment}
          disabled={reserving || !selectedDate || !selectedTimeSlot}
          className="dp-cta-main"
        >
          <CalendarCheck className="w-5 h-5" />
          {!selectedDate || !selectedTimeSlot
            ? "Select a Time Slot"
            : `Confirm Booking — ₹${doctor?.professional?.consultationFees || "500"}`}
        </button>

        {/* Clinic Info */}
        {(doctor?.clinicInfos?.clinicName ||
          doctor?.clinicInfos?.clinicPhone?.trim() ||
          doctor?.clinicInfos?.clinicEmail?.trim()) && (
          <div id="clinic-info" className="dp-clinic-sec scroll-mt-24">
            <div className="dp-label-row">
              <Building2 className="w-5 h-5 dp-label-icon" />
              <h3 className="dp-label-text">Clinic Information</h3>
            </div>
            <div className="flex flex-col gap-1 mt-3">
              <h4 className="dp-clinic-name">{doctor?.clinicInfos?.clinicName}</h4>
              {formatLocation(doctor) && (
                <p className="dp-clinic-addr">
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-gray-400" />
                  {formatLocation(doctor)}
                </p>
              )}
              <ClinicContacts clinic={doctor.clinicInfos} />
              <div className="dp-clinic-verified">
                <ShieldCheck className="w-4 h-4" />
                <span>Verified Clinic</span>
              </div>
              <a href="#" className="dp-clinic-link">
                <ExternalLink className="w-4 h-4" /> Get Directions
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
