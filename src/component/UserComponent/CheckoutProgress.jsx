import { Check } from "lucide-react";

export default function CheckoutProgress() {
  return (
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
  );
}
