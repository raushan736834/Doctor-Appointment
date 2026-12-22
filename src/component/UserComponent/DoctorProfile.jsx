import { useEffect, useState } from "react";

import { ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import DoctorProfileShimmer from "../Shimmer/DoctorProfileShimmer";
import { useApiService } from "../../hooks/useAuthWithAxios";
import { useAuth } from "../../component/GlobalComponent/AuthProvider";

import "./DoctorProfile.css";
import DoctorOverview from "./DoctorOverview";
import DoctorAbout from "./DoctorAbout";
import DoctorEducation from "./DoctorEducation";
import DoctorReviews from "./DoctorReviews";
import DoctorBookingPanel from "./DoctorBookingPanel";

const FETCH_DOCTOR_DATA = "/api/public/getDoctor";

const DoctorProfile = ({ reviewsData = null }) => {
  const defaultReviews = [
    {
      name: "Priya Sharma",
      rating: 5,
      comment: "Excellent consultation and very knowledgeable in treatments.",
    },
    {
      name: "Rajesh Kumar",
      rating: 4,
      comment: "Good experience, doctor explained everything clearly.",
    },
    {
      name: "Anita Singh",
      rating: 5,
      comment: "Very patient and caring. Highly recommend!",
    },
  ];

  const reviews = reviewsData || defaultReviews;
  const [doctor, setDoctor] = useState(null);
  const [availability, setAvailability] = useState([]);
  const param = useParams();
  const id = param.doctorId;
  const navigate = useNavigate();
  const { user } = useAuth();
  const suspended = user?.userStatus === "SUSPENDED";
  const [isLoading, setIsLoading] = useState(false);
  const [isAboutExpanded, setIsAboutExpanded] = useState(false);
  const api = useApiService();
  // Calculate average rating from reviews
  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
      : "4.8";

  // Helper function to generate about text
  const generateAboutText = (doctor) => {
    if (!doctor) return "Doctor information not available.";
    const firstName = doctor?.firstName || "";
    const lastName = doctor?.lastName || "";
    const fullName = (firstName + " " + lastName).trim() || "Doctor";
    const specialization = doctor?.professional?.specialization || "General Practice";
    const experience = doctor?.professional?.yearOfExp || 0;
    return `Dr. ${fullName} is an experienced ${specialization} practitioner with ${experience} years of 
    dedicated service. Specializing in comprehensive healthcare, the doctor provides personalized care focusing on evidence-based treatments 
    and patient-centered approaches for optimal health outcomes.`;
  };

  // Helper function to format location
  const formatLocation = (doctor) => {
    if (!doctor) return "";
    const parts = [doctor?.locality, doctor?.city, doctor?.state].filter(Boolean);
    return parts.join(", ");
  };

  useEffect(() => {
    const request = new AbortController();
    setIsLoading(true);
    api
      .get(FETCH_DOCTOR_DATA + "/" + encodeURIComponent(id), null, { signal: request.signal })
      .then(({ data }) => {
        if (request.signal.aborted) return;
        setDoctor(data);
        const hours = data?.clinicInfos?.operatingHours;
        setAvailability(Array.isArray(hours) ? hours : hours ? [hours] : []);
      })
      .catch(() => {
        if (!request.signal.aborted) setDoctor(null);
      })
      .finally(() => {
        if (!request.signal.aborted) setIsLoading(false);
      });
    return () => request.abort();
  }, [api, id]);

  if (isLoading) {
    return <DoctorProfileShimmer />;
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-8 text-center shadow-lg">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Doctor Not Found</h2>
          <p className="text-gray-600">Unable to load doctor information. Please try again later.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dp-page-bg">
      <style>{`
        .scrollbar-thin {
          scrollbar-width: thin;
        }
        
        .scrollbar-thin::-webkit-scrollbar {
          width: 6px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 3px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #cdcdcd;
          border-radius: 3px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: #bababa;
        }
      `}</style>

      <div className="dp-page-container">
        <button className="dp-back-link" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
          Back to search results
        </button>

        <div className="dp-main-grid">
          {/* Main Profile Section */}
          <div className="dp-left-col">
            {/* Doctor Info Card - Premium Redesign */}
            <DoctorOverview
              availability={availability}
              doctor={doctor}
              averageRating={averageRating}
              reviews={reviews}
              formatLocation={formatLocation}
              suspended={suspended}
            />

            {/* About Section */}
            <DoctorAbout
              generateAboutText={generateAboutText}
              doctor={doctor}
              isAboutExpanded={isAboutExpanded}
              setIsAboutExpanded={setIsAboutExpanded}
              reviews={reviews}
            />

            {/* Education & Qualifications */}
            <DoctorEducation doctor={doctor} />

            {/* Reviews Section */}
            <DoctorReviews reviews={reviews} averageRating={averageRating} />
          </div>

          {/* Booking Sidebar */}
          <DoctorBookingPanel
            key={id}
            doctor={doctor}
            availability={availability}
            formatLocation={formatLocation}
          />
        </div>
      </div>
    </div>
  );
};

export default DoctorProfile;
