import React, { useRef, useState, useEffect } from "react";
import defaultImage from "../../assets/img/defaultClinicImage.jpg";
import {
  Calendar,
  Clock,
  MapPin,
  CreditCard,
  User,
  Mail,
  Phone,
  ChevronLeft,
  CheckCircle,
  AlertCircle,
  Stethoscope,
  Building2,
  GraduationCap,
  Edit3,
  Check,
  ShieldCheck,
  ArrowRight,
  Lock,
  Zap,
  Headset,
  XCircle,
  X,
  Info,
  Wallet,
  Smartphone
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useDate from "../../hooks/useDate";
import useRazorpayScript from "../../hooks/useRazorpayScript";
import { useApiService, useAuthWithAxios } from "../../hooks/useAuthWithAxios";
import { CoolLoader } from "../Common/LoaderApp";
import "./AppointmentDetails.css";

const FETCH_DOCTOR_DATA = "/api/public/getDoctor";
import { createBookingSubmitter } from "../../booking";

const AppointmentDetails = ({reservation}) => {
  const api = useApiService();
  const errRef = useRef();
  const successPanelRef = useRef();
  const paymentSectionRef = useRef();
  const clinicCardRef = useRef();
  const { user } = useAuthWithAxios();
  const [errMsg, setErrMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const { data: manualSelection, setData } = useDate();
  const data = reservation ?? manualSelection;
  const [reconcile, setReconcile] = useState(false);
  const selection = useRef(data);
  useEffect(() => {
    if (!reservation && (isSuccess || reconcile)) setData(null);
  }, [isSuccess, setData, reconcile, reservation]);
  const date = selection.current?.selectedDate;
  const time = selection.current?.selectedTimeSlot;
  const slotId = data?.slotId;
  const [specialization, setSpecialization] = useState("");
  const [doctorData, setDoctorData] = useState({});
  const { id } = useParams();
  const [selectedPatient, setSelectedPatient] = useState("myself");
  const [selectedPayment, setSelectedPayment] = useState("online");
  const email = user?.email;
  const fetchUserFullname = user?.fullname;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [pendingPaymentData, setPendingPaymentData] = useState(null);
  const [paymentError, setPaymentError] = useState(false);
  const [clinicCardPulse, setClinicCardPulse] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [bookingId, setBookingId] = useState(null);
  const navigate = useNavigate();

  useRazorpayScript();

  const formatDate = (dateString) => {
    // Attach current year (or custom year if needed)
    const currentYear = new Date().getFullYear();
    const date = reservation ? new Date(dateString + "T12:00:00") : new Date(`${dateString} ${currentYear}`);
    if (!reservation && date.getMonth() === 0 && new Date().getMonth() === 11) date.setFullYear(currentYear + 1);

    return date.toLocaleDateString("en-US", {
      weekday: "long", // e.g., Tuesday
      month: "long", // e.g., September
      day: "numeric", // e.g., 2
      year: "numeric", // e.g., 2025
    });
  };

  const fetchDoctorDetails = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`${FETCH_DOCTOR_DATA}/${id}`);
      const data = response?.data;
      if (reservation && (data?.doctorId !== id || !(data.professional?.consultationFees > 0))) {
        throw new Error("Invalid clinic details");
      }
      setDoctorData(data);
      setSpecialization(data?.professional?.specialization);
    } catch (err) {
      // Handle thrown errors (including 403 and other backend errors)
      const errorMessage = err.message || `Failed to fetch doctor details`;
      setError(errorMessage);
      setErrMsg(errorMessage);
      console.warn("Request failed");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorDetails();
  }, [id, reservation]);

  const [formData, setFormData] = useState({
    fullName: fetchUserFullname || "",
    patientFullName: "",
    patientEmail: "",
    phone: "",
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [toast, setToast] = useState({ show: false, type: "error", title: "", message: "" });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast.show]);

  useEffect(() => {
    let timer;
    if (Object.values(touched).some((t) => t)) {
      setIsSaving(true);
      timer = setTimeout(() => setIsSaving(false), 2000);
    }
    return () => clearTimeout(timer);
  }, [formData, touched]);

  useEffect(() => {
    if (isSuccess && successPanelRef.current) {
      successPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [isSuccess]);

  // Agent reservations retain the original Spring hold deadline, including on reload.
  useEffect(() => {
    if ((!data?.heldAt && !data?.expiresAt) || isSuccess) return;
    const remaining = (data.expiresAt ?? data.heldAt + 300000) - Date.now();
    const timer = setTimeout(() => setSessionExpired(true), Math.max(0, remaining));
    return () => clearTimeout(timer);
  }, [data, isSuccess]);

  const validateField = (field, value, pType = selectedPatient) => {
    let error = "";
    if (field === "fullName" || field === "patientFullName") {
      if (!value.trim()) {
        error = "Name is required";
      } else if (value.trim().length < 3) {
        error = "Name must be at least 3 characters";
      } else if (!/^[a-zA-Z\s]*$/.test(value)) {
        error = "Name can only contain letters and spaces";
      }
    } else if (field === "patientEmail") {
      if (pType === "someone-else") {
        if (!value.trim()) {
          error = "Email is required";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          error = "Please enter a valid email address";
        }
      }
    } else if (field === "phone") {
      if (value.trim() && !/^\d{10}$/.test(value)) {
        error = "Phone number must be exactly 10 digits";
      }
    }
    return error;
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const value = field === "patientEmail" ? formData.patientEmail : (field === "fullName" ? formData.fullName : (field === "patientFullName" ? formData.patientFullName : formData.phone));
    const error = validateField(field, value);
    setErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touched[field]) {
      const error = validateField(field, value);
      setErrors((prev) => ({ ...prev, [field]: error }));
    }
  };

  const validateAllFields = () => {
    const newErrors = {};
    if (selectedPatient === "myself") {
      newErrors.fullName = validateField("fullName", formData.fullName);
    } else {
      newErrors.patientFullName = validateField("patientFullName", formData.patientFullName);
      newErrors.patientEmail = validateField("patientEmail", formData.patientEmail);
    }
    newErrors.phone = validateField("phone", formData.phone);
    
    setErrors(newErrors);
    
    // Mark all as touched
    setTouched({
      fullName: true,
      patientFullName: true,
      patientEmail: true,
      phone: true
    });

    const hasErrors = Object.values(newErrors).some(err => err !== "");
    return !hasErrors;
  };

  const submitBooking = React.useMemo(() => createBookingSubmitter(api), [api]);


  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || isSuccess) return;
    if (reservation && Date.now() >= reservation.expiresAt) return setSessionExpired(true);
    
    if (!validateAllFields()) {
      setToast({
        show: true,
        type: "error",
        title: "Validation Error",
        message: "Please fill in all required fields correctly."
      });
      // Scroll to first error
      setTimeout(() => {
        const errorNode = document.querySelector('.co-input.error');
        if (errorNode) {
          errorNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
      };

      if (selectedPayment === "online") {
        const paymentInitData = {slotId};
        const razorResponse = await api.post(
          "/api/payment/create-order",
          paymentInitData
        );
        const { orderId, amount, currency, key } = razorResponse?.data;

        if (!window.Razorpay) {
          setErrMsg("Razorpay SDK not loaded");
          setIsSubmitting(false);
          return;
        }

        // Step 2: Store order data and open the custom payment modal
        setPendingPaymentData({ orderId, amount, currency, key, appointmentBooking });
        setIsSubmitting(false);
        setShowPaymentModal(true);
      } else {
        // Pay at Clinic flow
        try {
          setBookingId(await submitBooking(slotId, appointmentBooking));
          setIsSuccess(true);
          setIsSubmitting(false);
        } catch (err) {
          console.warn("Request failed");
          const errorMessage = err.message || `Booking failed (Status: ${err.status || 'Unknown'})`;
          setErrMsg(errorMessage);
          setIsSubmitting(false);
        }
      }
    } catch (err) {
      console.warn("Request failed");
      const errorMessage = err.message || 
                          (err.status === 500 
                            ? "Internal Server Error" 
                            : `Booking Failed (Status: ${err.status || 'Unknown'})`);
      setErrMsg(errorMessage);
      errRef.current?.focus();
      setIsSubmitting(false);
    }
  };

  // Opens Razorpay with the chosen payment method pre-selected
  const handlePayWithMethod = (method) => {
    if (!pendingPaymentData || isSubmitting) return;
    if (reservation && Date.now() >= reservation.expiresAt) return setSessionExpired(true);
    const { orderId, amount, currency, key, appointmentBooking } = pendingPaymentData;

    setShowPaymentModal(false);
    setIsSubmitting(true);

    const methodConfig = {
      upi:    { display: { blocks: { upi:    { name: "Pay via UPI",         instruments: [{ method: "upi"    }] } }, sequence: ["block.upi"   ], preferences: { show_default_blocks: false } } },
      card:   { display: { blocks: { card:   { name: "Pay via Card",        instruments: [{ method: "card"   }] } }, sequence: ["block.card"  ], preferences: { show_default_blocks: false } } },
      wallet: { display: { blocks: { wallet: { name: "Pay via Wallet",      instruments: [{ method: "wallet" }] } }, sequence: ["block.wallet"], preferences: { show_default_blocks: false } } },
    };

    const options = {
      key,
      amount,
      currency,
      name: "HeyDoctor",
      description: "Consultation Fee",

      order_id: orderId,
      config: methodConfig[method] || undefined,
      handler: async function (response) {
        const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = response;

        try {
          if (razorpay_order_id !== orderId) throw new Error("Unexpected order");
          const verified = await api.post("/api/payment/verify", {
            razorpay_payment_id, razorpay_order_id, razorpay_signature,
          });
          if (!verified?.success) throw new Error("Verification failed");
          setBookingId(await submitBooking(slotId, appointmentBooking, orderId));
          setIsSuccess(true);
          setPendingPaymentData(null);
        } catch {
          setReconcile(true);
        } finally {
          setIsSubmitting(false);
        }
      },
      prefill: {
        name: appointmentBooking.fullName,
        email: appointmentBooking.patientEmail,
        contact: appointmentBooking.phone,
      },

      theme: { color: "#14b8a6" },
      modal: {
        ondismiss: function () {
          setPaymentError(true);
          setIsSubmitting(false);
          setToast({
            show: true,
            type: "payment_error",
            title: "Payment Failed",
            message: "We couldn't process your payment. You can retry or choose another payment method.",
          });
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  // Switches payment to clinic, scrolls & pulses the card
  const handleSwitchToClinic = () => {
    setToast(prev => ({ ...prev, show: false }));
    setPaymentError(false);
    setSelectedPayment("clinic");
    setTimeout(() => {
      if (paymentSectionRef.current) {
        paymentSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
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

  const isFormValid = () => {
    if (selectedPatient === "myself") {
      return formData.fullName.trim() !== "";
    } else {
      return (
        formData.patientFullName.trim() !== "" &&
        formData.patientEmail.trim() !== ""
      );
    }
  };

  if (reconcile) return <section role="alert" className="p-8">
    Payment received a response but booking could not be confirmed. Do not pay again.
    Check <Link to="/booking-details">My Appointments</Link> or contact support
    with order {pendingPaymentData?.orderId}.
  </section>;
  if (!isSuccess && !isSubmitting && (!slotId || String(data?.doctorId) !== id || sessionExpired)) {
    return <section className="p-8">Select a new appointment slot. <Link to="/">Find a doctor</Link></section>;
  }
  if (reservation && error) {
    return <p role="alert">Unable to load clinic fees. Please reload to verify your reservation.</p>;
  }
  if (reservation && !doctorData?.doctorId) return <CoolLoader />;
  if (isLoading) {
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

        <div className="co-main-grid">
          {/* Appointment Summary Card */}
          <div className="co-left-col space-y-6">
            <div className="co-summary-card">
              {/* Header */}
              <div className="co-summary-header">
                <div className="co-sh-icon-wrap">
                  <Stethoscope className="w-6 h-6 text-white" />
                </div>
                <div className="co-sh-text">
                  <h1 className="co-sh-title">Appointment Summary</h1>
                  <p className="co-sh-subtitle">Review your booking details</p>
                </div>
              </div>

              {/* Content */}
              <div className="co-summary-body">
                {/* Date & Time Card */}
                <div className="co-date-card co-inner-card" style={{ animationDelay: "0.1s" }}>
                  <div className="co-date-icon">
                    <Calendar className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="co-date-info">
                    <div className="co-di-label">Appointment Date & Time</div>
                    <div className="co-di-val">{formatDate(date)}</div>
                    <div className="co-di-time">
                      <Clock className="w-3.5 h-3.5" />
                      {time}
                    </div>
                  </div>
                  <Link
                    to={"/specialist/" + specialization + "/" + id}
                    className="co-edit-btn"
                  >
                    <Edit3 className="w-4 h-4" />
                  </Link>
                </div>

                {/* Doctor Info Card */}
                <div className="co-doc-card co-inner-card" style={{ animationDelay: "0.2s" }}>
                  <img
                    src={defaultImage || doctorData.profilePhoto}
                    alt={doctorData.doctorName}
                    className="co-doc-img"
                    onError={(e) => {
                      e.target.style.display = "none";
                      e.target.nextElementSibling.style.display = "flex";
                    }}
                  />
                  <div className="co-doc-details">
                    <div className="co-doc-name">{doctorData?.firstName + " " + doctorData?.lastName}</div>
                    <div className="co-doc-spec">{specialization}</div>
                    <div className="co-doc-tags">
                      {doctorData?.doctorEducation?.map((qual, index) => (
                        <div key={index} className="co-doc-tag">
                          <GraduationCap className="w-3.5 h-3.5" />
                          {qual.degreeName}
                        </div>
                      ))}
                      <div className="co-doc-tag exp">
                        <Clock className="w-3.5 h-3.5" />
                        {doctorData?.professional?.yearOfExp} + years
                      </div>
                    </div>
                  </div>
                </div>

                {/* Clinic Location Card */}
                <div className="co-clinic-card co-inner-card" style={{ animationDelay: "0.3s" }}>
                  <div className="co-clinic-icon">
                    <Building2 className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="co-clinic-info">
                    <div className="co-ci-label">Clinic Location</div>
                    <div className="co-ci-name">{doctorData?.clinicInfos?.clinicName}</div>
                    <div className="co-ci-addr">
                      {doctorData?.clinicInfos?.clinicAddress}, {doctorData?.clinicInfos?.clinicCity}
                    </div>
                    <div className="co-ci-verified">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Verified Location</span>
                    </div>
                  </div>
                </div>

                {/* Consultation Fee Card */}
                <div className="co-fee-card co-inner-card" style={{ animationDelay: "0.4s" }}>
                  <div className="co-fee-left">
                    <div className="co-fee-icon">
                      <CreditCard className="w-5 h-5 text-teal-700" />
                    </div>
                    <span className="co-fee-label">Consultation Fee</span>
                  </div>
                  <div className="co-fee-val">
                    <span className="co-fee-currency">₹</span>
                    {doctorData?.professional?.consultationFees || "500"}
                  </div>
                </div>
              </div>
            </div>
          </div>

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
                {/* Error Message */}
                {errMsg && (
                  <div className="flex items-center gap-3 p-4 bg-red-50/80 border-l-4 border-red-500 rounded-xl backdrop-blur-sm">
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                    <p ref={errRef} className="text-red-700 text-sm font-medium">
                      {errMsg}
                    </p>
                  </div>
                )}

                {/* Patient Selection */}
                <div>
                  <label className="co-fs-label">
                    This appointment is for:
                  </label>
                  <div className="co-radio-group">
                    <div 
                      className={`co-radio-card ${selectedPatient === "myself" ? "selected" : ""}`}
                      onClick={() => setSelectedPatient("myself")}
                      style={{ animationDelay: "0.1s" }}
                    >
                      <div className="co-rc-circle">
                        <div className="co-rc-dot"></div>
                      </div>
                      <div className="co-rc-avatar">
                        <User className="w-5 h-5 co-rc-icon" />
                      </div>
                      <span className="co-rc-text">
                        {fetchUserFullname || "Myself"} (Myself)
                      </span>
                    </div>

                    <div 
                      className={`co-radio-card ${selectedPatient === "someone-else" ? "selected" : ""}`}
                      onClick={() => setSelectedPatient("someone-else")}
                      style={{ animationDelay: "0.2s" }}
                    >
                      <div className="co-rc-circle">
                        <div className="co-rc-dot"></div>
                      </div>
                      <div className="co-rc-avatar">
                        <User className="w-5 h-5 co-rc-icon" />
                      </div>
                      <span className="co-rc-text">
                        Someone Else
                      </span>
                    </div>
                  </div>
                </div>

                {/* Patient Details Form */}
                <div className="co-form-section">
                  {/* Name Field */}
                  <div className="co-input-group" style={{ animationDelay: "0.3s" }}>
                    <label className="co-ig-label">
                      {selectedPatient === "myself" ? "Your Full Name" : "Patient's Full Name"}
                    </label>
                    <div className={`co-input-wrapper ${errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] ? "error" : ""} ${touched[selectedPatient === "myself" ? "fullName" : "patientFullName"] && !errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] && ((selectedPatient === "myself" ? formData.fullName : formData.patientFullName) || "").length > 0 ? "success" : ""}`}>
                      {errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] ? (
                        <AlertCircle className="w-5 h-5 co-input-icon" />
                      ) : (
                        <User className="w-5 h-5 co-input-icon" />
                      )}
                      <input
                        type="text"
                        placeholder={selectedPatient === "myself" ? "Enter your full name" : "Enter patient's full name"}
                        value={selectedPatient === "myself" ? (formData.fullName || "") : (formData.patientFullName || "")}
                        onChange={(e) =>
                          handleInputChange(
                            selectedPatient === "myself" ? "fullName" : "patientFullName",
                            e.target.value
                          )
                        }
                        onBlur={() => handleBlur(selectedPatient === "myself" ? "fullName" : "patientFullName")}
                        className={`co-input ${errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] ? "error" : ""} ${touched[selectedPatient === "myself" ? "fullName" : "patientFullName"] && !errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] && ((selectedPatient === "myself" ? formData.fullName : formData.patientFullName) || "").length > 0 ? "success" : ""} ${((selectedPatient === "myself" ? formData.fullName : formData.patientFullName) || "").length > 0 ? "filled" : ""}`}
                        required
                      />
                      {touched[selectedPatient === "myself" ? "fullName" : "patientFullName"] && !errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] && ((selectedPatient === "myself" ? formData.fullName : formData.patientFullName) || "").length > 0 && (
                        <CheckCircle className="w-5 h-5 co-success-icon" />
                      )}
                    </div>
                    {errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] && (
                      <div className="co-error-msg">
                        <AlertCircle className="w-4 h-4" />
                        {errors[selectedPatient === "myself" ? "fullName" : "patientFullName"]}
                      </div>
                    )}
                  </div>

                  {/* Email Field */}
                  <div className="co-input-group" style={{ animationDelay: "0.35s" }}>
                    <label className="co-ig-label">
                      {selectedPatient === "myself" ? "Your Email" : "Patient's Email"}
                    </label>
                    <div className={`co-input-wrapper ${selectedPatient !== "myself" && errors.patientEmail ? "error" : ""} ${selectedPatient !== "myself" && touched.patientEmail && !errors.patientEmail && (formData.patientEmail || "").length > 0 ? "success" : ""}`}>
                      {selectedPatient !== "myself" && errors.patientEmail ? (
                        <AlertCircle className="w-5 h-5 co-input-icon" />
                      ) : (
                        <Mail className="w-5 h-5 co-input-icon" />
                      )}
                      <input
                        type="email"
                        value={selectedPatient === "myself" ? (email || "") : (formData.patientEmail || "")}
                        onChange={
                          selectedPatient === "someone-else"
                            ? (e) => handleInputChange("patientEmail", e.target.value)
                            : undefined
                        }
                        onBlur={
                          selectedPatient === "someone-else"
                            ? () => handleBlur("patientEmail")
                            : undefined
                        }
                        readOnly={selectedPatient === "myself"}
                        placeholder={selectedPatient === "myself" ? "Enter your email address" : "Enter patient's email"}
                        className={`co-input ${selectedPatient !== "myself" && errors.patientEmail ? "error" : ""} ${selectedPatient !== "myself" && touched.patientEmail && !errors.patientEmail && (formData.patientEmail || "").length > 0 ? "success" : ""} ${(selectedPatient === "myself" ? email : formData.patientEmail || "").length > 0 ? "filled" : ""}`}
                        required={selectedPatient === "someone-else"}
                      />
                      {selectedPatient !== "myself" && touched.patientEmail && !errors.patientEmail && (formData.patientEmail || "").length > 0 && (
                        <CheckCircle className="w-5 h-5 co-success-icon" />
                      )}
                    </div>
                    {selectedPatient !== "myself" && errors.patientEmail && (
                      <div className="co-error-msg">
                        <AlertCircle className="w-4 h-4" />
                        {errors.patientEmail}
                      </div>
                    )}
                  </div>

                  {/* Phone Field */}
                  <div className="co-input-group" style={{ animationDelay: "0.4s" }}>
                    <label className="co-ig-label">
                      Phone Number <span className="co-ig-opt">(Optional)</span>
                    </label>
                    <div className={`co-input-wrapper ${errors.phone ? "error" : ""} ${touched.phone && !errors.phone && (formData.phone || "").length > 0 ? "success" : ""}`}>
                      <div className="co-phone-prefix">+91</div>
                      <input
                        type="tel"
                        placeholder="Enter phone number"
                        value={formData.phone || ""}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        onBlur={() => handleBlur("phone")}
                        className={`co-input phone-type ${errors.phone ? "error" : ""} ${touched.phone && !errors.phone && (formData.phone || "").length > 0 ? "success" : ""} ${(formData.phone || "").length > 0 ? "filled" : ""}`}
                      />
                      {touched.phone && !errors.phone && (formData.phone || "").length > 0 && (
                        <CheckCircle className="w-5 h-5 co-success-icon" />
                      )}
                    </div>
                    {errors.phone && (
                      <div className="co-error-msg">
                        <AlertCircle className="w-4 h-4" />
                        {errors.phone}
                      </div>
                    )}
                  </div>
                </div>

                {/* Payment Options */}
                <div ref={paymentSectionRef}>
                  <label className="co-po-label">
                    Choose Payment Method:
                  </label>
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
                        <div className="co-pc-desc">
                          Secure payment • Instant confirmation
                        </div>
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
                        <div className="co-pc-title">
                          ₹{doctorData?.professional?.consultationFees} Pay at Clinic
                        </div>
                        <div className="co-pc-desc">
                          Pay directly at the clinic
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="co-confirm-btn-wrapper" style={{ opacity: 0, animation: "slideUpIn 0.5s ease 0.6s forwards" }}>
                  <div className="co-mobile-fee">
                    ₹{doctorData?.professional?.consultationFees || "500"}
                  </div>
                  <div className="co-confirm-btn-container">
                    {/* Form overlay shown while submitting */}
                    {isSubmitting && <div className="co-form-overlay" />}

                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting || isSuccess || !isFormValid()}
                      className={`co-confirm-btn ${isSubmitting ? 'loading' : ''} ${isSuccess ? 'success' : ''}`}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="co-cb-spinner" />
                          <span>
                            {selectedPayment === "online"
                              ? "Redirecting to payment..."
                              : "Processing..."}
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
                  <div className="co-success-panel" ref={successPanelRef}>
                    {/* Success Icon */}
                    <div className="co-sp-icon-wrap">
                      <Check className="co-sp-icon" strokeWidth={3} />
                    </div>

                    {/* Title */}
                    <div className="co-sp-title">
                      {selectedPayment === "online"
                        ? "Booking & Payment Confirmed"
                        : "Booking Confirmed"}
                    </div>

                    <p>Booking reference {bookingId}</p>
                    <div className="co-sp-msg">
                      {selectedPayment === "online"
                        ? "Your appointment is fully paid and confirmed."
                        : `Please pay ₹${doctorData?.professional?.consultationFees || "500"} at the clinic during your visit. A reminder will be sent before your appointment.`}
                    </div>

                    {/* Appointment Mini-Card */}
                    <div className="co-sp-mini-card">
                      <div className="co-sp-row">
                        <div className="co-sp-row-icon">
                          <Calendar size={20} />
                        </div>
                        <div className="co-sp-row-content">
                          <div className="co-sp-row-label">Date</div>
                          <div className="co-sp-row-val">{formatDate(date)}</div>
                        </div>
                      </div>

                      <div className="co-sp-row">
                        <div className="co-sp-row-icon">
                          <Clock size={20} />
                        </div>
                        <div className="co-sp-row-content">
                          <div className="co-sp-row-label">Time</div>
                          <div className="co-sp-row-val">{time}</div>
                        </div>
                      </div>

                      <div className="co-sp-row">
                        <div className="co-sp-row-icon">
                          <User size={20} />
                        </div>
                        <div className="co-sp-row-content">
                          <div className="co-sp-row-label">Doctor</div>
                          <div className="co-sp-row-val">
                            Dr. {doctorData?.firstName} {doctorData?.lastName}
                          </div>
                        </div>
                      </div>

                      <div className="co-sp-row">
                        <div className="co-sp-row-icon">
                          <MapPin size={20} />
                        </div>
                        <div className="co-sp-row-content">
                          <div className="co-sp-row-label">Clinic</div>
                          <div className="co-sp-row-val">
                            {doctorData?.clinicInfos?.clinicName}, {doctorData?.clinicInfos?.clinicCity}
                          </div>
                        </div>
                      </div>

                      {/* Payment Status Badge */}
                      <div className={`co-sp-badge ${selectedPayment === "online" ? "paid" : "clinic"}`}>
                        {selectedPayment === "online"
                          ? <><CheckCircle size={16} /> Paid Online — ₹{doctorData?.professional?.consultationFees || "500"}</>
                          : <><Clock size={16} /> Pay at Clinic — ₹{doctorData?.professional?.consultationFees || "500"}</>}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="co-sp-actions">
                      {/* Primary */}
                      <button
                        className="co-sp-btn-primary"
                        onClick={() => {
                          const event = {
                            title: `Doctor Appointment - Dr. ${doctorData?.firstName} ${doctorData?.lastName}`,
                            details: `Consultation at ${doctorData?.clinicInfos?.clinicName}`,
                          };
                          window.open(
                            `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&details=${encodeURIComponent(event.details)}`,
                            "_blank"
                          );
                        }}
                        style={{ animationDelay: "0.7s" }}
                      >
                        <Calendar size={20} /> Add to Calendar
                      </button>

                      {/* Secondary Row */}
                      <div className="co-sp-secondary-row">
                        <button
                          className="co-sp-btn-secondary"
                          onClick={() => window.open(
                            `https://maps.google.com/?q=${encodeURIComponent(
                              `${doctorData?.clinicInfos?.clinicName} ${doctorData?.clinicInfos?.clinicAddress} ${doctorData?.clinicInfos?.clinicCity}`
                            )}`, "_blank"
                          )}
                          style={{ animationDelay: "0.8s" }}
                        >
                          <MapPin size={18} className="co-sp-btn-icon" /> Get Directions
                        </button>

                        <button
                          className="co-sp-btn-secondary"
                          onClick={() => navigate("/booking-details")}
                          style={{ animationDelay: "0.9s" }}
                        >
                          <CheckCircle size={18} className="co-sp-btn-icon" /> My Appointments
                        </button>
                      </div>

                      {/* Tertiary Link */}
                      <button
                        className="co-sp-btn-tertiary"
                        onClick={() => navigate("/")}
                        style={{ animationDelay: "1s" }}
                      >
                        Book another appointment →
                      </button>
                    </div>
                  </div>
                )}


                {/* Trust Badges */}
                {!isSuccess && (
                  <div className="co-trust-badges" style={{ opacity: 0, animation: "slideUpIn 0.5s ease 0.7s forwards" }}>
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
            
            <div className={`co-auto-save ${isSaving ? 'visible' : ''}`}>
              <Check className="w-3.5 h-3.5 text-teal-600" /> Draft saved
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast.show && (
        <div className={`co-toast-container ${toast.type === 'payment_error' ? 'error' : toast.type}`}>
          {toast.type === "error" && <XCircle size={22} className="co-toast-icon" style={{ color: '#ef4444' }} />}
          {toast.type === "payment_error" && <XCircle size={22} className="co-toast-icon" style={{ color: '#ef4444' }} />}
          {toast.type === "success" && <CheckCircle size={22} className="co-toast-icon" style={{ color: '#22c55e' }} />}
          {toast.type === "info" && <Info size={22} className="co-toast-icon" style={{ color: '#3b82f6' }} />}
          <div className="co-toast-content">
            <div className="co-toast-title">{toast.title}</div>
            <div className="co-toast-msg">{toast.message}</div>
            {toast.type === "payment_error" && (
              <div className="co-toast-actions">
                <button
                  className="co-toast-btn-retry"
                  onClick={() => {
                    setToast(prev => ({ ...prev, show: false }));
                    setPaymentError(false);
                    if (pendingPaymentData) setShowPaymentModal(true);
                  }}
                >
                  Retry
                </button>
                <button
                  className="co-toast-btn-clinic"
                  onClick={handleSwitchToClinic}
                >
                  Pay at Clinic
                </button>
              </div>
            )}
          </div>
          <button className="co-toast-close" onClick={() => setToast({ ...toast, show: false })}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* ── Custom Payment Modal ── */}
      {showPaymentModal && (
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
              <div className="pm-amount">
                ₹{doctorData?.professional?.consultationFees || "500"}
              </div>
              <div className="pm-subtext">
                Consultation fee for Dr.&nbsp;
                {doctorData?.firstName} {doctorData?.lastName}
              </div>

              {/* Payment Method Buttons */}
              <div className="pm-methods">
                <button
                  className="pm-method-btn"
                  onClick={() => handlePayWithMethod("upi")}
                >
                  <Smartphone size={20} className="pm-method-icon" />
                  <span>UPI / GPay / PhonePe</span>
                </button>

                <button
                  className="pm-method-btn"
                  onClick={() => handlePayWithMethod("card")}
                >
                  <CreditCard size={20} className="pm-method-icon" />
                  <span>Credit / Debit Card</span>
                </button>

                <button
                  className="pm-method-btn"
                  onClick={() => handlePayWithMethod("wallet")}
                >
                  <Wallet size={20} className="pm-method-icon" />
                  <span>Wallet (Paytm, Amazon Pay&hellip;)</span>
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="pm-footer">
              <Lock size={14} />
              <span>Your payment is secured with 256-bit encryption</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentDetails;
