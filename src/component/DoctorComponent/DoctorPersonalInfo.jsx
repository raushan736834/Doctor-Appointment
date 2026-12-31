import Shimmer from "../Shimmer/Shimmer";
import { useState, useEffect } from "react";
import { User, GraduationCap, Building, Briefcase } from "lucide-react";
import { useApiService } from "../../hooks/useAuthWithAxios";
import PersonalInfoSection from "./PersonalInfoSection";
import ProfessionalInfoSection from "./ProfessionalInfoSection";
import EducationSection from "./EducationSection";
import ClinicInfoSection from "./ClinicInfoSection";

const weekdays = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

function normalize(profile) {
  if (!profile?.personalInfo) throw new Error("Missing doctor profile");
  const clinic = profile.clinicInfos;
  const hours = weekdays.map((days) => {
    const h = clinic?.operatingHours?.find((item) => item.days === days);
    return { days, open: h?.open || "", close: h?.close || "", isClosedToday: h?.isClosedToday ?? !h };
  });
  return { ...profile, clinicInfos: { ...clinic, operatingHours: hours } };
}

const DoctorPersonalInfo = () => {
  const api = useApiService();
  const [activeSection, select] = useState("personal");
  const [fetchData, setProfile] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [notice, setNotice] = useState(null);
  const [reviews, setReviews] = useState([]);
  useEffect(() => {
    let current = true;
    api
      .get("/api/doctors/credential-reviews")
      .then(({ data }) => {
        if (current && Array.isArray(data)) setReviews(data);
      })
      .catch(() => {
        if (current) setReviews(null);
      });
    return () => {
      current = false;
    };
  }, [api, attempt]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadFailed(false);
    api
      .get("/api/doctors/getDoctorDetails")
      .then((response) => {
        if (!response?.success) throw new Error();
        if (active) setProfile(normalize(response.data));
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, [api, attempt]);

  const setActiveSection = (section) => {
    if (saving) return;
    select(section);
    setNotice(null);
  };

  const save = (endpoint) => async (values) => {
    if (saving) return;
    const section = {
      updatePersonalInfo: "personalInfo",
      updateProfessionalInfo: "professionalInfo",
      updateEducation: "education",
      updateClinicInfo: "clinicInfos",
    }[endpoint];
    const body = { ...values };
    if (section === "personalInfo") {
      delete body.email;
      if (body.profileImage === (fetchData.personalInfo.profileImage || "")) delete body.profileImage;
      else body.profileImage = body.profileImage.split(",").pop();
    }
    if (section === "professionalInfo") delete body.medicalLicenseNumber;
    if (section === "clinicInfos") {
      const invalid = body.operatingHours.find(
        (h) => !h.isClosedToday && (!h.open || !h.close || h.open >= h.close),
      );
      if (invalid) {
        setNotice({ error: true, message: "Check opening and closing times for " + invalid.days });
        return;
      }
      body.operatingHours = body.operatingHours.map((h) => ({
        ...h,
        open: h.open || null,
        close: h.close || null,
      }));
    }
    setNotice(null);
    setSaving(true);
    try {
      const result = await api.put("/api/doctors/" + endpoint, body);
      if (!result?.success) throw new Error();
      if (result.data?.pendingReview) {
        setProfile(null);
        retry((n) => n + 1);
      } else
        setProfile((old) =>
          normalize({
            ...old,
            [section]: section === "education" ? body.education : { ...old[section], ...body },
          }),
        );
      setNotice({ message: result.message || "Changes saved" });
    } catch (error) {
      const message =
        error.status === 400
          ? "Check the entered details and remove duplicate qualifications."
          : error.status === 403
            ? "This account cannot edit the profile."
            : "Could not save changes. Please try again.";
      setNotice({ error: true, message });
    } finally {
      setSaving(false);
    }
  };

  if (loadFailed)
    return (
      <p role="alert">
        Could not load your profile. <button onClick={() => retry(attempt + 1)}>Retry</button>
      </p>
    );
  if (!fetchData) return <Shimmer variant="profile" label="Loading profile…"/>;
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {notice && (
          <p
            role={notice.error ? "alert" : "status"}
            className={notice.error ? "p-4 text-red-700" : "p-4 text-green-700"}
          >
            {notice.message}
          </p>
        )}

        {reviews === null && <p>Credential review history unavailable.</p>}
        {reviews?.length > 0 && (
          <details className="p-3 bg-white mb-3">
            <summary>Credential review history</summary>
            {reviews.map((r) => (
              <p key={r.id}>
                {r.section} · {r.decision} · {new Date(r.submittedAt).toLocaleDateString()} {r.reason}
              </p>
            ))}
          </details>
        )}
        {["professional", "education"].includes(activeSection) && (
          <p className="mb-3 p-3 bg-blue-50">
            Changes to credentials require admin approval. Fees and other ordinary settings update
            immediately.
          </p>
        )}
        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-6 overflow-hidden">
          <div className="block md:flex md:flex-wrap border-b border-gray-200">
            <button
              onClick={() => setActiveSection("personal")}
              className={`flex-1 min-w-fit px-6 py-4 text-sm font-medium transition-colors ${
                activeSection === "personal"
                  ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600"
                  : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
              }`}
            >
              <User className="inline h-4 w-4 mr-2" />
              Personal Info
            </button>
            <button
              onClick={() => setActiveSection("professional")}
              className={`flex-1 min-w-fit px-6 py-4 text-sm font-medium transition-colors ${
                activeSection === "professional"
                  ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600"
                  : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
              }`}
            >
              <Briefcase className="inline h-4 w-4 mr-2" />
              Professional Info
            </button>
            <button
              onClick={() => setActiveSection("education")}
              className={`flex-1 min-w-fit px-6 py-4 text-sm font-medium transition-colors ${
                activeSection === "education"
                  ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600"
                  : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
              }`}
            >
              <GraduationCap className="inline h-4 w-4 mr-2" />
              Education
            </button>
            <button
              onClick={() => setActiveSection("clinic")}
              className={`flex-1 min-w-fit px-6 py-4 text-sm font-medium transition-colors ${
                activeSection === "clinic"
                  ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600"
                  : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
              }`}
            >
              <Building className="inline h-4 w-4 mr-2" />
              Clinic Info
            </button>
          </div>
        </div>

        {/* Content Sections */}
        <fieldset disabled={saving} className="space-y-6">
          {activeSection === "personal" && <PersonalInfoSection fetchData={fetchData} save={save} />}
          {activeSection === "professional" && <ProfessionalInfoSection fetchData={fetchData} save={save} />}
          {activeSection === "education" && <EducationSection fetchData={fetchData} save={save} />}
          {activeSection === "clinic" && <ClinicInfoSection fetchData={fetchData} save={save} />}
        </fieldset>
      </div>
    </div>
  );
};

export default DoctorPersonalInfo;
