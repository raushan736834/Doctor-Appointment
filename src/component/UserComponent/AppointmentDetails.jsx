import Shimmer from "../Shimmer/Shimmer";
import ReservationCountdown from "../../checkout/ReservationCountdown";
import useCheckout from "../../hooks/useCheckout";
import { useRef, useEffect } from "react";
import { User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import "./AppointmentDetails.css";
import AppointmentSummary from "../../checkout/AppointmentSummary";
import PatientDetailsForm from "../../checkout/PatientDetailsForm";
import PaymentMethodSelector from "../../checkout/PaymentMethodSelector";
import BookingSuccess from "../../checkout/BookingSuccess";
import PaymentModal from "../../checkout/PaymentModal";
import CheckoutToast from "../../checkout/CheckoutToast";
import CheckoutProgress from "./CheckoutProgress";
import CheckoutSubmit from "./CheckoutSubmit";
import CheckoutAssurances from "./CheckoutAssurances";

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
    return <Shimmer variant="details" label="Loading checkout…"/>;
  }

  return (
    <div className="co-page-bg">
      <div className="co-page-container">
        {/* Booking Flow Progress Indicator */}
        <CheckoutProgress />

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
                <CheckoutSubmit
                  verifying={payment.verifying}
                  doctorData={doctorData}
                  isSubmitting={isSubmitting}
                  handleSubmit={handleSubmit}
                  isSuccess={isSuccess}
                  isFormValid={isFormValid}
                  selectedPayment={selectedPayment}
                />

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

                <CheckoutAssurances isSuccess={isSuccess} />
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
          order={pendingPaymentData}
          handleClosePaymentModal={handleClosePaymentModal}
          doctorData={doctorData}
          handlePayWithMethod={handlePayWithMethod}
        />
      )}
    </div>
  );
};

export default AppointmentDetails;
