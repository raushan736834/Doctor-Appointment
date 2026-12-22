import { Star } from "lucide-react";

export default function AppointmentReviewDialog({
  selectedAppointment,
  setReviewData,
  reviewData,
  setShowReviewModal,
  isLoading,
  handleSubmitReview,
}) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white/90 backdrop-blur-xl rounded-3xl max-w-md w-full p-6 shadow-2xl border border-white/20">
        <div className="mb-6">
          <div className="w-16 h-16 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
            <Star className="w-8 h-8 text-white fill-white" />
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-2 text-center">Rate Your Experience</h3>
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
  );
}
