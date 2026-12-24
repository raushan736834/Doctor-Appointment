import PaymentHistory from "./PaymentHistory";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { invalidateVisits } from "../../query/client";
import { useState, useEffect } from "react";
import { useApiService, useAuthWithAxios } from "../../hooks/useAuthWithAxios";
import RescheduleModal from "../DoctorComponent/RescheduleModal";
import { cancelAppointment } from "../../constants/Method";
import { useToast } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { ROLES } from "../../constants/slots";
import UpcomingBookings from "./UpcomingBookings";
import BookingHistory from "./BookingHistory";
import CancelBookingDialog from "./CancelBookingDialog";
import AppointmentReviewDialog from "./AppointmentReviewDialog";

const BookedAppointments = () => {
  const { user } = useAuthWithAxios();
  const email = user?.email;
  const suspended = user?.userStatus === "SUSPENDED";
  const [payments, togglePayments] = useState(false);
  const toast = useToast();
  const api = useApiService();
  const navigate = useNavigate();
  const tickets=useQuery({
    queryKey:["bookings","queue",email],
    enabled:!!email,
    queryFn:async ({signal})=>(await api.get("/appointment/user/queue",{},{signal})).data,
    refetchInterval:5000,
    staleTime:0,
    gcTime:0
  });
  const [isLoading, setIsLoading] = useState(false);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [activeTab, setActiveTab] = useState("ALL");
  const [reviewData, setReviewData] = useState({
    rating: 0,
    review: "",
    anonymous: false,
  });

  const [page, setPage] = useState(1);
  const client = useQueryClient();
  const { data, isError, refetch } = useQuery({
    queryKey: ["bookings", activeTab, page - 1, 6],
    queryFn: async () => {
      const result = await api.get("/appointment/user/appointments", {
        filter: activeTab,
        page: page - 1,
        size: 6,
      });
      if (result?.success === false || !Array.isArray(result?.data?.content)) throw new Error("Invalid page");
      return result.data;
    },
  });
  const current = isError ? { error: true } : data;
  const rows = current?.content || [];
  const fetchAllAppointments = () => invalidateVisits(client);
  useEffect(() => {
    if (data && page > Math.max(1, data.totalPages)) setPage(Math.max(1, data.totalPages));
  }, [page, data]);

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
      const policy = await api.get(
        `/appointment/user/appointments/${appointment.appointmentId}/cancellation-policy`,
      );
      if (!policy.data?.eligible) {
        toast({ status: "warning", title: "This appointment cannot be cancelled." });
        return;
      }
    } catch {
      toast({ status: "error", title: "Could not check cancellation eligibility." });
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
        setSelectedAppointment(null);
      },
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
      anonymous: appointment.anonymous || false,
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
        anonymous: reviewData.anonymous || false,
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
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button disabled={page >= pages} onClick={() => setPage(page + 1)}>
        Next
      </button>
    </nav>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {tickets.data?.length>0&&<section aria-live="polite" className="mx-auto max-w-7xl px-5 pt-5">
        {tickets.data.map(t=><div key={t.id} className="mb-2 rounded-2xl bg-teal-900 p-5 text-white">
          <strong>Today · {t.time.slice(0,5)} {t.token?" · Token "+String(t.token).padStart(2,"0"):""}</strong>
          <p>{t.phase==="CALLED"&&!t.paused?"Your turn. Please proceed to the consultation room.":t.phase.replaceAll("_"," ").toLowerCase()}
          {t.paused&&!["COMPLETED","NO_SHOW","IN_CONSULTATION"].includes(t.phase)?" · Queue paused":""}</p>
          {tickets.isError&&<small>Updates interrupted. Showing last known status.</small>}
        </div>)}
      </section>}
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
                <p className="text-lg text-gray-600">Manage your healthcare journey with ease</p>
              </div>
              <div className="hidden md:flex items-center space-x-4">
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-800">{totalAppointmentsCount}</div>
                  <div className="text-sm text-gray-500">Matching appointments</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-4">
        <div className="flex flex-wrap gap-2 my-6">
          {["ALL", "ACTIVE", "PAST", "COMPLETED", "CANCELLED", "EXPIRED"].map((filter) => (
            <button
              key={filter}
              aria-pressed={activeTab === filter}
              className="rounded-full px-4 py-2 bg-white aria-pressed:bg-blue-700 aria-pressed:text-white"
              onClick={() => {
                setPage(1);
                setActiveTab(filter);
              }}
            >
              {filter === "ACTIVE" ? "Upcoming" : filter[0] + filter.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
        {!current && <p role="status">Loading appointments…</p>}
        {current?.error && (
          <p role="alert">
            Could not load appointments. <button onClick={() => refetch()}>Retry</button>
          </p>
        )}
        <button
          className="text-indigo-700 underline my-3"
          aria-expanded={payments}
          onClick={() => togglePayments(!payments)}
        >
          Online payments
        </button>
        {payments && <PaymentHistory key={email} />}
        {activeTab === "ALL" && (
          <p>Open Upcoming to cancel{suspended ? "" : " or reschedule"} an active appointment.</p>
        )}

        {/* Upcoming Appointments Section */}
        {current && !current.error && activeTab === "ACTIVE" && (
          <UpcomingBookings
            rows={rows}
            getStatusStyle={getStatusStyle}
            getDaysUntil={getDaysUntil}
            formatDate={formatDate}
            suspended={suspended}
            handleReschedule={handleReschedule}
            handleCancel={handleCancel}
            pagination={pagination}
          />
        )}

        {/* Past Appointments Section */}
        {current && !current.error && activeTab !== "ACTIVE" && (
          <BookingHistory
            rows={rows}
            getStatusStyle={getStatusStyle}
            formatDate={formatDate}
            suspended={suspended}
            handleReview={handleReview}
            pagination={pagination}
          />
        )}
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <CancelBookingDialog
          selectedAppointment={selectedAppointment}
          setShowCancelModal={setShowCancelModal}
          handleConfirmCancel={handleConfirmCancel}
        />
      )}

      {/* Review Modal */}
      {showReviewModal && (
        <AppointmentReviewDialog
          selectedAppointment={selectedAppointment}
          setReviewData={setReviewData}
          reviewData={reviewData}
          setShowReviewModal={setShowReviewModal}
          isLoading={isLoading}
          handleSubmitReview={handleSubmitReview}
        />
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
