import { experience } from "./experience";
import { Calendar, Stethoscope, X, Edit3, MapPin, Star } from "lucide-react";
import defaultImage from "../../assets/img/defaultClinicImage.jpg";

export default function UpcomingBookings({
  rows,
  getStatusStyle,
  getDaysUntil,
  formatDate,
  suspended,
  handleReschedule,
  handleCancel,
  pagination,
}) {
  return (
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
                <div
                  className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusStyle(appointment.status)}`}
                >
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
                  <h3 className="text-lg font-bold text-gray-800 truncate">{appointment?.doctorName}</h3>
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Stethoscope className="w-4 h-4" />
                    <span>{appointment?.specialization}</span>
                  </div>
                  <div className="flex items-center space-x-1 mt-1">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-sm font-medium text-gray-700">4.2</span>
                    <span className="text-xs text-gray-500">({experience(appointment?.yearOfExp)})</span>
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
                      <div className="text-sm text-gray-600">{appointment?.appointmentTime}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-gray-800">₹{appointment?.consultationFees}</div>
                    <div className="text-xs text-gray-500">{appointment.paymentType}</div>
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
                {!suspended && (
                  <button
                    onClick={() => handleReschedule(appointment)}
                    className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-105 transition-all duration-200"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Reschedule</span>
                  </button>
                )}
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
  );
}
