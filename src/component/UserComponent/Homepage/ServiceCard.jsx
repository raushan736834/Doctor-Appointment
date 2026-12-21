import React from "react";
import { ArrowUpRight } from "lucide-react";
import "./ServiceCard.css";

/**
 * ServiceCard
 * Props:
 *   title        – card headline (shown in chat bubble)
 *   description  – body text below bubble
 *   imageSrc     – PNG cutout positioned at bottom-right
 *   imageAlt     – alt text
 *   variant      – "dark" | "green"  (controls gradient)
 *   animDelay    – CSS animation-delay string, e.g. "0.2s"
 *   cardRef      – forwarded ref for IntersectionObserver
 */
const ServiceCard = ({
  title       = "Service Title",
  description = "Service description goes here.",
  imageSrc    = null,
  imageAlt    = "Service image",
  variant     = "dark",
  cardRef,
}) => {
  const variantClass =
    variant === "green" ? "promo-card-green" : "promo-card-dark";

  return (
    <div
      ref={cardRef}
      className={`promo-card ${variantClass}`}
    >
      {/* Text content – left 60% */}
      <div className="promo-card-inner">

        {/* Chat bubble */}
        <div className="promo-bubble">
          {title}
          <span className="promo-bubble-arrow" aria-hidden="true">
            <ArrowUpRight size={14} />
          </span>
        </div>

        {/* Description */}
        <p className="promo-desc">{description}</p>
      </div>

      {/* Doctor image – absolute right */}
      {imageSrc && (
        <div className="promo-img-wrap">
          <img
            src={imageSrc}
            alt={imageAlt}
            className="promo-img"
            draggable={false}
          />
        </div>
      )}
    </div>
  );
};

export default ServiceCard;
