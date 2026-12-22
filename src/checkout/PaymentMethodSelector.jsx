import { CreditCard, Building2 } from "lucide-react";

export default function PaymentMethodSelector({
  paymentSectionRef,
  selectedPayment,
  setSelectedPayment,
  doctorData,
  clinicCardRef,
  clinicCardPulse,
}) {
  return (
    <>
      <div ref={paymentSectionRef}>
        <label className="co-po-label">Choose Payment Method:</label>
        <div className="co-po-group">
          {/* Pay Online */}
          <div
            className={`co-pay-card online ${selectedPayment === "online" ? "selected" : ""}`}
            onClick={() => setSelectedPayment("online")}
            style={{ animationDelay: "0.4s" }}
          >
            <div className="co-pc-radio">
              <div className="co-pc-dot"></div>
            </div>
            <div className="co-pc-icon-wrap">
              <CreditCard className="w-5 h-5 text-blue-600" />
            </div>
            <div className="co-pc-info">
              <div className="co-pc-title">
                ₹{doctorData?.professional?.consultationFees} Pay Online
                <span className="co-pc-badge">Instant</span>
              </div>
              <div className="co-pc-desc">Secure payment • Instant confirmation</div>
            </div>
          </div>

          {/* Pay at Clinic */}
          <div
            ref={clinicCardRef}
            className={`co-pay-card clinic ${selectedPayment === "clinic" ? "selected" : ""} ${clinicCardPulse ? "pulse-highlight" : ""}`}
            onClick={() => setSelectedPayment("clinic")}
            style={{ animationDelay: "0.5s" }}
          >
            <div className="co-pc-radio">
              <div className="co-pc-dot"></div>
            </div>
            <div className="co-pc-icon-wrap">
              <Building2 className="w-5 h-5 text-purple-600" />
            </div>
            <div className="co-pc-info">
              <div className="co-pc-title">₹{doctorData?.professional?.consultationFees} Pay at Clinic</div>
              <div className="co-pc-desc">Pay directly at the clinic</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
