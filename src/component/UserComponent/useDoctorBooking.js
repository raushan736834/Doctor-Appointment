import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useBookedSlots } from "../../hooks/useBookedSlots";
import { useSlots } from "../../hooks/useSlots";
import { useNavigate, useLocation } from "react-router-dom";
import { useApiService } from "../../hooks/useAuthWithAxios";
import useDate from "../../hooks/useDate";
import { useAuth } from "../GlobalComponent/AuthProvider";
import { generateNext14Days, processAvailabilityData } from "./profileAvailability";

export default function useDoctorBooking(doctor, availability) {
  const id = doctor.doctorId;
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState(null);
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const suspended = user?.userStatus === "SUSPENDED";
  const { setData } = useDate();
  const [error, setError] = useState("");
  const api = useApiService();
  const [processedAvailability, setProcessedAvailability] = useState(() => ({ dates: generateNext14Days() }));

  // FIXED: Properly memoize the date object
  const bookedSlotsDate = useMemo(() => {
    if (!selectedDate || !processedAvailability?.dates) return null;

    // Find the dateObj from processedAvailability that matches selectedDate
    const selectedDateObj = processedAvailability.dates.find((d) => d.date === selectedDate);

    if (!selectedDateObj || !selectedDateObj.dateObj) return null;

    return selectedDateObj.dateObj;
  }, [selectedDate, processedAvailability]);

  // Fetch all slots for the selected date from backend
  const { slots: allSlots, isLoading: slotsLoading, error: slotsError } = useSlots(id, bookedSlotsDate);

  // Fetch booked slots for the selected date
  const { bookedSlots, isLoading: bookedSlotsLoading } = useBookedSlots(id, bookedSlotsDate);

  // Combine loading states
  const isLoadingSlots = slotsLoading || bookedSlotsLoading;
  const locking = useRef(false);
  const [reserving, setReserving] = useState(false);
  // Both authenticated selection and the return from login use the same lock.
  const reserve = useCallback(
    async ({ selectedDate, selectedPeriod, selectedTimeSlot, slotId }) => {
      if (suspended || !isAuthenticated || !slotId || locking.current) return;
      locking.current = true;
      setReserving(true);
      setError("");
      try {
        const response = await api.post("/api/slots/lock", { slotId });
        if (!response?.success) throw new Error("That slot is unavailable. Please select another.");
        const data = {
          doctorId: id,
          doctorName: [doctor.firstName, doctor.lastName].filter(Boolean).join(" ") || doctor.doctorName,
          specialization: doctor.professional?.specialization || doctor.specialization,
          selectedDate,
          selectedPeriod,
          selectedTimeSlot,
          slotId,
        };
        setData({ ...data, owner: user?.email, heldAt: Date.now() });
        navigate("/appointment-details/" + id, { state: { data } });
      } catch (err) {
        setError(err?.message || err?.data?.message || "Failed to book appointment. Please try again.");
      } finally {
        locking.current = false;
        setReserving(false);
      }
    },
    [api, doctor, id, isAuthenticated, navigate, setData, suspended, user?.email],
  );

  function handleBookAppointment() {
    if (suspended || !selectedSlotId) return;
    const selection = {
      doctorId: id,
      selectedDate,
      selectedPeriod,
      selectedTimeSlot,
      slotId: selectedSlotId,
    };
    if (isAuthenticated) return reserve(selection);
    sessionStorage.setItem("pendingAppointment", JSON.stringify(selection));
    navigate("/auth/login", { state: { from: { pathname: location.pathname } } });
  }

  // Get available time slots by filtering out booked slots from all slots
  const getAvailableTimeSlots = () => {
    if (!selectedDate || !allSlots || allSlots.length === 0) return [];

    const selectedDateObj = processedAvailability?.dates?.find((d) => d.date === selectedDate);

    if (!selectedDateObj || !selectedDateObj.available) {
      return [];
    }

    // Filter by status first (keep only available/open slots)
    const statusAllowed = ["AVAILABLE", "OPEN", "FREE", undefined, null];
    const statusFiltered = allSlots.filter((slot) => statusAllowed.includes(slot?.status));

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
      const normalizedSlotTime = (slot?.time || "").split(":").slice(0, 2).join(":");
      return !normalizedBookedSlots.includes(normalizedSlotTime);
    });

    return availableSlots;
  };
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

  useEffect(() => {
    if (suspended || !isAuthenticated) return;
    try {
      const raw = sessionStorage.getItem("pendingAppointment");
      if (!raw) return;
      sessionStorage.removeItem("pendingAppointment");
      const pending = JSON.parse(raw);
      if (pending?.doctorId !== id || !pending.slotId) return;
      setSelectedDate(pending.selectedDate);
      setSelectedTimeSlot(pending.selectedTimeSlot);
      setSelectedSlotId(pending.slotId);
      setSelectedPeriod(pending.selectedPeriod);
      reserve(pending);
    } catch {
      setError("Please select your appointment time again.");
    }
  }, [suspended, isAuthenticated, id, reserve]);

  return {
    reserving,
    suspended,
    processedAvailability,
    setIsDateDropdownOpen,
    isDateDropdownOpen,
    selectedDate,
    setSelectedDate,
    setSelectedTimeSlot,
    setSelectedSlotId,
    setError,
    isLoadingSlots,
    availableSlots: getAvailableTimeSlots(),
    selectedTimeSlot,
    slotsError,
    error,
    handleBookAppointment,
  };
}
