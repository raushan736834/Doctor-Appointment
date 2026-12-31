import { X, Smartphone, CreditCard, Wallet, Lock } from "lucide-react";

export default function PaymentModal({ order, handleClosePaymentModal, doctorData, handlePayWithMethod }) {
  return (
    <>
      <div className="pm-overlay" onClick={handleClosePaymentModal}>
        <div className="pm-container" onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <div className="pm-header">
            <span className="pm-title">Complete Payment</span>
            <button className="pm-close-btn" onClick={handleClosePaymentModal} aria-label="Close">
              <X size={20} />
            </button>
          </div>

          {/* Amount */}
          <div className="pm-body">
            <div className="pm-amount">₹{(order.amount / 100).toLocaleString("en-IN")}</div>
            <div className="pm-subtext">
              Consultation fee for Dr.&nbsp;
              {doctorData?.firstName} {doctorData?.lastName}
            </div>

            {/* Payment Method Buttons */}
            {order.key.startsWith("rzp_test_") ? (
              <div className="pm-methods">
                <p>Test mode · Skip scanning the QR with a real UPI app. If UPI ID entry is available, enter success@razorpay. Otherwise use a Razorpay test card.</p>
                <button type="button" className="pm-method-btn" onClick={() => handlePayWithMethod("standard")}>
                  <Lock size={20} className="pm-method-icon" />
                  Continue to Razorpay
                </button>
              </div>
            ) : (
            <div className="pm-methods">
              <button className="pm-method-btn" onClick={() => handlePayWithMethod("upi")}>
                <Smartphone size={20} className="pm-method-icon" />
                <span>UPI / GPay / PhonePe</span>
              </button>

              <button className="pm-method-btn" onClick={() => handlePayWithMethod("card")}>
                <CreditCard size={20} className="pm-method-icon" />
                <span>Credit / Debit Card</span>
              </button>

              <button className="pm-method-btn" onClick={() => handlePayWithMethod("wallet")}>
                <Wallet size={20} className="pm-method-icon" />
                <span>Wallet (Paytm, Amazon Pay&hellip;)</span>
              </button>
            </div>
            )}
          </div>

          {/* Footer */}
          <div className="pm-footer">
            <Lock size={14} />
            <span>Your payment is secured with 256-bit encryption</span>
          </div>
        </div>
      </div>
    </>
  );
}
