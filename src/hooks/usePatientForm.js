import { useState } from "react";
export default function usePatientForm(fetchUserFullname) {
  const [selectedPatient, setSelectedPatient] = useState("myself");
  const [formData, setFormData] = useState({
    fullName: fetchUserFullname || "",
    patientFullName: "",
    patientEmail: "",
    phone: "",
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const validateField = (field, value, pType = selectedPatient) => {
    let error = "";
    if (field === "fullName" || field === "patientFullName") {
      if (!value.trim()) {
        error = "Name is required";
      } else if (value.trim().length < 3) {
        error = "Name must be at least 3 characters";
      } else if (!/^[a-zA-Z\s]*$/.test(value)) {
        error = "Name can only contain letters and spaces";
      }
    } else if (field === "patientEmail") {
      if (pType === "someone-else") {
        if (!value.trim()) {
          error = "Email is required";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          error = "Please enter a valid email address";
        }
      }
    } else if (field === "phone") {
      if (value.trim() && !/^\d{10}$/.test(value)) {
        error = "Phone number must be exactly 10 digits";
      }
    }
    return error;
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const value =
      field === "patientEmail"
        ? formData.patientEmail
        : field === "fullName"
          ? formData.fullName
          : field === "patientFullName"
            ? formData.patientFullName
            : formData.phone;
    const error = validateField(field, value);
    setErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touched[field]) {
      const error = validateField(field, value);
      setErrors((prev) => ({ ...prev, [field]: error }));
    }
  };

  const validateAllFields = () => {
    const newErrors = {};
    if (selectedPatient === "myself") {
      newErrors.fullName = validateField("fullName", formData.fullName);
    } else {
      newErrors.patientFullName = validateField("patientFullName", formData.patientFullName);
      newErrors.patientEmail = validateField("patientEmail", formData.patientEmail);
    }
    newErrors.phone = validateField("phone", formData.phone);

    setErrors(newErrors);

    // Mark all as touched
    setTouched({
      fullName: true,
      patientFullName: true,
      patientEmail: true,
      phone: true,
    });

    const hasErrors = Object.values(newErrors).some((err) => err !== "");
    return !hasErrors;
  };

  const isFormValid = () => {
    if (selectedPatient === "myself") {
      return formData.fullName.trim() !== "";
    } else {
      return formData.patientFullName.trim() !== "" && formData.patientEmail.trim() !== "";
    }
  };
  return {
    selectedPatient,
    setSelectedPatient,
    formData,
    touched,
    errors,
    handleBlur,
    handleInputChange,
    validateAllFields,
    isFormValid,
  };
}
