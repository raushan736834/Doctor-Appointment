import ReservationCountdown from "../../checkout/ReservationCountdown";
import useCheckout from "../../hooks/useCheckout";
import { useRef, useEffect } from "react";
import { Check, User, CheckCircle, ArrowRight, Lock, Zap, Headset, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { CoolLoader } from "../Common/LoaderApp";
import "./AppointmentDetails.css";
import AppointmentSummary from "../../checkout/AppointmentSummary";
import PatientDetailsForm from "../../checkout/PatientDetailsForm";
import PaymentMethodSelector from "../../checkout/PaymentMethodSelector";
import BookingSuccess from "../../checkout/BookingSuccess";
import PaymentModal from "../../checkout/PaymentModal";
import CheckoutToast from "../../checkout/CheckoutToast";

const AppointmentDetails = ({ reservation, manual = false }) => {
  const {
    id,
    selection,
    deadline,
    doctor: doctorData,
    patient,
    payment,
    user,
    unavailable,
  } = useCheckout(reservation, manual);
  const {
    selectedPatient,
    setSelectedPatient,
    formData,
    touched,
    errors,
    handleBlur,
    handleInputChange,
    isFormValid,
  } = patient;
  const {
    setShowPaymentModal,
    errRef,
    paymentSectionRef,
    clinicCardRef,
    errMsg,
    isSubmitting,
    isSuccess,
    reconcile,
    selectedPayment,
    setSelectedPayment,
    showPaymentModal,
    pendingPaymentData,
    clinicCardPulse,
    bookingId,
    toast,
    setToast,
    handleSubmit,
    handlePayWithMethod,
    handleClosePaymentModal,
    handleSwitchToClinic,
  } = payment;
  const navigate = useNavigate();
  const successPanelRef = useRef();
  const date = selection?.selectedDate;
  const time = selection?.selectedTimeSlot;
  const specialization = doctorData?.professional?.specialization;
  const email = user?.email;
  const fetchUserFullname = user?.fullname;
  const formatDate = (dateString) => {
    const date = new Date(dateString + "T12:00:00");
    return date.toLocaleDateString("en-US", {
      weekday: "long", // e.g., Tuesday
      month: "long", // e.g., September
      day: "numeric", // e.g., 2
      year: "numeric", // e.g., 2025
    });
  };

  useEffect(() => {
    if (isSuccess && successPanelRef.current) {
      successPanelRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [isSuccess]);

  if (reconcile)
    return (
      <section role="alert" className="p-8">
        Payment received a response but booking could not be confirmed. Do not pay again. Check{" "}
        <Link to="/booking-details">My Appointments</Link> or contact support with order{" "}
        {pendingPaymentData?.orderId}.
      </section>
    );
  if (!isSuccess && !isSubmitting && unavailable) {
    return (
      <section className="p-8">
        Select a new appointment slot. {!manual && <Link to="/assistant">Return to chat </Link>}
        <Link to="/">Find a doctor</Link>
      </section>
    );
  }
  if (doctorData === false) {
    return <p role="alert">Unable to load clinic fees. Please reload to verify your reservation.</p>;
  }
  if (!doctorData) {
    return <CoolLoader />;
  }

  return (
    <div className="co-page-bg">
      <div className="co-page-container">
        {/* Booking Flow Progress Indicator */}
        <div className="co-progress-wrap">
          {/* Step 1: Select Doctor (Completed) */}
          <div className="co-step-item completed">
            <div className="co-step-circle">
              <Check className="w-5 h-5" strokeWidth={3} />
            </div>
            <span className="co-step-label">Select Doctor</span>
          </div>

          <div className="co-connecting-line completed"></div>

          {/* Step 2: Pick Date & Time (Completed) */}
          <div className="co-step-item completed">
            <div className="co-step-circle">
              <Check className="w-5 h-5" strokeWidth={3} />
            </div>
            <span className="co-step-label">Pick Date & Time</span>
          </div>

          <div className="co-connecting-line"></div>

          {/* Step 3: Confirm Booking (Active) */}
          <div className="co-step-item active">
            <div className="co-step-circle">3</div>
            <span className="co-step-label">Confirm Booking</span>
          </div>
        </div>

        {/* Page Header */}
        <div className="co-page-header">
          <h1 className="co-page-title">Complete Your Booking</h1>
          <p className="co-page-subtitle">Review your appointment details and provide patient information</p>
        </div>

        {!isSuccess && <ReservationCountdown deadline={deadline} />}
        <div className="co-main-grid">
          {/* Appointment Summary Card */}
          <AppointmentSummary
            formatDate={formatDate}
            date={date}
            time={time}
            specialization={specialization}
            id={id}
            doctorData={doctorData}
          />

          {/* Patient Details Form */}
          <div className="co-right-col space-y-6">
            <div className="co-progress-container">
              <div className="co-progress-text">Step 3 of 3 — Patient Details</div>
              <div className="co-progress-bar-bg">
                <div className="co-progress-bar-fill"></div>
              </div>
            </div>

            <div className="co-form-card">
              {/* Form Header */}
              <div className="co-form-header">
                <div className="co-fh-icon-wrap">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="co-fh-title">Patient Information</h2>
                  <p className="co-fh-subtitle">Complete your booking details</p>
                </div>
              </div>

              {/* Form Content */}
              <div className="co-form-body">
                {!isSuccess && (
                  <PatientDetailsForm
                    errMsg={errMsg}
                    errRef={errRef}
                    selectedPatient={selectedPatient}
                    setSelectedPatient={setSelectedPatient}
                    fetchUserFullname={fetchUserFullname}
                    errors={errors}
                    touched={touched}
                    formData={formData}
                    handleInputChange={handleInputChange}
                    handleBlur={handleBlur}
                    email={email}
                  />
                )}

                {/* Payment Options */}
                {!isSuccess && (
                  <PaymentMethodSelector
                    paymentSectionRef={paymentSectionRef}
                    selectedPayment={selectedPayment}
                    setSelectedPayment={setSelectedPayment}
                    doctorData={doctorData}
                    clinicCardRef={clinicCardRef}
                    clinicCardPulse={clinicCardPulse}
                  />
                )}

                {/* Submit Button */}
                <div
                  className="co-confirm-btn-wrapper"
                  style={{ opacity: 0, animation: "slideUpIn 0.5s ease 0.6s forwards" }}
                >
                  <div className="co-mobile-fee">₹{doctorData?.professional?.consultationFees || "500"}</div>
                  <div className="co-confirm-btn-container">
                    {/* Form overlay shown while submitting */}
                    {isSubmitting && <div className="co-form-overlay" />}

                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting || isSuccess || !isFormValid()}
                      className={`co-confirm-btn ${isSubmitting ? "loading" : ""} ${isSuccess ? "success" : ""}`}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="co-cb-spinner" />
                          <span>
                            {selectedPayment === "online" ? "Redirecting to payment..." : "Processing..."}
                          </span>
                        </>
                      ) : isSuccess ? (
                        <>
                          <Check className="co-cb-icon text-white" />
                          <span>Booking Confirmed!</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="co-cb-icon" />
                          <div className="co-cb-text-group">
                            <span className="co-cb-label">Confirm Booking</span>
                            <span className="co-cb-subtext">
                              {selectedPayment === "online"
                                ? `₹${doctorData?.professional?.consultationFees || "500"}`
                                : "No payment now"}
                            </span>
                          </div>
                          <ArrowRight className="co-cb-arrow" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Success Panel */}
                {isSuccess && (
                  <BookingSuccess
                    successPanelRef={successPanelRef}
                    selectedPayment={selectedPayment}
                    bookingId={bookingId}
                    doctorData={doctorData}
                    formatDate={formatDate}
                    date={date}
                    time={time}
                    reservation={!manual}
                    navigate={navigate}
                  />
                )}

                {/* Trust Badges */}
                {!isSuccess && (
                  <div
                    className="co-trust-badges"
                    style={{ opacity: 0, animation: "slideUpIn 0.5s ease 0.7s forwards" }}
                  >
                    <div className="co-tb-item">
                      <Lock className="w-4 h-4" /> SSL Secure
                    </div>
                    <div className="co-tb-item">
                      <Zap className="w-4 h-4" /> Instant Confirmation
                    </div>
                    <div className="co-tb-item">
                      <Headset className="w-4 h-4" /> 24/7 Support
                    </div>
                  </div>
                )}

                {/* Security Notice */}
                {!isSuccess && (
                  <div className="co-security-note" style={{ animationDelay: "0.8s" }}>
                    <ShieldCheck className="w-5 h-5 co-sn-icon" />
                    <p className="co-sn-text">
                      Your payment and personal information are secured with end-to-end encryption
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast.show && (
        <CheckoutToast
          toast={toast}
          setToast={setToast}
          pendingPaymentData={pendingPaymentData}
          setShowPaymentModal={setShowPaymentModal}
          handleSwitchToClinic={handleSwitchToClinic}
        />
      )}

      {/* ── Custom Payment Modal ── */}
      {showPaymentModal && (
        <PaymentModal
          handleClosePaymentModal={handleClosePaymentModal}
          doctorData={doctorData}
          handlePayWithMethod={handlePayWithMethod}
        />
      )}
    </div>
  );
};

export default AppointmentDetails;
