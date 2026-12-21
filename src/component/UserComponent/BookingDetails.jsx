import PaymentHistory from "./PaymentHistory";
import React, { useState, useEffect } from "react";
import { Calendar, Stethoscope, X, Edit3, MapPin, Star } from "lucide-react";
import { useApiService, useAuthWithAxios } from "../../hooks/useAuthWithAxios";
import RescheduleModal from "../DoctorComponent/RescheduleModal";
import { cancelAppointment } from "../../constants/Method";
import { useToast } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import defaultImage from "../../assets/img/defaultClinicImage.jpg";
import { ROLES } from "../../constants/slots";

const BookedAppointments = () => {
  const { user } = useAuthWithAxios();
  const email = user?.email;
  const suspended=user?.userStatus==="SUSPENDED";
  const [payments,togglePayments]=useState(false);
  const toast = useToast();
  const api = useApiService();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);


  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [activeTab, setActiveTab] = useState("ALL");
  const [reviewData, setReviewData] = useState({
    rating: 0,
    review: "",
    anonymous: false
  });
  
  const [page, setPage] = useState(1);
  const [revision, reload] = React.useReducer(n => n + 1, 0);
  const [result, setResult] = useState(null);
  const key = JSON.stringify([email, activeTab, page, revision]);
  const current = result?.key === key ? result : null;
  const rows = current?.content || [];
  const fetchAllAppointments = () => reload();

  useEffect(() => {
    let active = true;
    api.get("/appointment/user/appointments", {filter: activeTab, page: page - 1, size: 6})
      .then(({data}) => {
        if (!active) return;
        if (!Array.isArray(data?.content)) throw new Error("Invalid page");
        if (page > Math.max(1, data.totalPages)) setPage(Math.max(1, data.totalPages));
        else setResult({...data, key});
      })
      .catch(() => { if (active) setResult({key, error:true}); });
    return () => { active = false; };
  }, [key, api, activeTab, page]);

  const getStatusStyle = (status) => {
    switch (status) {
      case "BOOKED":
        return "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25";
      case "RESCHEDULED":
        return "bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/25";
      case "CANCELLED":
        return "bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-lg shadow-red-500/25";
      case "COMPLETED":
        return "bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/25";
      default:
        return "bg-gradient-to-r from-gray-500 to-slate-500 text-white shadow-lg shadow-gray-500/25";
    }
  };

  const handleCancel = async (appointment) => {
    try {
      const policy = await api.get(`/appointment/user/appointments/${appointment.appointmentId}/cancellation-policy`);
      if (!policy.data?.eligible) {
        toast({status:"warning", title:"This appointment cannot be cancelled."});
        return;
      }
    } catch {
      toast({status:"error", title:"Could not check cancellation eligibility."});
      return;
    }
    setSelectedAppointment(appointment);
    setShowCancelModal(true);
  };

  const handleConfirmCancel = async () => {
    
    if (!selectedAppointment) return;

    await cancelAppointment(
      selectedAppointment,
      toast,
      setIsLoading,
      api,
      () => {
        // Success callback
        fetchAllAppointments();
        setSelectedAppointment(null);
      },
      (error) => {
        // Error callback
        console.warn("Request failed");
        setSelectedAppointment(null);
      }
    );
    setShowCancelModal(false);
  };

  const handleReschedule = (appointment) => {
    setSelectedAppointment(appointment);
    setShowRescheduleModal(true);
  };

  const handleRescheduleSuccess = (updatedAppointment) => {
    setShowRescheduleModal(false);
    
    fetchAllAppointments();
  };

  const handleReview = (appointment) => {
    setSelectedAppointment(appointment);
    setReviewData({
      rating: appointment.rating || 0,
      review: appointment.review || "",
      anonymous: appointment.anonymous || false
    });
    setShowReviewModal(true);
  };

  const handleSubmitReview = async () => {
    if (!selectedAppointment || reviewData.rating === 0) return;

    setIsLoading(true);
    try {
      const ratingPayload = {
        appointmentId: selectedAppointment.appointmentId,
        rating: reviewData.rating,
        review: reviewData.review || null,
        anonymous: reviewData.anonymous || false
      };

      const response = await api.post("/api/ratings", ratingPayload);

      if (response?.success || typeof response === "string") {
        fetchAllAppointments();
        toast({
          position: "top-center",
          title: "Review Submitted Successfully!",
          description: "Thank you for your feedback.",
          status: "success",
          duration: 2000,
          isClosable: true,
        });

        setShowReviewModal(false);
        setReviewData({ rating: 0, review: "", anonymous: false });
      }
    } catch (error) {
      console.warn("Request failed");
      toast({
        position: "top-center",
        title: "Failed to Submit Review",
        description: error.response?.data?.message || error.message || "Please try again later.",
        status: "error",
        duration: 2000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const getDaysUntil = (dateString) => {
    const today = new Date();
    const appointmentDate = new Date(dateString);
    const diffTime = appointmentDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Tomorrow";
    if (diffDays > 0) return `In ${diffDays} days`;
    return "Past";
  };

  const totalAppointmentsCount = current?.totalElements ?? "–";
  const pages = current?.totalPages || 0;
  const pagination = pages > 1 && (
    <nav className="flex items-center justify-center gap-4 py-6" aria-label="Appointments">
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
    </nav>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10"></div>
        <div className="relative backdrop-blur-xl bg-white/70 border-b border-white/20">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-gray-900 via-blue-800 to-purple-800 bg-clip-text text-transparent mb-2 leading-[1.2] pb-2">
                  My Appointments
                </h1>
                <p className="text-lg text-gray-600">
                  Manage your healthcare journey with ease
                </p>
              </div>
              <div className="hidden md:flex items-center space-x-4">
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-800">
                    {totalAppointmentsCount}
                  </div>
                  <div className="text-sm text-gray-500">Matching appointments</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-4">
        <div className="flex flex-wrap gap-2 my-6">
          {["ALL","ACTIVE","PAST","COMPLETED","CANCELLED","EXPIRED"].map(filter =>
            <button key={filter} aria-pressed={activeTab === filter}
              className="rounded-full px-4 py-2 bg-white aria-pressed:bg-blue-700 aria-pressed:text-white"
              onClick={() => {setPage(1);setActiveTab(filter)}}>
              {filter === "ACTIVE" ? "Upcoming" : filter[0] + filter.slice(1).toLowerCase()}
            </button>)}
        </div>
        {!current && <p role="status">Loading appointments…</p>}
        {current?.error && <p role="alert">Could not load appointments. <button onClick={reload}>Retry</button></p>}
        <button className="text-indigo-700 underline my-3" aria-expanded={payments} onClick={()=>togglePayments(!payments)}>Online payments</button>
        {payments&&<PaymentHistory key={email}/>}
        {activeTab === "ALL" && <p>Open Upcoming to cancel{suspended?"":" or reschedule"} an active appointment.</p>}

        {/* Upcoming Appointments Section */}
        {current && !current.error && activeTab === "ACTIVE" && (
          <>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {rows.map((appointment) => (
                <div
                  key={appointment.appointmentId}
                  className="group relative bg-white/70 backdrop-blur-xl rounded-3xl shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden border border-white/20 hover:scale-[1.02] hover:-translate-y-1"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                  <div className="relative p-6">
                    <div className="flex items-start justify-between mb-6">
                      <div className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusStyle(appointment.status)}`}>
                        {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-700">
                          {getDaysUntil(appointment?.appointmentDate)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 mb-6">
                      <div className="relative">
                        <div className="w-16 h-16 rounded-2xl overflow-hidden ring-4 ring-white shadow-lg">
                          <img
                            src={defaultImage}
                            alt={appointment?.doctorName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full border-2 border-white shadow-sm"></div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-gray-800 truncate">
                          {appointment?.doctorName}
                        </h3>
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Stethoscope className="w-4 h-4" />
                          <span>{appointment?.specialization}</span>
                        </div>
                        <div className="flex items-center space-x-1 mt-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-sm font-medium text-gray-700">4.2</span>
                          <span className="text-xs text-gray-500">
                            ({appointment?.yearOfExp}+ years)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 py-8">
                      <div className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                        <div className="flex items-center space-x-3">
                          <Calendar className="w-5 h-5 text-blue-600" />
                          <div>
                            <div className="font-medium text-gray-800">
                              {formatDate(appointment?.appointmentDate)}
                            </div>
                            <div className="text-sm text-gray-600">
                              {appointment?.appointmentTime}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-gray-800">
                            ₹{appointment?.consultationFees}
                          </div>
                          <div className="text-xs text-gray-500">
                            {appointment.paymentType}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center space-x-2 text-gray-600">
                          <MapPin className="w-4 h-4" />
                          <span className="truncate">{appointment?.clinicName}</span>
                        </div>
                        <div className="px-3 py-1 bg-gray-100 rounded-full text-xs font-medium text-gray-700">
                          Clinic Visit
                        </div>
                      </div>
                    </div>

                    <div className="flex space-x-3">
                      {!suspended&&<button
                        onClick={() => handleReschedule(appointment)}
                        className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-105 transition-all duration-200"
                      >
                        <Edit3 className="w-4 h-4" />
                        <span>Reschedule</span>
                      </button>}
                      <button
                        onClick={() => handleCancel(appointment)}
                        className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium shadow-lg shadow-red-500/25 hover:shadow-red-500/40 hover:scale-105 transition-all duration-200"
                      >
                        <X className="w-4 h-4" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {rows.length === 0 && (
                <div className="col-span-full text-center py-12">
                  <div className="text-6xl mb-4">📅</div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">No Upcoming Appointments</h3>
                  <p className="text-gray-600">You don't have any upcoming appointments scheduled.</p>
                </div>
              )}
            </div>

            {pagination}
          </>
        )}

        {/* Past Appointments Section */}
        {current && !current.error && activeTab !== "ACTIVE" && (
          <>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {rows.map((appointment) => (
                <div
                  key={appointment.appointmentId}
                  className="group relative bg-white/70 backdrop-blur-xl rounded-3xl shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden border border-white/20 hover:scale-[1.02] hover:-translate-y-1"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-indigo-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                  <div className="relative p-6">
                    <div className="flex items-start justify-between mb-6">
                      <div className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusStyle(appointment.status)}`}>
                        {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                      </div>
                      {appointment.rating && appointment.review && (
                        <div className="flex items-center space-x-1 bg-yellow-50 px-3 py-1 rounded-full border border-yellow-200">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-sm font-semibold text-gray-700">{appointment.rating}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-4 mb-6">
                      <div className="relative">
                        <div className="w-16 h-16 rounded-2xl overflow-hidden ring-4 ring-white shadow-lg">
                          <img
                            src={defaultImage}
                            alt={appointment?.doctorName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-gray-800 truncate">
                          {appointment?.doctorName}
                        </h3>
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Stethoscope className="w-4 h-4" />
                          <span>{appointment?.specialization}</span>
                        </div>
                        <div className="flex items-center space-x-1 mt-1">
                          <span className="text-xs text-gray-500">
                            {appointment?.yearOfExp}+ years experience
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 py-4">
                      <div className="flex items-center justify-between p-3 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border border-purple-100">
                        <div className="flex items-center space-x-3">
                          <Calendar className="w-5 h-5 text-purple-600" />
                          <div>
                            <div className="font-medium text-gray-800">
                              {formatDate(appointment?.appointmentDate)}
                            </div>
                            <div className="text-sm text-gray-600">
                              {appointment?.appointmentTime}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-gray-800">
                            ₹{appointment?.consultationFees}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <MapPin className="w-4 h-4" />
                        <span className="truncate">{appointment?.clinicName}</span>
                      </div>
                    </div>

                    {appointment.rating && appointment.review ? (
                      <div className="mt-4 p-4 bg-gradient-to-r from-yellow-50 to-amber-50 rounded-xl border border-yellow-200">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-4 h-4 ${
                                  star <= appointment.rating
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-gray-300"
                                }`}
                              />
                            ))}
                          </div>
                          {appointment.anonymous && (
                            <span className="text-xs text-gray-500 italic">Anonymous</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-700 italic">"{appointment.review}"</p>
                      </div>
                    ) : !suspended && appointment.status === "COMPLETED" ? (
                      <button
                        onClick={() => handleReview(appointment)}
                        className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-yellow-400 to-amber-500 text-white rounded-xl font-medium shadow-lg shadow-yellow-500/25 hover:shadow-yellow-500/40 hover:scale-105 transition-all duration-200"
                      >
                        <Star className="w-4 h-4" />
                        <span>Rate & Review</span>
                      </button>
                    ) : (
                      <div className="w-full py-3 text-center text-sm text-gray-500">
                        {appointment.status.replaceAll("_", " ")}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {rows.length === 0 && (
                <div className="col-span-full text-center py-12">
                  <div className="text-6xl mb-4">📋</div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">No matching appointments</h3>
                  <p className="text-gray-600">Try another filter.</p>
                </div>
              )}
            </div>

            {pagination}
          </>
        )}
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/90 backdrop-blur-xl rounded-3xl max-w-md w-full p-6 shadow-2xl border border-white/20">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <X className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Cancel Appointment</h3>
              <p className="text-gray-600">
                Are you sure you want to cancel your appointment with{" "}
                <span className="font-semibold text-gray-800">{selectedAppointment?.doctorName}</span>?
              </p>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <p className="text-sm text-red-800">
                <strong>Note:</strong> Cancellation less than 24 hours before the appointment may incur charges.
              </p>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 px-6 py-3 border-2 bg-white border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-100 transition-colors"
              >
                Keep Appointment
              </button>
              <button
                onClick={handleConfirmCancel}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium shadow-lg hover:shadow-red-500/40 transition-all"
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/90 backdrop-blur-xl rounded-3xl max-w-md w-full p-6 shadow-2xl border border-white/20">
            <div className="mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Star className="w-8 h-8 text-white fill-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2 text-center">
                Rate Your Experience
              </h3>
              <p className="text-gray-600 text-center">
                How was your appointment with{" "}
                <span className="font-semibold text-gray-800">{selectedAppointment?.doctorName}</span>?
              </p>
            </div>

            <div className="flex justify-center space-x-2 mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setReviewData({ ...reviewData, rating: star })}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-10 h-10 ${
                      star <= reviewData.rating
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300 hover:text-yellow-300"
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Share your experience (optional)
              </label>
              <textarea
                value={reviewData.review}
                onChange={(e) => {
                  const reviewText = e.target.value;
                  if (reviewText.length <= 1000) {
                    setReviewData({ ...reviewData, review: reviewText });
                  }
                }}
                placeholder="Tell us about your appointment..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent resize-none"
                rows="4"
                maxLength={1000}
              />
              <div className="text-right text-xs text-gray-500 mt-1">
                {reviewData.review.length}/1000 characters
              </div>
            </div>

            <div className="mb-6">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reviewData.anonymous}
                  onChange={(e) => setReviewData({ ...reviewData, anonymous: e.target.checked })}
                  className="w-4 h-4 text-yellow-400 border-gray-300 rounded focus:ring-yellow-400"
                />
                <span className="text-sm text-gray-700">Submit as anonymous</span>
              </label>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowReviewModal(false);
                  setReviewData({ rating: 0, review: "", anonymous: false });
                }}
                disabled={isLoading}
                className="flex-1 px-6 py-3 border-2 bg-white border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitReview}
                disabled={reviewData.rating === 0 || isLoading}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-yellow-400 to-amber-500 text-white rounded-xl font-medium shadow-lg hover:shadow-yellow-500/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Submitting...</span>
                  </>
                ) : (
                  <span>Submit Review</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modern Reschedule Modal */}
      {showRescheduleModal && (
        <RescheduleModal
          selectedAppointment={selectedAppointment}
          onClose={() => {
            setShowRescheduleModal(false);
            setSelectedAppointment(null);
          }}
          onRescheduleSuccess={handleRescheduleSuccess}
          rescheduledBy={ROLES.user}
        />
      )}
    </div>
  );
};

export default BookedAppointments;