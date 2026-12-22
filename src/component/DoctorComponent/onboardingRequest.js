export function onboardingRequest(currentStep, stepData) {
  let endpoint = "";
  let requestData;
  let sectionKey = "";

  switch (currentStep) {
    case 1:
      endpoint = "api/doctors/personalDetails";
      sectionKey = "personalInfo";
      // For personal info step, handle multipart form data
      requestData = new FormData();
      // Create a copy of stepData without the profilePhoto
      const doctorObj = { ...stepData };
      delete doctorObj.profilePhoto;
      // Append the doctor data as JSON string
      requestData.append("doctor", JSON.stringify(doctorObj));

      // Append the profile image if exists
      if (stepData.profilePhoto instanceof File) {
        requestData.append("profileImage", stepData.profilePhoto);
      }
      break;
    case 2:
      endpoint = "api/doctors/professional";
      sectionKey = "professionalInfo";
      requestData = stepData;
      break;
    case 3:
      endpoint = "api/doctors/education";
      sectionKey = "education";
      requestData =
        stepData && Array.isArray(stepData.doctorEducation)
          ? stepData.doctorEducation
          : Array.isArray(stepData)
            ? stepData
            : stepData?.doctorEducation || stepData;
      break;
    case 4:
      endpoint = "api/doctors/clinicInfo";
      sectionKey = "clinicInfos";
      requestData = stepData;
      break;
    case 5:
      endpoint = "api/doctors/documents";
      sectionKey = "documents";

      requestData = new FormData();

      // Explicit keys expected by backend
      const requiredDocs = ["medicalLicense", "boardCertificate", "malpracticeInsurance"];
      const optionalDocs = ["cv"];

      // Append required docs (even if missing, send empty placeholder)
      requiredDocs.forEach((key) => {
        const file = stepData[key];
        if (file instanceof File) {
          requestData.append(key, file, key);
        } else {
          // send empty placeholder to prevent MissingServletRequestPartException
          requestData.append(key, new Blob([]), "");
        }
      });

      // Append optional docs only if present
      optionalDocs.forEach((key) => {
        const file = stepData[key];
        if (file instanceof File) {
          requestData.append(key, file, key);
        }
      });
      break;
    case 6:
      endpoint = "api/doctors/review";
      sectionKey = "review";
    default:
      break;
  }
  return { endpoint, requestData, sectionKey };
}
