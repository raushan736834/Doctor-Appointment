import React, { useEffect, useState, useMemo } from "react";
import { useBookedSlots } from "../../hooks/useBookedSlots";
import {
  MapPin,
  Star,
  Calendar,
  Clock,
  Phone,
  Mail,
  Award,
  Stethoscope,
  GraduationCap,
  Building2,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  UserCircle,
  MessageSquare,
  CalendarCheck,
  ShieldCheck,
  ExternalLink,
  ArrowLeft
} from "lucide-react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import useDate from "../../hooks/useDate";
import DoctorProfileShimmer from "../Shimmer/DoctorProfileShimmer";
import { useApiService } from "../../hooks/useAuthWithAxios";
import { useAuth } from "../../component/GlobalComponent/AuthProvider";
import defaultImage from "../../assets/img/defaultClinicImage.jpg";
import { useSlots } from "../../hooks/useSlots";
import "./DoctorProfile.css";

const FETCH_DOCTOR_DATA = "/api/public/getDoctor";

const DoctorProfile = ({
  reviewsData = null,
  onCall = () => {},
  onMessage = () => {},
}) => {
  const defaultReviews = [
    {
      name: "Priya Sharma",
      rating: 5,
      comment: "Excellent consultation and very knowledgeable in treatments.",
    },
    {
      name: "Rajesh Kumar",
      rating: 4,
      comment: "Good experience, doctor explained everything clearly.",
    },
    {
      name: "Anita Singh",
      rating: 5,
      comment: "Very patient and caring. Highly recommend!",
    },
  ];

  const generateNext14Days = () => {
    const days = [];
    const today = new Date();

    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);

      const formattedDate = date.toLocaleDateString("en-US", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });

      days.push({
        date: formattedDate,
        dateObj: date,
        available: false,
        slots: [],
        timeRange: "Loading...",
      });
    }
    return days;
  };

  const defaultAvailability = {
    dates: generateNext14Days(),
  };

  const reviews = reviewsData || defaultReviews;
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState(null);
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);
  const [doctor, setDoctor] = useState(null);
  const [availability, setAvailability] = useState([]);
  const param = useParams();
  const id = param.doctorId;
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const suspended=user?.userStatus==="SUSPENDED";
  const { setData } = useDate();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isAboutExpanded, setIsAboutExpanded] = useState(false);
  const api = useApiService();
  const [processedAvailability, setProcessedAvailability] =
    useState(defaultAvailability);

  // Function to convert availability data and determine which dates are available
  // Note: Slots are now fetched from backend, not generated here
  const processAvailabilityData = (availData) => {
    if (!availData || !Array.isArray(availData)) return generateNext14Days();

    const dayNames = [
      "SUNDAY",
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
    ];
    const processed = [];
    const today = new Date();

    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dayName = dayNames[date.getDay()];

      const formattedDate = date.toLocaleDateString("en-US", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });

      // Find availability for this day
      const dayAvailability = availData.find((av) => av.days === dayName);

      if (dayAvailability && !dayAvailability.isClosedToday) {
        processed.push({
          date: formattedDate,
          dateObj: date,
          available: true,
          timeRange: `${dayAvailability.open} - ${dayAvailability.close}`,
        });
      } else {
        processed.push({
          date: formattedDate,
          dateObj: date,
          available: false,
          timeRange:
            dayAvailability && dayAvailability.isClosedToday
              ? "Closed"
              : "Not Available",
        });
      }
    }
    return processed;
  };

  // FIXED: Properly memoize the date object
  const bookedSlotsDate = useMemo(() => {
    if (!selectedDate || !processedAvailability?.dates) return null;

    // Find the dateObj from processedAvailability that matches selectedDate
    const selectedDateObj = processedAvailability.dates.find(
      (d) => d.date === selectedDate
    );

    if (!selectedDateObj || !selectedDateObj.dateObj) return null;

    return selectedDateObj.dateObj;
  }, [selectedDate, processedAvailability]);

  // Fetch all slots for the selected date from backend
  const {
    slots: allSlots,
    isLoading: slotsLoading,
    error: slotsError,
  } = useSlots(id, bookedSlotsDate);

  // Fetch booked slots for the selected date
  const { bookedSlots, isLoading: bookedSlotsLoading } = useBookedSlots(
    id,
    bookedSlotsDate
  );
  

  // Combine loading states
  const isLoadingSlots = slotsLoading || bookedSlotsLoading;

  // Calculate average rating from reviews
  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, review) => sum + review.rating, 0) /
          reviews.length
        ).toFixed(1)
      : "4.8";

  // Helper function to generate about text
  const generateAboutText = (doctor) => {
    if (!doctor) return "Doctor information not available.";
    const firstName = doctor?.firstName || "";
    const lastName = doctor?.lastName || "";
    const fullName = (firstName + " " + lastName).trim() || "Doctor";
    const specialization =
      doctor?.professional?.specialization || "General Practice";
    const experience = doctor?.professional?.yearOfExp || 0;
    return `Dr. ${fullName} is an experienced ${specialization} practitioner with ${experience} years of 
    dedicated service. Specializing in comprehensive healthcare, the doctor provides personalized care focusing on evidence-based treatments 
    and patient-centered approaches for optimal health outcomes.`;
  };

  // Helper function to format location
  const formatLocation = (doctor) => {
    if (!doctor) return "";
    const parts = [doctor?.locality, doctor?.city, doctor?.state].filter(
      Boolean
    );
    return parts.join(", ");
  };

  const handleBookAppointment = async () => {
    if(suspended)return;
    setError(""); // Clear any previous errors
    
    // Check if user is authenticated
    if (!isAuthenticated) {
      // Save appointment data to sessionStorage for after login
      const appointmentData = {
        doctorId: doctor?.doctorId || id,
        doctorName: doctor?.firstName + " " + doctor?.lastName || doctor?.doctorName,
        specialization: doctor?.professional?.specialization || doctor?.specialization,
        selectedDate,
        selectedPeriod,
        selectedTimeSlot,
        slotId: selectedSlotId,
      };
      
      sessionStorage.setItem("pendingAppointment", JSON.stringify(appointmentData));
      
      // Redirect to login with return path
      navigate("/auth/login", {
        state: { from: { pathname: location.pathname } },
      });
      return;
    }

    // User is authenticated, proceed with booking
    try {
      const response = await api.post("/api/slots/lock", { slotId: selectedSlotId });
      
      if (response.success) {
        const data = {
          doctorId: doctor?.doctorId || id,
          doctorName: doctor?.firstName + " " + doctor?.lastName || doctor?.doctorName,
          specialization: doctor?.professional?.specialization || doctor?.specialization,
          selectedDate,
          selectedPeriod,
          selectedTimeSlot,
          slotId: selectedSlotId,
        };
        const specialization = doctor?.professional?.specialization || doctor?.specialization;
        setData({
              doctorId: data.doctorId, owner: user?.email, heldAt: Date.now(),
          selectedDate,
          selectedTimeSlot,
          specialization,
          selectedPeriod,
          slotId: selectedSlotId,
        });
        navigate(`/appointment-details/${data.doctorId}`, { state: { data } });
      }
    } catch (err) {
      
      
      const errorMessage = err?.message || err?.data?.message || "Failed to book appointment. Please try again.";
      setError(errorMessage);
    }
  };

  // Get available time slots by filtering out booked slots from all slots
  const getAvailableTimeSlots = () => {
    if (!selectedDate || !allSlots || allSlots.length === 0) return [];

    const selectedDateObj = processedAvailability?.dates?.find(
      (d) => d.date === selectedDate
    );

    if (!selectedDateObj || !selectedDateObj.available) {
      return [];
    }

    // Filter by status first (keep only available/open slots)
    const statusAllowed = ["AVAILABLE", "OPEN", "FREE", undefined, null];
    const statusFiltered = allSlots.filter((slot) =>
      statusAllowed.includes(slot?.status)
    );

    // If there are no booked slots, return status-filtered slots
    if (!bookedSlots || bookedSlots.length === 0) {
      return statusFiltered;
    }

    // Normalize booked slots to HH:MM
    const normalizedBookedSlots = bookedSlots.map((slot) => {
      return slot.split(":").slice(0, 2).join(":");
    });

    // Filter out booked slots from status-filtered slots
    const availableSlots = statusFiltered.filter((slot) => {
      const normalizedSlotTime = (slot?.time || "")
        .split(":")
        .slice(0, 2)
        .join(":");
      return !normalizedBookedSlots.includes(normalizedSlotTime);
    });

    
    
    

    return availableSlots;
  };

  useEffect(() => {
    fetchDoctorDetails();
  }, [id]);

  // Process availability data when it changes
  useEffect(() => {
    if (availability && availability.length > 0) {
      const processed = processAvailabilityData(availability);
      setProcessedAvailability({ dates: processed });

      // Auto-select first available date
      const firstAvailable = processed.find((d) => d.available);
      if (!selectedDate && firstAvailable) {
        setSelectedDate(firstAvailable.date);
      }
    }
  }, [availability]);

  // Handle pending appointment after login
  useEffect(() => {
    const processPendingAppointment = async () => {
      // Only process if user is authenticated and doctor data is loaded
      if (suspended || !isAuthenticated || !doctor) return;

      const pendingAppointmentStr = sessionStorage.getItem("pendingAppointment");
      if (!pendingAppointmentStr) return;

      try {
        const pendingData = JSON.parse(pendingAppointmentStr);
        
        // Verify the appointment data matches current doctor
        if (pendingData.doctorId !== (doctor?.doctorId || id)) {
          sessionStorage.removeItem("pendingAppointment");
          return;
        }

        // Set the selected values from pending appointment
        setSelectedDate(pendingData.selectedDate);
        setSelectedTimeSlot(pendingData.selectedTimeSlot);
        setSelectedSlotId(pendingData.slotId);
        setSelectedPeriod(pendingData.selectedPeriod);

        // Execute the booking API call
        setError("");
        const response = await api.post("/api/slots/lock", { slotId: pendingData.slotId });
        
        if (response.success) {
          const data = {
            doctorId: doctor?.doctorId || id,
            doctorName: doctor?.firstName + " " + doctor?.lastName || doctor?.doctorName,
            specialization: doctor?.professional?.specialization || doctor?.specialization,
            selectedDate: pendingData.selectedDate,
            selectedPeriod: pendingData.selectedPeriod,
            selectedTimeSlot: pendingData.selectedTimeSlot,
            slotId: pendingData.slotId,
          };
          const specialization = doctor?.professional?.specialization || doctor?.specialization;
          setData({
              doctorId: data.doctorId, owner: user?.email, heldAt: Date.now(),
            selectedDate: pendingData.selectedDate,
            selectedTimeSlot: pendingData.selectedTimeSlot,
            specialization,
            selectedPeriod: pendingData.selectedPeriod,
            slotId: pendingData.slotId,
          });
          
          // Clear pending appointment
          sessionStorage.removeItem("pendingAppointment");
          
          // Navigate to appointment details
          navigate(`/appointment-details/${data.doctorId}`, { state: { data } });
        }
      } catch (err) {
        
        const errorMessage = err?.message || err?.data?.message || "Failed to book appointment. Please try again.";
        setError(errorMessage);
        // Clear pending appointment on error so it doesn't retry indefinitely
        sessionStorage.removeItem("pendingAppointment");
      }
    };

    processPendingAppointment();
  }, [suspended, isAuthenticated, doctor, id, api, navigate, setData]);

  const fetchDoctorDetails = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`${FETCH_DOCTOR_DATA}/${id}`);
      const data = response?.data;
      setDoctor(data);
        
      let availData = data?.clinicInfos?.operatingHours;

      if (Array.isArray(availData)) {
        setAvailability(availData);
      } else if (availData && typeof availData === "object") {
        setAvailability([availData]);
      }
    } catch (err) {
      
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <DoctorProfileShimmer />;
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-8 text-center shadow-lg">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Doctor Not Found
          </h2>
          <p className="text-gray-600">
            Unable to load doctor information. Please try again later.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dp-page-bg">
      <style>{`
        .scrollbar-thin {
          scrollbar-width: thin;
        }
        
        .scrollbar-thin::-webkit-scrollbar {
          width: 6px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 3px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #cdcdcd;
          border-radius: 3px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: #bababa;
        }
      `}</style>

      <div className="dp-page-container">
        <button className="dp-back-link" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
          Back to search results
        </button>

        <div className="dp-main-grid">
          {/* Main Profile Section */}
          <div className="dp-left-col">
            {/* Doctor Info Card - Premium Redesign */}
            <div className="dp-header-card">
              {/* Left Column: Image Area */}
              <div className="dp-left">
                <div className="dp-image-wrap">
                  {/* Status Indicator */}
                  {availability.length > 0 && (
                    <div className="dp-status">
                      <div className="dp-status-dot"></div>
                      Available Today
                    </div>
                  )}
                  
                  <img
                    src={defaultImage || doctor?.profileImage}
                    alt={doctor?.firstName}
                    className="dp-image"
                    onError={(e) => {
                      e.target.style.display = "none";
                      e.target.nextElementSibling.style.display = "flex";
                    }}
                  />
                  <div 
                    className="w-full h-full bg-gradient-to-br from-teal-400 to-teal-600 hidden items-center justify-center text-white font-bold text-5xl rounded-3xl" 
                    style={{display: (!defaultImage && !doctor?.profileImage) ? 'flex' : 'none', position: 'absolute', top: 0, left: 0}}
                  >
                    {doctor?.firstName?.charAt(0) || "D"}
                  </div>
                  
                  <div className="dp-verified">
                    <CheckCircle className="w-5 h-5 text-white" strokeWidth={3} />
                  </div>
                </div>
              </div>

              {/* Right Column: Info Area */}
              <div className="dp-right">
                <div>
                  <h1 className="dp-name">
                    Dr. {doctor?.firstName} {doctor?.lastName}
                  </h1>
                  <p className="dp-specialty mt-2">
                    <Stethoscope className="w-5 h-5" />
                    {doctor?.professional?.specialization || "General Practice"}
                  </p>
                </div>

                {/* Rating Row */}
                <div className="dp-rating-row">
                  <div className="dp-stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star 
                        key={star} 
                        className={`w-5 h-5 dp-star ${star > Math.round(averageRating || 5) ? 'empty' : ''}`} 
                      />
                    ))}
                  </div>
                  <span className="dp-score">{averageRating || "5.0"}</span>
                  <span className="dp-reviews">({reviews.length} reviews)</span>
                </div>

                {/* Meta Info Row */}
                <div className="dp-meta-row">
                  <div className="dp-meta-item">
                    <Award className="w-5 h-5 dp-meta-icon" />
                    <span>{doctor?.professional?.yearOfExp || 0} years experience</span>
                  </div>
                  {doctor?.clinicInfos?.clinicName && (
                    <div className="dp-meta-item">
                      <Building2 className="w-5 h-5 dp-meta-icon" />
                      <span>{doctor?.clinicInfos?.clinicName}</span>
                    </div>
                  )}
                  {formatLocation(doctor) && (
                    <div className="dp-meta-item">
                      <MapPin className="w-5 h-5 dp-meta-icon" />
                      <span>{formatLocation(doctor)}</span>
                    </div>
                  )}
                </div>

                {/* Consultation Fee */}
                <div>
                  <div className="dp-fee-box">
                    <span className="dp-fee-price">₹{doctor?.professional?.consultationFees || "500"}</span>
                    <span className="dp-fee-label">consultation fee</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="dp-actions">
                  <button disabled={suspended} className="dp-btn-primary" onClick={() => document.getElementById('booking-section')?.scrollIntoView({behavior: 'smooth'})}>
                    Book Appointment
                  </button>
                  <button className="dp-btn-secondary" onClick={onMessage}>
                    <MessageCircle className="w-5 h-5" />
                    Message
                  </button>
                </div>
              </div>
            </div>

            {/* About Section */}
            <div className="dp-about-section">
              <div className="dp-about-header">
                <UserCircle className="w-6 h-6 dp-about-icon" />
                <h2 className="dp-about-title">About Doctor</h2>
              </div>
              
              <div className="dp-about-text-wrap">
                <p className="dp-about-text">
                  {(() => {
                    const text = generateAboutText(doctor);
                    if (text.length > 300 && !isAboutExpanded) {
                      return (
                        <>
                          {text.substring(0, 250)}...
                          <span className="dp-about-readmore" onClick={() => setIsAboutExpanded(true)}>Read more</span>
                        </>
                      );
                    }
                    return (
                      <>
                        {text}
                        {text.length > 300 && isAboutExpanded && (
                          <span className="dp-about-readmore" onClick={() => setIsAboutExpanded(false)}> Show less</span>
                        )}
                      </>
                    );
                  })()}
                </p>
              </div>

              {/* Quick Stats */}
              <div className="dp-quick-stats">
                <div className="dp-stat-card">
                  <div className="dp-stat-val">{doctor?.professional?.yearOfExp || 5}-{parseInt(doctor?.professional?.yearOfExp || 5) + 5} Years</div>
                  <div className="dp-stat-label">Experience</div>
                </div>
                <div className="dp-stat-card">
                  <div className="dp-stat-val">500+</div>
                  <div className="dp-stat-label">Patients</div>
                </div>
                <div className="dp-stat-card">
                  <div className="dp-stat-val">{reviews.length}</div>
                  <div className="dp-stat-label">Reviews</div>
                </div>
                <div className="dp-stat-card">
                  <div className="dp-stat-val">₹{doctor?.professional?.consultationFees || "500"}</div>
                  <div className="dp-stat-label">Fee</div>
                </div>
              </div>

              {/* Languages */}
              <div className="dp-languages">
                <p className="dp-lang-label">Languages:</p>
                <div className="dp-lang-tags">
                  <span className="dp-lang-tag">English</span>
                  <span className="dp-lang-tag">Hindi</span>
                  <span className="dp-lang-tag">Regional</span>
                </div>
              </div>
            </div>

            {/* Education & Qualifications */}
            <div className="dp-edu-section">
              <div className="dp-edu-header">
                <GraduationCap className="w-6 h-6 dp-edu-icon" />
                <h2 className="dp-edu-title">Education & Qualifications</h2>
              </div>
              
              {doctor?.doctorEducation && doctor?.doctorEducation.length > 0 ? (
                <div className="dp-edu-timeline">
                  <div className="dp-edu-line"></div>
                  {doctor?.doctorEducation.map((qual, index) => (
                    <div
                      key={qual.id || index}
                      className="dp-edu-item"
                      style={{ animationDelay: `${0.1 + index * 0.1}s` }}
                    >
                      <div className="dp-edu-dot"></div>
                      <h3 className="dp-edu-degree">{qual?.degreeName}</h3>
                      {qual?.schoolName && (
                        <p className="dp-edu-inst">
                          <Building2 className="w-3.5 h-3.5" />
                          {qual?.schoolName}
                        </p>
                      )}
                      {qual?.completionYear && (
                        <div className="dp-edu-year">
                          <Calendar className="w-3 h-3" />
                          {qual?.completionYear}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="dp-edu-empty">
                  <GraduationCap className="w-12 h-12 dp-edu-empty-icon" />
                  <p className="dp-edu-empty-text">Education details not available</p>
                </div>
              )}
            </div>

            {/* Reviews Section */}
            <div className="dp-rev-section">
              <div className="dp-rev-header">
                <div className="dp-rev-title-wrap">
                  <MessageSquare className="w-6 h-6 dp-rev-icon" />
                  <h2 className="dp-rev-title">Patient Reviews</h2>
                </div>
                {reviews && reviews.length > 0 && (
                  <span className="dp-rev-link">View all reviews <span>→</span></span>
                )}
              </div>

              {reviews && reviews.length > 0 ? (
                <>
                  <div className="dp-rev-summary">
                    <div className="dp-rev-big-rating">
                      <div className="flex items-baseline gap-1">
                        <span className="dp-rev-big-score">{averageRating || "5.0"}</span>
                        <span className="dp-rev-big-out">/5</span>
                      </div>
                      <div className="dp-rev-big-stars">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className={s > Math.round(averageRating || 5) ? 'text-gray-200 fill-gray-200' : ''} />
                        ))}
                      </div>
                      <span className="dp-rev-count">Based on {reviews.length} reviews</span>
                    </div>

                    <div className="dp-rev-bars">
                      {[5, 4, 3, 2, 1].map((num) => {
                        const count = reviews.filter(r => Math.round(r.rating || 5) === num).length;
                        const pct = reviews.length ? (count / reviews.length) * 100 : 0;
                        return (
                          <div key={num} className="dp-rev-row">
                            <span className="dp-rev-label">{num}★</span>
                            <div className="dp-rev-bar-bg">
                              <div className="dp-rev-bar-fill" style={{"--fill": `${pct}%`}}></div>
                            </div>
                            <span className="dp-rev-num">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="dp-rev-list">
                    {reviews.map((review, index) => (
                      <div key={index} className="dp-rev-item" style={{ animationDelay: `${0.2 + index * 0.1}s` }}>
                        <div className="dp-rev-item-header">
                          <div className="dp-rev-user">
                            <div className="dp-rev-avatar">
                              {review.name?.split(' ').map(n => n[0]).join('').substring(0,2) || 'U'}
                            </div>
                            <div className="dp-rev-meta">
                              <h3 className="dp-rev-name">{review.name}</h3>
                              <span className="dp-rev-date">Recent visit</span>
                            </div>
                          </div>
                          <div className="dp-rev-stars">
                            {[...Array(review.rating || 5)].map((_, i) => (
                              <Star key={i} />
                            ))}
                          </div>
                        </div>
                        <p className="dp-rev-text">{review.comment}</p>
                        <div className="dp-rev-verified">
                          <CheckCircle />
                          <span>Verified Patient</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="dp-rev-empty">
                  <MessageSquare className="dp-rev-empty-icon" />
                  <h3 className="dp-rev-empty-text">No reviews yet</h3>
                  <p className="dp-rev-empty-sub">Be the first to review this doctor</p>
                </div>
              )}
            </div>
          </div>

          {/* Booking Sidebar */}
          <div hidden={suspended} className="dp-right-col">
            <div className="dp-sidebar">
              <h2 className="dp-sidebar-header">Book Appointment</h2>

              {/* Date Selection Dropdown */}
              {processedAvailability?.dates && processedAvailability?.dates?.length > 0 && (
                <div className="dp-date-wrap">
                  <div className="dp-label-row">
                    <Calendar className="w-5 h-5 dp-label-icon" />
                    <h3 className="dp-label-text">Select Date</h3>
                  </div>
                  
                  <button
                    onClick={() => setIsDateDropdownOpen(!isDateDropdownOpen)}
                    className="dp-date-btn"
                  >
                    <div className="flex items-center gap-3">
                      <Calendar className="w-5 h-5 text-gray-400" />
                      <span className="dp-date-text">
                        {selectedDate ? (
                          <>
                            <strong>{selectedDate.split(',')[0]}</strong>{selectedDate.split(',')[1] ? `, ${selectedDate.split(',')[1]}` : ''}
                          </>
                        ) : "Choose a date"}
                      </span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isDateDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isDateDropdownOpen && (
                    <div className="dp-date-dropdown">
                      <div className="dp-date-dropdown-list scrollbar-thin">
                        {processedAvailability?.dates.map((dateObj, index) => (
                          <button
                            key={index}
                            onClick={() => {
                              setSelectedDate(dateObj?.date);
                              setIsDateDropdownOpen(false);
                              setSelectedTimeSlot(null);
                              setSelectedSlotId(null);
                              setError("");
                            }}
                            disabled={!dateObj?.available}
                            className={`dp-date-option ${selectedDate === dateObj.date ? "selected" : ""} ${!dateObj?.available ? "disabled" : ""}`}
                          >
                            <span>{dateObj?.date}</span>
                            <span className="text-xs">{dateObj?.available ? dateObj?.timeRange : "Closed"}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Time Slot Selection */}
              {selectedDate && isLoadingSlots && (
                <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-800 text-sm">
                  Loading available slots...
                </div>
              )}

              {selectedDate && !isLoadingSlots && getAvailableTimeSlots().length > 0 && (
                <div className="dp-time-wrap">
                  <div className="dp-label-row">
                    <Clock className="w-5 h-5 dp-label-icon" />
                    <h3 className="dp-label-text">Available Times</h3>
                  </div>
                  <div className="dp-time-grid">
                    {getAvailableTimeSlots().map((slot, index) => (
                      <button
                        key={slot?.slotId || index}
                        onClick={() => {
                          setSelectedTimeSlot(slot?.time);
                          setSelectedSlotId(slot?.slotId);
                          setError("");
                        }}
                        className={`dp-time-slot ${selectedTimeSlot === slot?.time ? "selected" : ""}`}
                        style={{ animationDelay: `${0.3 + index * 0.03}s` }}
                      >
                        {slot?.time}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedDate && !isLoadingSlots && getAvailableTimeSlots().length === 0 && (
                <div className="mb-6 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm">
                  {slotsError ? "Failed to load slots. Please try again." : "No available slots for this date. All slots are booked."}
                </div>
              )}

              {/* Consultation Fee */}
              <div className="dp-fee-bar">
                <span className="dp-fee-bar-label">Consultation Fee</span>
                <span className="dp-fee-bar-val">₹{doctor?.professional?.consultationFees || "500"}</span>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 mb-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
                  {error}
                </div>
              )}

              {/* Primary CTA */}
              <button
                onClick={handleBookAppointment}
                disabled={!selectedDate || !selectedTimeSlot}
                className="dp-cta-main"
              >
                <CalendarCheck className="w-5 h-5" />
                {!selectedDate || !selectedTimeSlot ? "Select a Time Slot" : `Confirm Booking — ₹${doctor?.professional?.consultationFees || "500"}`}
              </button>

              {/* Secondary Actions */}
              <div className="dp-secondary-row">
                <button onClick={() => onCall(doctor)} className="dp-btn-outline">
                  <Phone className="w-4 h-4" /> Call
                </button>
                <button onClick={() => onMessage(doctor)} className="dp-btn-outline">
                  <MessageSquare className="w-4 h-4" /> Message
                </button>
              </div>

              {/* Clinic Info */}
              {doctor?.clinicInfos?.clinicName && (
                <div className="dp-clinic-sec">
                  <div className="dp-label-row">
                    <Building2 className="w-5 h-5 dp-label-icon" />
                    <h3 className="dp-label-text">Clinic Information</h3>
                  </div>
                  <div className="flex flex-col gap-1 mt-3">
                    <h4 className="dp-clinic-name">{doctor?.clinicInfos?.clinicName}</h4>
                    {formatLocation(doctor) && (
                      <p className="dp-clinic-addr">
                        <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-gray-400" />
                        {formatLocation(doctor)}
                      </p>
                    )}
                    <div className="dp-clinic-verified">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Verified Clinic</span>
                    </div>
                    <a href="#" className="dp-clinic-link">
                      <ExternalLink className="w-4 h-4" /> Get Directions
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorProfile;
