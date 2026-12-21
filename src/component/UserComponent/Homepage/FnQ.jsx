import React, { useState, useEffect, useRef } from "react";
import { ChevronRight } from "lucide-react";

const FAQ_DATA = [
  {
    id: 0,
    question: "Can I find the nearest clinic or clinic to my home?",
    answer:
      "Yes, you can find the nearest doctor's office, clinic or clinic that is a member of this system by searching in the doctors or clinics section and specifying your desired area.",
  },
  {
    id: 1,
    question: "Is it possible to cancel the appointment?",
    answer:
      "Yes, you can cancel your appointment through your account dashboard or by contacting our customer service. Please note that cancellation policies may vary depending on the timing of your request.",
  },
  {
    id: 2,
    question: "Are all doctors members of HeyDoctor?",
    answer:
      "Our platform includes a wide network of qualified healthcare professionals. All doctors on our platform are verified and licensed practitioners who meet our quality standards.",
  },
  {
    id: 3,
    question: "Do I have to pay an amount at the time of appointment?",
    answer:
      "Payment policies may vary depending on the type of service and healthcare provider. Some services may require advance payment while others allow payment after the consultation. Details will be provided during the booking process.",
  },
];

export default function FAQPage() {
  const [openId, setOpenId] = useState(null);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [itemsVisible, setItemsVisible] = useState(false);
  const sectionRef = useRef(null);
  const listRef = useRef(null);

  /* header observer */
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setHeaderVisible(true); },
      { threshold: 0.15 }
    );
    if (sectionRef.current) obs.observe(sectionRef.current);
    return () => obs.disconnect();
  }, []);

  /* items observer */
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setItemsVisible(true); },
      { threshold: 0.05 }
    );
    if (listRef.current) obs.observe(listRef.current);
    return () => obs.disconnect();
  }, []);

  const toggle = (id) => setOpenId((prev) => (prev === id ? null : id));

  return (
    <section className="faq-section" id="faq" ref={sectionRef}>
      <style>{CSS}</style>

      <div className="faq-container">
        {/* ── Header ── */}
        <div className={`faq-header${headerVisible ? " faq-header--visible" : ""}`}>
          <span className="faq-label">Support</span>
          <h2 className="faq-title">Got Questions?</h2>
          <p className="faq-subtitle">
            Find answers to commonly asked questions about our services
          </p>
        </div>

        {/* ── Accordion List ── */}
        <div className="faq-list" ref={listRef}>
          {FAQ_DATA.map((faq, i) => {
            const isOpen = openId === faq.id;
            return (
              <div
                key={faq.id}
                className={`faq-item${isOpen ? " faq-item--open" : ""}`}
                style={{
                  opacity: itemsVisible ? 1 : 0,
                  transform: itemsVisible ? "translateY(0)" : "translateY(20px)",
                  transition: `opacity 0.5s ease ${i * 0.1}s, transform 0.5s ease ${i * 0.1}s`,
                }}
              >
                {/* Question row */}
                <button
                  className="faq-question-row"
                  onClick={() => toggle(faq.id)}
                  aria-expanded={isOpen}
                >
                  <span className="faq-question-text">{faq.question}</span>
                  <ChevronRight
                    size={20}
                    className={`faq-arrow${isOpen ? " faq-arrow--open" : ""}`}
                  />
                </button>

                {/* Answer */}
                <div
                  className="faq-answer-wrap"
                  style={{ maxHeight: isOpen ? "400px" : "0" }}
                >
                  <div className="faq-answer-inner">
                    <p className="faq-answer-text">{faq.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const CSS = `
/* ── Section ── */
.faq-section {
  background: #fafaf9;
  padding: 100px 0;
}
.faq-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 0 24px;
}

/* ── Header ── */
.faq-header {
  text-align: center;
  opacity: 0;
  transform: translateY(24px);
  transition: opacity 0.6s ease, transform 0.6s ease;
}
.faq-header--visible {
  opacity: 1;
  transform: translateY(0);
}
.faq-label {
  display: inline-block;
  color: #14b8a6;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  margin-bottom: 12px;
}
.faq-title {
  font-size: 40px;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.02em;
  margin: 0 0 12px;
  line-height: 1.15;
}
.faq-subtitle {
  font-size: 16px;
  color: #64748b;
  margin: 0;
  line-height: 1.6;
}

/* ── List ── */
.faq-list {
  margin-top: 48px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ── Item ── */
.faq-item {
  background: white;
  border-radius: 20px;
  border: 1px solid rgba(226, 232, 240, 0.6);
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}
.faq-item:not(.faq-item--open):hover {
  border-color: rgba(20, 184, 166, 0.3);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
  transform: translateX(4px);
}
.faq-item--open {
  border-color: #14b8a6;
  box-shadow: 0 8px 30px rgba(20, 184, 166, 0.08);
}

/* ── Question row ── */
.faq-question-row {
  width: 100%;
  padding: 24px 28px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  user-select: none;
  background: none;
  border: none;
  text-align: left;
}
.faq-question-text {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.5;
  flex: 1;
  padding-right: 16px;
}
.faq-arrow {
  color: #94a3b8;
  flex-shrink: 0;
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), color 0.3s ease;
}
.faq-arrow--open {
  transform: rotate(90deg);
  color: #14b8a6;
}

/* ── Answer ── */
.faq-answer-wrap {
  overflow: hidden;
  transition: max-height 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}
.faq-answer-inner {
  padding: 0 28px 24px;
  margin-left: 0;
}
.faq-answer-text {
  font-size: 15px;
  color: #64748b;
  line-height: 1.8;
  max-width: 90%;
  margin: 0;
  padding-left: 16px;
  border-left: 3px solid #14b8a6;
}

/* ── Responsive ── */
@media (max-width: 640px) {
  .faq-section { padding: 60px 0; }
  .faq-title { font-size: 28px; }
  .faq-question-row { padding: 20px; }
  .faq-question-text { font-size: 15px; }
  .faq-answer-inner { padding: 0 20px 20px; }
}
`;
