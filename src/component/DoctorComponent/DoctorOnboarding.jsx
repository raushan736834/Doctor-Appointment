import { useEffect, useState } from "react";
import { User, Briefcase, GraduationCap, Clock, FileText, Shield } from "lucide-react";
import { useAuth } from "../GlobalComponent/AuthProvider";
import { useApiService } from "../../hooks/useAuthWithAxios";
import { useNavigate } from "react-router-dom";
import PersonalInfoStep from "./OnboardingSteps/PersonalInfoStep";
import ProfessionalInfoStep from "./OnboardingSteps/ProfessionalInfoStep";
import EducationStep from "./OnboardingSteps/EducationStep";
import AvailabilityStep from "./OnboardingSteps/AvailabilityStep";
import DocumentsStep from "./OnboardingSteps/DocumentsStep";
import ReviewStep from "./OnboardingSteps/ReviewStep";
import OnboardingProgress from "./OnboardingProgress";
import OnboardingNavigation from "./OnboardingNavigation";
import { onboardingRequest } from "./onboardingRequest";

const steps = [
  {
    id: 1,
    title: "Personal Info",
    icon: User,
    description: "Basic information",
  },
  {
    id: 2,
    title: "Professional",
    icon: Briefcase,
    description: "Medical credentials",
  },
  {
    id: 3,
    title: "Education",
    icon: GraduationCap,
    description: "Academic background",
  },
  {
    id: 4,
    title: "Clinic Info",
    icon: Clock,
    description: "Clinic preferences",
  },
  {
    id: 5,
    title: "Documents",
    icon: FileText,
    description: "Upload certificates",
  },
  { id: 6, title: "Review", icon: Shield, description: "Final review" },
];

const DoctorOnboarding = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [doctorData, setDoctorData] = useState({});
  const [reviewValidation, setReviewValidation] = useState({
    allAgreementsAccepted: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stepError, setStepError] = useState("");
  const [submitError, setSubmitError] = useState(null);
  const api = useApiService();
  const { reviewSubmitted } = useAuth();
  const navigate = useNavigate();

  const updateDoctorData = (section, data) => {
    setDoctorData((prev) => {
      if (data === null || data === undefined) {
        return prev;
      }

      // If data signals skip without payload, keep existing section untouched
      if (
        typeof data === "object" &&
        !Array.isArray(data) &&
        Object.keys(data).length === 1 &&
        data.__skipApi
      ) {
        return prev;
      }

      let nextSectionValue;

      if (Array.isArray(data)) {
        nextSectionValue = data;
      } else if (Array.isArray(data?.doctorEducation)) {
        nextSectionValue = data.doctorEducation;
      } else if (Array.isArray(prev[section])) {
        // Preserve array type when existing section is an array
        nextSectionValue = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
            ? data.items
            : prev[section];
      } else {
        nextSectionValue = {
          ...(prev[section] || {}),
          ...data,
        };
      }

      return {
        ...prev,
        [section]: nextSectionValue,
      };
    });
  };

  useEffect(() => {
    fetchDoctorData();
  }, []);

  const fetchDoctorData = async () => {
    try {
      const response = await api.get("/api/doctors/getDoctorDetails");
      if (response?.success) {
        // Normalize backend shapes to the form components' expected shapes
        const raw = response?.data || {};
        const normalized = { ...raw };

        // If backend returns education wrapped as { doctorEducation: [...] }, unwrap it.
        if (normalized.education && normalized.education.doctorEducation) {
          normalized.education = normalized.education.doctorEducation;
        }

        if (Array.isArray(normalized.documents)) {
          normalized.documents = Object.fromEntries(
            normalized.documents.map((doc) => [doc.fileName, { ...doc, name: doc.fileName }]),
          );
        }
        // Ensure documents is always an object (not undefined or null)
        if (!normalized.documents || typeof normalized.documents !== "object") {
          normalized.documents = {};
        }

        setDoctorData(normalized);
      } else {
        setDoctorData({});
      }
    } catch (error) {
      setDoctorData({});
    }
  };

  const handleStepSubmit = async (stepData) => {
    const getCurrentSectionKey = (step) => {
      switch (step) {
        case 1:
          return "personalInfo";
        case 2:
          return "professionalInfo";
        case 3:
          return "education";
        case 4:
          return "clinicInfos";
        case 5:
          return "documents";
        case 6:
          return "review";
        default:
          return "";
      }
    };

    try {
      // If child indicated to skip API (no changes), update state and advance
      if (stepData && stepData.__skipApi) {
        // Still update the local state to ensure consistency
        const sectionKey = getCurrentSectionKey(currentStep);
        if (sectionKey) {
          updateDoctorData(sectionKey, stepData);
        }
        setCurrentStep((s) => s + 1);
        return;
      }

      const { endpoint, requestData, sectionKey } = onboardingRequest(currentStep, stepData);

      if (endpoint) {
        const config =
          currentStep === 1 || currentStep === 5
            ? {
                headers: {
                  "Content-Type": "multipart/form-data",
                  Accept: "application/json",
                },
              }
            : {};
        let response = null;
        if (currentStep === 6) {
          response = await api.post(endpoint, {}, config);
        } else {
          response = await api.put(endpoint, requestData, config);
        }

        if (response.success) {
          // Update the doctor data in state with the correct section key
          // Education step returns an array under `doctorEducation` -> store it as an array
          if (sectionKey === "education") {
            // If stepData contains doctorEducation array, use it; otherwise fall back to stepData
            const edu = stepData && stepData.doctorEducation ? stepData.doctorEducation : stepData;
            setDoctorData((prev) => ({ ...prev, education: edu }));
          } else {
            updateDoctorData(sectionKey, stepData);
          }

          // Move to next step
          setStepError("");
          setCurrentStep(currentStep + 1);
        } else {
          // You might want to show an error message to the user here
          throw new Error("Failed to submit data");
        }
      }
    } catch {
      setStepError("Could not complete this step. Check your details and try again.");
    }
  };

  const nextStep = () => {
    // Find and trigger form submission
    const currentForm = document.querySelector("form");
    if (currentForm) {
      // Create and dispatch a submit event
      const submitEvent = new Event("submit", {
        cancelable: true,
        bubbles: true,
      });
      currentForm.dispatchEvent(submitEvent);
    } else {
      // If no form is found, move to next step directly
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const navigateToStep = (stepNumber) => {
    if (stepNumber >= 1 && stepNumber <= steps.length) {
      setCurrentStep(stepNumber);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <PersonalInfoStep
            data={doctorData.personalInfo}
            updateData={(data) => updateDoctorData("personalInfo", data)}
            onSubmit={handleStepSubmit}
          />
        );
      case 2:
        return (
          <ProfessionalInfoStep
            data={doctorData.professionalInfo}
            updateData={(data) => updateDoctorData("professionalInfo", data)}
            onSubmit={handleStepSubmit}
          />
        );
      case 3:
        return (
          <EducationStep
            key={currentStep}
            data={doctorData.education}
            updateData={(data) => updateDoctorData("education", data)}
            onSubmit={handleStepSubmit}
          />
        );
      case 4:
        return (
          <AvailabilityStep
            data={doctorData.clinicInfos}
            updateData={(data) => updateDoctorData("availability", data)}
            onSubmit={handleStepSubmit}
          />
        );
      case 5:
        return (
          <DocumentsStep
            key={currentStep}
            data={doctorData.documents}
            updateData={(data) => updateDoctorData("documents", data)}
            onSubmit={handleStepSubmit}
          />
        );

      case 6:
        return (
          <ReviewStep
            doctorData={doctorData}
            updateData={updateDoctorData}
            onNavigateToStep={navigateToStep}
            onValidationChange={setReviewValidation}
          />
        );
      default:
        return null;
    }
  };

  // Check if all agreements are accepted and required documents are uploaded
  const requiredDocuments = [
    { key: "medicalLicense", label: "Medical License" },
    { key: "boardCertificate", label: "Board Certificate" },
    { key: "malpracticeInsurance", label: "Malpractice Insurance" },
  ];

  const allRequiredDocsUploaded = requiredDocuments.every(
    (doc) => doctorData.documents && doctorData.documents[doc.key],
  );

  // Use reviewValidation state from ReviewStep instead of doctorData.agreements
  const canSubmitApplication = reviewValidation.allAgreementsAccepted;

  const handleSubmitApplication = async () => {
    if (!canSubmitApplication) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Submit the application using POST request to review endpoint
      const response = await api.post("api/doctors/review", {});

      if (response.success) {
        // Update doctor data with the response if needed
        if (response.data) {
          updateDoctorData("review", response.data);
        }

        // Show success message
        reviewSubmitted();
        navigate("/doctor/afterReview", { replace: true, state: { doctor: doctorData } });

        // Refresh doctor data to get updated status
        await fetchDoctorData();
      } else {
        setSubmitError(response.error || "Failed to submit application. Please try again.");
      }
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "An error occurred while submitting your application. Please try again.";
      setSubmitError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen py-8">
      <div className="max-w-4xl mx-auto">
        {stepError && (
          <p role="alert" className="text-red-700">
            {stepError}
          </p>
        )}
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Welcome to HeyDoctor</h1>
          <p className="text-xl text-gray-600">Join our network of healthcare professionals</p>
        </div>

        <OnboardingProgress steps={steps} currentStep={currentStep} />

        {/* Main Content */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100">
          <div className="p-8">{renderStep()}</div>

          {/* Navigation Buttons */}
          <OnboardingNavigation
            currentStep={currentStep}
            steps={steps}
            prevStep={prevStep}
            handleSubmitApplication={handleSubmitApplication}
            canSubmitApplication={canSubmitApplication}
            isSubmitting={isSubmitting}
            submitError={submitError}
            nextStep={nextStep}
          />
        </div>
      </div>
    </div>
  );
};

export default DoctorOnboarding;
