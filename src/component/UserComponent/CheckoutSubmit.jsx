import { Check, CheckCircle, ArrowRight } from "lucide-react";

export default function CheckoutSubmit({
  doctorData,
  isSubmitting,
  verifying,
  handleSubmit,
  isSuccess,
  isFormValid,
  selectedPayment,
}) {
  return (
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
              <span role="status">{verifying ? "Confirming payment and booking…" : selectedPayment === "online" ? "Redirecting to payment..." : "Processing..."}</span>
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
  );
}
