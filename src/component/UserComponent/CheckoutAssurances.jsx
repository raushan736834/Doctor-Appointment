import { Lock, Zap, Headset, ShieldCheck } from "lucide-react";

export default function CheckoutAssurances({ isSuccess }) {
  return (
    <>
      {" "}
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
    </>
  );
}
