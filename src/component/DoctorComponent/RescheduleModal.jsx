import { useRescheduleWindow, withinWindow } from "./useRescheduleWindow";
import { useState, useEffect, useRef } from "react";
import { Edit3, Loader2, X } from 'lucide-react';
import { useToast } from "@chakra-ui/react";
import AppointmentForm from "../UserComponent/AppointmentForm";
import { useApiService, useAuthWithAxios } from "../../hooks/useAuthWithAxios";
const RescheduleModal = ({ selectedAppointment, onClose, onRescheduleSuccess, rescheduledBy }) => {
  const [newData, setNewData] = useState({ id: "", slotId: "", slotTime: "", slotDate: "", displayTime: "" });
  
  const staff=rescheduledBy==="DOCTOR";
  const allowed=useRescheduleWindow(staff?[selectedAppointment]:[]);
  const closed=staff && !allowed(selectedAppointment);
  const {user} = useAuthWithAxios();
  const doctorId = user?.doctorId || selectedAppointment?.doctorId;
  
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();
  const api = useApiService();
  const previousSlotIdRef = useRef(null);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Serialize changes so an old release never races a new hold on the same slot.
  const queue = useRef(Promise.resolve());
  const version = useRef(0);
  const [locking, setLocking] = useState(false);
  const release = async () => {
    const slotId = previousSlotIdRef.current;
    previousSlotIdRef.current = null;
    if (slotId) await api.post("/api/slots/unlock", {slotId}).catch(() => {});
  };
  useEffect(() => () => {
    version.current++;
    queue.current = queue.current.then(release);
  }, [api]);

  const handleRescheduleApi = (selection) => {
    if (isLoading) return;
    if(staff){setNewData({...selection,id:selection?.appointmentId});return;}
    const request = ++version.current;
    setNewData({});
    setLocking(true);
    queue.current = queue.current.then(async () => {
      try {
        await release();
        if (request !== version.current || !selection?.slotId) return;
        const {slotId, appointmentId} = selection;
        const result = await api.post("/api/slots/lock", {slotId});
        if (!result?.success) throw new Error();
        previousSlotIdRef.current = slotId;
        if (request === version.current) setNewData({...selection, id:appointmentId});
      } catch {
        if (request === version.current) toast({title:"Could not reserve that slot. Choose another.",status:"error"});
      } finally {
        if (request === version.current) setLocking(false);
      }
    });
  };

  if (!selectedAppointment) return null;

  const confirmRescheduleAppointment = async () => {
    
    if (staff && !withinWindow(selectedAppointment)) return;
    if (!newData.slotId) {
      alert("Please select a time slot");
      return;
    }
    setIsLoading(true);
    try {
      const data = {
        appointmentId: newData.id,
        affectedSlotId: selectedAppointment.affectedSlotId,
        newSlotId: newData.slotId
      };

      const response = await api.put('appointment/common/reschedule-appointment', data);
      
      if (response.success) {
        previousSlotIdRef.current = null;
        toast({
          position: "top-right",
          title: response.data==="PENDING_PATIENT"?"Request sent. Awaiting patient approval.":"Appointment rescheduled",
          status: "success",
          duration: 1000,
          isClosable: true,
          containerStyle: { marginTop: 20, marginRight: 5 },
        });
        
        // Create updated appointment object with new date and time from selected slot
        const updatedAppointment = {
          ...selectedAppointment,
          appointmentDate: newData.slotDate, // New date in YYYY-MM-DD format
          appointmentTime: newData.displayTime || newData.slotTime, // Display time (12-hour format) or fallback to 24-hour
          status: "RESCHEDULED"
        };
        
        if (onRescheduleSuccess) {
          await onRescheduleSuccess(response.data==="PENDING_PATIENT"?selectedAppointment:updatedAppointment);
        }
        onClose();
      }
    } catch (error) {
      alert("Error rescheduling appointment. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-t-2xl">
          <div className="flex justify-between items-start">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 bg-white/20 backdrop-blur-lg rounded-full flex items-center justify-center">
                <Edit3 className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">
                  {staff?"Propose a new time":"Reschedule Appointment"}
                </h3>
                <p className="text-blue-100 mt-1">
                  {staff?"The current time stays booked until the patient accepts.":"with Dr. "+selectedAppointment?.doctorName} 
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={isLoading} className="text-white/80 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Current Appointment Info */}
          <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4 mb-6">
            <p className="text-sm font-medium text-blue-900 mb-1">Current Appointment</p>
            <p className="text-blue-800">
              <span className="font-semibold">Date:</span> {formatDate(selectedAppointment?.appointmentDate)}
              <span className="mx-3">•</span>
              <span className="font-semibold">Time:</span> {selectedAppointment?.appointmentTime}
            </p>
          </div>

          {closed && <p role="alert">The three-hour rescheduling window has closed. Your original booking is unchanged.</p>}
         
          <div className="bg-gray-50 rounded-xl p-4">
            <h4 className="text-lg font-semibold text-gray-800 mb-4">Select New Date & Time</h4>
            <AppointmentForm
              id={doctorId}
              isReschedule={true}
              appointmentId={selectedAppointment.appointmentId}
              onSelectionChange={handleRescheduleApi}
              onClose={onClose}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 mt-6">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={confirmRescheduleAppointment}
              disabled={closed || isLoading || locking || !newData.slotId}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  {staff?"Sending request…":"Rescheduling…"}
                </>
              ) : (
                staff?'Send request to patient':'Confirm Reschedule'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};


export default RescheduleModal;