import { Star, CheckCircle, MessageSquare } from "lucide-react";

export default function DoctorReviews({ reviews, averageRating }) {
  return (
    <div className="dp-rev-section">
      <div className="dp-rev-header">
        <div className="dp-rev-title-wrap">
          <MessageSquare className="w-6 h-6 dp-rev-icon" />
          <h2 className="dp-rev-title">Patient Reviews</h2>
        </div>
        {reviews && reviews.length > 0 && (
          <span className="dp-rev-link">
            View all reviews <span>→</span>
          </span>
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
                  <Star
                    key={s}
                    className={s > Math.round(averageRating || 5) ? "text-gray-200 fill-gray-200" : ""}
                  />
                ))}
              </div>
              <span className="dp-rev-count">Based on {reviews.length} reviews</span>
            </div>

            <div className="dp-rev-bars">
              {[5, 4, 3, 2, 1].map((num) => {
                const count = reviews.filter((r) => Math.round(r.rating || 5) === num).length;
                const pct = reviews.length ? (count / reviews.length) * 100 : 0;
                return (
                  <div key={num} className="dp-rev-row">
                    <span className="dp-rev-label">{num}★</span>
                    <div className="dp-rev-bar-bg">
                      <div className="dp-rev-bar-fill" style={{ "--fill": `${pct}%` }}></div>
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
                      {review.name
                        ?.split(" ")
                        .map((n) => n[0])
                        .join("")
                        .substring(0, 2) || "U"}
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
  );
}
