import { experience } from "./experience";
import { Calendar, Stethoscope, MapPin, Star } from "lucide-react";
import defaultImage from "../../assets/img/defaultClinicImage.jpg";

export default function BookingHistory({
  rows,
  getStatusStyle,
  formatDate,
  suspended,
  handleReview,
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
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-indigo-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

            <div className="relative p-6">
              <div className="flex items-start justify-between mb-6">
                <div
                  className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusStyle(appointment.status)}`}
                >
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
                  <h3 className="text-lg font-bold text-gray-800 truncate">{appointment?.doctorName}</h3>
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Stethoscope className="w-4 h-4" />
                    <span>{appointment?.specialization}</span>
                  </div>
                  <div className="flex items-center space-x-1 mt-1">
                    <span className="text-xs text-gray-500">Experience · {experience(appointment?.yearOfExp)}</span>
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
                      <div className="text-sm text-gray-600">{appointment?.appointmentTime}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-gray-800">₹{appointment?.consultationFees}</div>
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
                            star <= appointment.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
                          }`}
                        />
                      ))}
                    </div>
                    {appointment.anonymous && <span className="text-xs text-gray-500 italic">Anonymous</span>}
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
  );
}
