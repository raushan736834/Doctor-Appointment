import { X } from "lucide-react";

export default function CancelBookingDialog({
  selectedAppointment,
  setShowCancelModal,
  handleConfirmCancel,
}) {
  return (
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
  );
}
