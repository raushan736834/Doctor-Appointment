import { XCircle, CheckCircle, Info, X } from "lucide-react";

export default function CheckoutToast({
  toast,
  setToast,
  pendingPaymentData,
  setShowPaymentModal,
  handleSwitchToClinic,
}) {
  return (
    <>
      <div className={`co-toast-container ${toast.type === "payment_error" ? "error" : toast.type}`}>
        {toast.type === "error" && (
          <XCircle size={22} className="co-toast-icon" style={{ color: "#ef4444" }} />
        )}
        {toast.type === "payment_error" && (
          <XCircle size={22} className="co-toast-icon" style={{ color: "#ef4444" }} />
        )}
        {toast.type === "success" && (
          <CheckCircle size={22} className="co-toast-icon" style={{ color: "#22c55e" }} />
        )}
        {toast.type === "info" && <Info size={22} className="co-toast-icon" style={{ color: "#3b82f6" }} />}
        <div className="co-toast-content">
          <div className="co-toast-title">{toast.title}</div>
          <div className="co-toast-msg">{toast.message}</div>
          {toast.type === "payment_error" && (
            <div className="co-toast-actions">
              <button
                className="co-toast-btn-retry"
                onClick={() => {
                  setToast((prev) => ({ ...prev, show: false }));
                  if (pendingPaymentData) setShowPaymentModal(true);
                }}
              >
                Retry
              </button>
              <button className="co-toast-btn-clinic" onClick={handleSwitchToClinic}>
                Pay at Clinic
              </button>
            </div>
          )}
        </div>
        <button className="co-toast-close" onClick={() => setToast({ ...toast, show: false })}>
          <X size={16} />
        </button>
      </div>
    </>
  );
}
