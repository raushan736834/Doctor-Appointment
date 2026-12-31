import Shimmer from "../Shimmer/Shimmer";
import RescheduleRequests from "./RescheduleRequests";
import PaymentHistory from "./PaymentHistory";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { invalidateVisits } from "../../query/client";
import { useState, useEffect } from "react";
import { useApiService, useAuthWithAxios } from "../../hooks/useAuthWithAxios";
import RescheduleModal from "../DoctorComponent/RescheduleModal";
import { cancelAppointment } from "../../constants/Method";
import { useToast } from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { Wallet, Search, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import VisitArtwork from "./VisitArtwork";
import "./BookingDetails.css";
import { ROLES } from "../../constants/slots";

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
  const [checking, setChecking] = useState(null);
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
  const { data, isError, refetch, isFetching } = useQuery({
    queryKey: ["bookings", email, activeTab, page - 1, 6],
    staleTime: 0,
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

  const handleCancel = async (appointment) => {
    if (checking) return;
    setChecking(appointment.appointmentId);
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
    } finally {
      setChecking(null);
    }
    setSelectedAppointment(appointment);
    setShowCancelModal(true);
  };

  const handleConfirmCancel = async () => {
    if (!selectedAppointment || isLoading) return;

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
        publishComment: !!reviewData.publishComment,
      };

      const response = await api.post("/api/ratings", ratingPayload);

      if (response?.success || typeof response === "string") {
        client.invalidateQueries({queryKey: ["directory"]});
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

  const filters = { ALL:"All", ACTIVE:"Upcoming", PAST:"Past", COMPLETED:"Completed", CANCELLED:"Cancelled", NO_SHOW:"Missed", EXPIRED:"Expired" };
  const choose = filter => { setPage(1); setActiveTab(filter); };
  const pages = current?.totalPages || 0;
  const changePage = next => {
    setPage(next);
    document.getElementById("bk-filters")?.scrollIntoView?.({block:"start"});
  };

  return (
    <div className="bk-page">
      <div className="bk-wrap">
        <header className="bk-hero">
          <div>
            <h1>My Appointments</h1>
            <p>Manage upcoming visits and access your care history.</p>
            <div className="bk-tools">
              {!suspended && <Link className="bk-btn bk-primary" to="/"><Search size={18}/>Find a doctor</Link>}
              <button className="bk-btn" aria-expanded={payments} onClick={()=>togglePayments(!payments)}>
                <Wallet size={17}/>Online payments
              </button>
            </div>
          </div>
          <VisitArtwork/>
        </header>
        {payments && <PaymentHistory key={email}/>}
        {!suspended&&<RescheduleRequests email={email}/>}
      {tickets.data?.length>0&&<section aria-live="polite" className="mx-auto max-w-7xl px-5 pt-5">
        {tickets.data.map(t=><div key={t.id} className="mb-2 rounded-2xl bg-teal-900 p-5 text-white">
          <strong>Today · {t.time.slice(0,5)} {t.token?" · Token "+String(t.token).padStart(2,"0"):""}</strong>
          <p>{t.phase==="CALLED"&&!t.paused?"Your turn. Please proceed to the consultation room.":t.phase.replaceAll("_"," ").toLowerCase()}
          {t.paused&&!["COMPLETED","NO_SHOW","IN_CONSULTATION"].includes(t.phase)?" · Queue paused":""}</p>
          {tickets.isError&&<small>Updates interrupted. Showing last known status.</small>}
        </div>)}
      </section>}

        <div className="bk-filters" id="bk-filters" role="group" aria-label="Filter appointments">
          {Object.entries(filters).map(([key,label])=>
            <button key={key} aria-pressed={activeTab===key} onClick={()=>choose(key)}>{label}</button>)}
        </div>
        <div className="bk-count">
          <span role="status">{!current ? "Loading appointments…" : isError ? "Appointments unavailable" :
            (data.totalElements ?? rows.length)+" appointment"+((data.totalElements ?? rows.length)===1?"":"s")}</span>
          <button disabled={isFetching} onClick={()=>refetch()}><RefreshCw size={14}/> Refresh</button>
        </div>
        {!current && !isError && <div className="bk-grid" aria-hidden="true">{[1,2,3,4].map(i=><Shimmer key={i} variant="booking" silent panel/>)}</div>}
        {isError && <div className="bk-empty" role="alert">Could not load appointments. <button className="bk-btn" onClick={()=>refetch()}>Retry</button></div>}
        {current && !isError && <BookingHistory key={activeTab+page} rows={rows} suspended={suspended}
          handleCancel={handleCancel} checking={checking} handleReschedule={handleReschedule}
          handleReview={handleReview} reset={activeTab!=="ALL" ? ()=>choose("ALL") : null}/>}
        {pages>1 && <nav className="bk-pages" aria-label="Appointments">
          <button className="bk-btn" disabled={page===1} onClick={()=>changePage(page-1)}><ChevronLeft size={16}/>Previous</button>
          <span>Page {page} of {pages}</span>
          <button className="bk-btn" disabled={page>=pages} onClick={()=>changePage(page+1)}>Next<ChevronRight size={16}/></button>
        </nav>}
      </div>
      {/* Cancel Modal */}
      {showCancelModal && (
        <CancelBookingDialog busy={isLoading}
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
