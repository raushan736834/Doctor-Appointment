import { useEffect, useRef } from "react";
import ServiceCard from "./ServiceCard";
import dp1 from "../../../assets/img/dp2.png";
import dp2 from "../../../assets/img/dp3.png";

const services = [
  {
    title: "Medical Services at Home",
    description:
      "Receive medical services and do a variety of tests from the comfort of your home. Our certified doctors come to you.",
    imageSrc: dp1,
    imageAlt: "Home medical service",
    variant: "dark",
  },
  {
    title: "Free Consultation at First Visit",
    description:
      "From initial diagnosis to nutrition and a healthy lifestyle — your first consultation is completely on us.",
    imageSrc: dp2,
    imageAlt: "Free consultation doctor",
    variant: "green",
  },
];

const ExampleUsage = () => {
  // Refs for scroll-triggered entrance
  const cardRefs = useRef([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target); // fire once
          }
        });
      },
      { threshold: 0.2 }
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <section className="promo-section">
      <div className="promo-container">
        <div className="promo-grid">
          {services.map((service, index) => (
            <ServiceCard
              key={index}
              {...service}
              cardRef={(el) => (cardRefs.current[index] = el)}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ExampleUsage;
