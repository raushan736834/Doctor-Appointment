import {useRef, useEffect} from "react";
import { Star } from "lucide-react";

export default function AppointmentReviewDialog({
  selectedAppointment,
  setReviewData,
  reviewData,
  setShowReviewModal,
  isLoading,
  handleSubmitReview,
}) {
  const ref = useRef(null);
  useEffect(()=>{
    const dialog = ref.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return (
    <dialog ref={ref} className="bk-dialog" aria-labelledby="bk-review-title"
      onCancel={event=>{event.preventDefault(); if(!isLoading)setShowReviewModal(false);}}>
        <div className="mb-6">
          <h2 id="bk-review-title">Rate your experience</h2>
          <p className="text-gray-600 text-center">
            How was your appointment with{" "}
            <span className="font-semibold text-gray-800">{selectedAppointment?.doctorName}</span>?
          </p>
        </div>

        <div className="flex justify-center space-x-2 mb-6">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              aria-label={star + " stars"}
              aria-pressed={reviewData.rating === star}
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
          <label htmlFor="bk-review" className="block text-sm font-medium text-gray-700 mb-2">
            Share your experience (optional)
          </label>
          <textarea id="bk-review"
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
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!reviewData.publishComment}
              onChange={e => setReviewData({...reviewData, publishComment:e.target.checked})}/>
            Publish my comment on the doctor’s profile
          </label>
          <p className="my-2 text-sm text-gray-600">Ratings are public. Keep medical details and contact information out of public comments.</p>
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
            className="bk-btn"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmitReview}
            disabled={reviewData.rating === 0 || isLoading}
            className="bk-btn bk-primary"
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
    </dialog>
  );
}
