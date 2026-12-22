import { Calendar, GraduationCap, Building2 } from "lucide-react";

export default function DoctorEducation({ doctor }) {
  return (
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
  );
}
