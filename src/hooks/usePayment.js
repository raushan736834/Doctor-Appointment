import { verifyCapture } from "../checkout/verifyCapture";
import React, { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useFinancialWrite, invalidateVisits } from "../query/client";
import useRazorpayScript from "./useRazorpayScript";
import { createBookingSubmitter } from "../booking";
export default function usePayment({
  api,
  slotId,
  email,
  selectedPatient,
  formData,
  validateAllFields,
  deadline,
  setSessionExpired,
}) {
  const client = useQueryClient();
  const createOrder = useFinancialWrite("create-order");
  const verify = useFinancialWrite("verify");
  const book = useFinancialWrite("book");
  const handledOrders = useRef(new Set());
  const errRef = useRef();
  const paymentSectionRef = useRef();
  const clinicCardRef = useRef();
  const [errMsg, setErrMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [reconcile, setReconcile] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState("online");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [pendingPaymentData, setPendingPaymentData] = useState(null);
  const [clinicCardPulse, setClinicCardPulse] = useState(false);
  const [bookingId, setBookingId] = useState(null);
  useRazorpayScript();
  const [toast, setToast] = useState({ show: false, type: "error", title: "", message: "" });
  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast.show]);
  const submitBooking = React.useMemo(() => createBookingSubmitter(api), [api]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || isSuccess || reconcile || showPaymentModal) return;
    if (deadline && Date.now() >= deadline) return setSessionExpired(true);

    if (!validateAllFields()) {
      setToast({
        show: true,
        type: "error",
        title: "Validation Error",
        message: "Please fill in all required fields correctly.",
      });
      // Scroll to first error
      setTimeout(() => {
        const errorNode = document.querySelector(".co-input.error");
        if (errorNode) {
          errorNode.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 100);
      return;
    }

    setIsSubmitting(true);
    setErrMsg("");

    try {
      const appointmentBooking = {
        fullName: selectedPatient === "myself" ? formData.fullName : formData.patientFullName,
        patientEmail: selectedPatient === "myself" ? email : formData.patientEmail,
        selectedPayment: selectedPayment === "online" ? "ONLINE" : "CASH",
        selectedPatient: selectedPatient === "myself" ? "SELF" : "OTHER",
        phone: formData.phone,
        ...(selectedPatient==="someone-else" && formData.patientIdentityId
          ? {patientIdentityId:formData.patientIdentityId} : {}),
      };

      if (selectedPayment === "online") {
        if (!window.Razorpay) throw new Error("Razorpay has not loaded. Check your connection and reload checkout.");
        const paymentInitData = { slotId };
        const razorResponse = await createOrder(() => api.post("/api/payment/create-order", paymentInitData));
        const { orderId, amount, currency, key } = razorResponse?.data;

        if (!razorResponse.success || !key || !orderId || currency !== "INR" ||
            !Number.isSafeInteger(amount) || amount <= 0) {
          throw new Error("Invalid payment order. Checkout was not opened.");
        }

        // Step 2: Store order data and open the custom payment modal
        setPendingPaymentData({ orderId, amount, currency, key, appointmentBooking });
        setIsSubmitting(false);
        setShowPaymentModal(true);
      } else {
        // Pay at Clinic flow
        try {
          setBookingId(await book(() => submitBooking(slotId, appointmentBooking)));
          invalidateVisits(client);
          setIsSuccess(true);
          setIsSubmitting(false);
        } catch (err) {
          invalidateVisits(client);
          const errorMessage = err.message || `Booking failed (Status: ${err.status || "Unknown"})`;
          setErrMsg(errorMessage);
          setIsSubmitting(false);
        }
      }
    } catch (err) {
      const errorMessage =
        err.message ||
        (err.status === 500
          ? "Internal Server Error"
          : `Booking Failed (Status: ${err.status || "Unknown"})`);
      setErrMsg(
        err.status === 401
          ? "Session refreshed or expired. Check your appointments before trying again."
          : errorMessage,
      );
      errRef.current?.focus();
      setIsSubmitting(false);
    }
  };

  // Opens Razorpay with the chosen payment method pre-selected
  const handlePayWithMethod = (method) => {
    if (!pendingPaymentData || isSubmitting) return;
    if (deadline && Date.now() >= deadline) return setSessionExpired(true);
    const { orderId, amount, currency, key, appointmentBooking } = pendingPaymentData;

    setShowPaymentModal(false);
    setErrMsg("");
    setIsSubmitting(true);

    const methodConfig = {
      upi: {
        display: {
          blocks: { upi: { name: "Pay via UPI", instruments: [{ method: "upi" }] } },
          sequence: ["block.upi"],
          preferences: { show_default_blocks: false },
        },
      },
      card: {
        display: {
          blocks: { card: { name: "Pay via Card", instruments: [{ method: "card" }] } },
          sequence: ["block.card"],
          preferences: { show_default_blocks: false },
        },
      },
      wallet: {
        display: {
          blocks: { wallet: { name: "Pay via Wallet", instruments: [{ method: "wallet" }] } },
          sequence: ["block.wallet"],
          preferences: { show_default_blocks: false },
        },
      },
    };

    let failureCode;
    const options = {
      key,
      amount,
      currency,
      name: "HeyDoctor",
      description: "Consultation Fee",

      order_id: orderId,
      retry: { enabled: false },
      ...(key.startsWith("rzp_test_") ? {} : { config: methodConfig[method] }),
      handler: async function (response) {
        if (handledOrders.current.has(orderId)) return;
        handledOrders.current.add(orderId);
        setErrMsg("");
        const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = response;

        try {
          if (razorpay_order_id !== orderId) throw new Error("Unexpected order");
          setVerifying(true);
          await verifyCapture(() => verify(() =>
            api.post("/api/payment/verify", {
              razorpay_payment_id,
              razorpay_order_id,
              razorpay_signature,
            }),
          ), deadline);
          if (deadline && Date.now() >= deadline) throw new Error("Reservation expired");
          setBookingId(await book(() => submitBooking(slotId, appointmentBooking, orderId)));
          setIsSuccess(true);
          setPendingPaymentData(null);
        } catch {
          setReconcile(true);
        } finally {
          setVerifying(false);
          invalidateVisits(client);
          setIsSubmitting(false);
        }
      },
      ...(key.startsWith("rzp_test_") ? {} : { prefill: {
        name: appointmentBooking.fullName,
        email: appointmentBooking.patientEmail,
        contact: appointmentBooking.phone,
      }}),

      theme: { color: "#14b8a6" },
      modal: {
        ondismiss: function () {
          if (handledOrders.current.has(orderId)) return;
          setIsSubmitting(false);
          setToast({
            show: true,
            type: "payment_error",
            title: failureCode ? "Razorpay payment failed (" + failureCode + ")" : "Checkout closed",
            message: "If money was debited, check your payment history before paying again.",
          });
        },
      },
    };

    try {
      const rzp = new window.Razorpay(options);
      rzp.on?.("payment.failed", ({error} = {}) => {
        if (handledOrders.current.has(orderId)) return;
        failureCode = /^[A-Z_]{1,48}$/.test(error?.code) ? error.code : "DECLINED";
        const reason = /^[a-z_]{1,64}$/.test(error?.reason) ? " (" + error.reason + ")" : "";
        setErrMsg("Razorpay reported " + failureCode + reason + ". Check payment history before retrying.");
      });
      rzp.open();
    } catch {
      setIsSubmitting(false);
      setErrMsg("Razorpay could not open. Check your connection and payment history before retrying.");
    }
  };

  // Switches payment to clinic, scrolls & pulses the card
  const handleSwitchToClinic = () => {
    setToast((prev) => ({ ...prev, show: false }));

    setSelectedPayment("clinic");
    setTimeout(() => {
      if (paymentSectionRef.current) {
        paymentSectionRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      setClinicCardPulse(true);
      setTimeout(() => setClinicCardPulse(false), 1200);
    }, 100);
  };

  const handleClosePaymentModal = () => {
    setShowPaymentModal(false);
    setIsSubmitting(false);
    setToast({
      show: true,
      type: "info",
      title: "Payment Cancelled",
      message: "You can retry or choose Pay at Clinic.",
    });
  };

  return {
    setShowPaymentModal,
    errRef,
    paymentSectionRef,
    clinicCardRef,
    errMsg,
    isSubmitting,
    verifying,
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
  };
}
