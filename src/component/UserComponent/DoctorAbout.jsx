import { UserCircle } from "lucide-react";

export default function DoctorAbout({
  generateAboutText,
  doctor,
  isAboutExpanded,
  setIsAboutExpanded,
  reviews,
}) {
  return (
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
                  <span className="dp-about-readmore" onClick={() => setIsAboutExpanded(true)}>
                    Read more
                  </span>
                </>
              );
            }
            return (
              <>
                {text}
                {text.length > 300 && isAboutExpanded && (
                  <span className="dp-about-readmore" onClick={() => setIsAboutExpanded(false)}>
                    {" "}
                    Show less
                  </span>
                )}
              </>
            );
          })()}
        </p>
      </div>

      {/* Quick Stats */}
      <div className="dp-quick-stats">
        <div className="dp-stat-card">
          <div className="dp-stat-val">
            {doctor?.professional?.yearOfExp || 5}-{parseInt(doctor?.professional?.yearOfExp || 5) + 5} Years
          </div>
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
  );
}
