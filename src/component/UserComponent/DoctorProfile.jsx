import Shimmer from "../Shimmer/Shimmer";
import {useQuery} from "@tanstack/react-query";
import {useApiService} from "../../hooks/useAuthWithAxios";
import {usePublicDoctor} from "../../query/directory";
import { useState } from "react";

import { ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import DoctorProfileShimmer from "../Shimmer/DoctorProfileShimmer";

import { useAuth } from "../../component/GlobalComponent/AuthProvider";

import "./DoctorProfile.css";
import DoctorOverview from "./DoctorOverview";
import DoctorAbout from "./DoctorAbout";
import DoctorEducation from "./DoctorEducation";
import DoctorReviews from "./DoctorReviews";
import DoctorBookingPanel from "./DoctorBookingPanel";



const DoctorProfile = () => {
  const param = useParams();
  const id = param.doctorId;
  const navigate = useNavigate();
  const { user } = useAuth();
  const suspended = user?.userStatus === "SUSPENDED";
  const {data:doctor,isPending:isLoading,refetch}=usePublicDoctor(id);
  const hours=doctor?.clinicInfos?.operatingHours;
  const availability=Array.isArray(hours)?hours:hours?[hours]:[];
  const [isAboutExpanded, setIsAboutExpanded] = useState(false);

  const api = useApiService();
  const [cursor, setCursor] = useState({id, page:0});
  const page = cursor.id === id ? cursor.page : 0;
  const feedback = useQuery({
    queryKey:["directory","reviews",id,page], enabled:!!doctor, gcTime:0, staleTime:0,
    queryFn: async ({signal}) => (await api.get("/api/public/doctors/" + encodeURIComponent(id) + "/reviews", {page}, {signal})).data,
  });
  const stats = feedback.data?.overall;
  const averageRating = stats?.average?.toFixed(1) ?? null;
  const reviewCount = stats?.total ?? 0;

  // Helper function to generate about text
  const generateAboutText = (doctor) => {
    if (!doctor) return "Doctor information not available.";
    const firstName = doctor?.firstName || "";
    const lastName = doctor?.lastName || "";
    const fullName = (firstName + " " + lastName).trim() || "Doctor";
    const specialization = doctor?.professional?.specialization || "General Practice";
    return `Dr. ${fullName} specializes in ${specialization}.`;
  };

  // Helper function to format location
  const formatLocation = (doctor) => {
    if (!doctor) return "";
    const parts = [doctor?.locality, doctor?.city, doctor?.state].filter(Boolean);
    return parts.join(", ");
  };

  if (isLoading) {
    return <DoctorProfileShimmer />;
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-8 text-center shadow-lg">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Doctor Not Found</h2>
          <p className="text-gray-600">Unable to load doctor information. <button onClick={()=>refetch()}>Retry</button></p>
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
              reviewCount={reviewCount}
              formatLocation={formatLocation}
              suspended={suspended}
            />

            {/* About Section */}
            <DoctorAbout
              generateAboutText={generateAboutText}
              doctor={doctor}
              isAboutExpanded={isAboutExpanded}
              setIsAboutExpanded={setIsAboutExpanded}
              reviewCount={reviewCount}
            />

            {/* Education & Qualifications */}
            <DoctorEducation doctor={doctor} />

            {/* Reviews Section */}
            {feedback.isError ? <button onClick={() => feedback.refetch()}>Retry loading reviews</button> :
              feedback.isPending ? <Shimmer variant="list" label="Loading reviews…"/> : <>
                <DoctorReviews reviews={feedback.data.rows} averageRating={averageRating} stats={stats}/>
                {(page > 0 || feedback.data.more) && <div className="flex justify-center gap-4 p-4">
                  <button disabled={!page} onClick={() => setCursor({id,page:page-1})}>Previous reviews</button>
                  Page {page+1}
                  <button disabled={!feedback.data.more} onClick={() => setCursor({id,page:page+1})}>Next reviews</button>
                </div>}
              </>}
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
