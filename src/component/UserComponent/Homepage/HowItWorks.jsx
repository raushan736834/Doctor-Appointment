import React, { useEffect, useRef, useState } from "react";
import { UserCheck, Calendar, ClipboardList } from "lucide-react";
import "./HowItWorks.css";

const steps = [
  {
    id: 1,
    Icon: UserCheck,
    title: "Find Your Doctor",
    description:
      "Find your desired doctor and clinic based on location and specialty. Read reviews, compare profiles.",
  },
  {
    id: 2,
    Icon: Calendar,
    title: "Make an Appointment",
    description:
      "Easily book your appointment on the desired date and time — in seconds, no phone calls needed.",
  },
  {
    id: 3,
    Icon: ClipboardList,
    title: "Get Services",
    description:
      "Visit your doctor or receive services at home. We help you find solutions for your health.",
  },
];

export default function HowItWorks() {
  const sectionRef  = useRef(null);
  const stepRefs    = useRef([]);
  const lineRef     = useRef(null);
  const [lineVisible, setLineVisible] = useState(false);

  useEffect(() => {
    /* ── Step entrance observer ── */
    const stepObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            stepObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    stepRefs.current.forEach((el) => el && stepObserver.observe(el));

    /* ── Line draw observer ── */
    const lineObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLineVisible(true);
          lineObserver.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    if (sectionRef.current) lineObserver.observe(sectionRef.current);

    return () => {
      stepObserver.disconnect();
      lineObserver.disconnect();
    };
  }, []);

  return (
    <section className="hiw-section" ref={sectionRef} id="how-it-works">
      <div className="hiw-container">

        {/* ── Header ── */}
        <span className="hiw-label">Simple Process</span>
        <h2 className="hiw-title">
          <span className="hiw-title-word">How&nbsp;</span>
          <span className="hiw-title-word">it&nbsp;</span>
          <span className="hiw-title-word">Works?</span>
        </h2>

        {/* ── Timeline ── */}
        <div className="hiw-timeline">

          {/* Animated dashed connecting line */}
          <svg
            className="hiw-line-svg"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
          >
            <line
              ref={lineRef}
              x1="0" y1="1" x2="100%" y2="1"
              className={`hiw-line-path ${lineVisible ? "line-visible" : "line-hidden"}`}
            />
          </svg>

          {/* Steps */}
          {steps.map((step, idx) => {
            const { Icon } = step;
            return (
              <div
                key={step.id}
                className="hiw-step"
                ref={(el) => (stepRefs.current[idx] = el)}
                style={{ animationDelay: `${idx * 0.2}s` }}
              >
                {/* Icon wrapper */}
                <div className="hiw-icon-wrap">
                  <Icon size={32} strokeWidth={1.5} className="hiw-icon" />

                  {/* Number badge */}
                  <span
                    className="hiw-badge"
                    style={{ animationDelay: `${idx * 0.2 + 0.3}s` }}
                  >
                    {step.id}
                  </span>
                </div>

                {/* Text */}
                <div>
                  <h3 className="hiw-step-title">{step.title}</h3>
                  <p  className="hiw-step-desc">{step.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
