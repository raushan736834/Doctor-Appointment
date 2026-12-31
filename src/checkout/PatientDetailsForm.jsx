import {useQuery} from "@tanstack/react-query";
import {useApiService} from "../hooks/useAuthWithAxios";
import { AlertCircle, User, CheckCircle, Mail } from "lucide-react";

export default function PatientDetailsForm({
  errMsg,
  errRef,
  selectedPatient,
  setSelectedPatient,
  fetchUserFullname,
  errors,
  touched,
  formData,
  handleInputChange,
  handleBlur,
  email,
}) {
  const api=useApiService();
  const family=useQuery({
    queryKey:["patientIdentities",email],
    enabled:selectedPatient==="someone-else" && !!email,
    queryFn:async({signal})=>(await api.get("/appointment/user/patient-identities",{}, {signal})).data,
    staleTime:0,gcTime:0
  });
  return (
    <>
      {/* Error Message */}
      {errMsg && (
        <div className="flex items-center gap-3 p-4 bg-red-50/80 border-l-4 border-red-500 rounded-xl backdrop-blur-sm">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <p ref={errRef} className="text-red-700 text-sm font-medium">
            {errMsg}
          </p>
        </div>
      )}

      {/* Patient Selection */}
      <div>
        <label className="co-fs-label">This appointment is for:</label>
        <div className="co-radio-group">
          <div
            className={`co-radio-card ${selectedPatient === "myself" ? "selected" : ""}`}
            onClick={() => setSelectedPatient("myself")}
            style={{ animationDelay: "0.1s" }}
          >
            <div className="co-rc-circle">
              <div className="co-rc-dot"></div>
            </div>
            <div className="co-rc-avatar">
              <User className="w-5 h-5 co-rc-icon" />
            </div>
            <span className="co-rc-text">{fetchUserFullname || "Myself"} (Myself)</span>
          </div>

          <div
            className={`co-radio-card ${selectedPatient === "someone-else" ? "selected" : ""}`}
            onClick={() => setSelectedPatient("someone-else")}
            style={{ animationDelay: "0.2s" }}
          >
            <div className="co-rc-circle">
              <div className="co-rc-dot"></div>
            </div>
            <div className="co-rc-avatar">
              <User className="w-5 h-5 co-rc-icon" />
            </div>
            <span className="co-rc-text">Someone Else</span>
          </div>
        </div>
      </div>

      {/* Patient Details Form */}
      <div className="co-form-section">
        {selectedPatient==="someone-else"&&<div className="co-input-group">
          <label className="co-ig-label" htmlFor="family-person">Patient profile</label>
          <select className="w-full rounded-xl border bg-white p-3" id="family-person"
              value={formData.patientIdentityId||""} onChange={e=>{
                const person=family.data?.find(p=>p.id===e.target.value);
                handleInputChange("patientIdentityId",person?.id||"");
                handleInputChange("patientFullName",person?.name||"");
                handleInputChange("patientEmail","");
                handleInputChange("phone","");
              }}>
            <option value="">Create a separate patient profile</option>
            {family.data?.map(p=><option key={p.id} value={p.id}>{p.name} · {p.id.slice(-8)}</option>)}
          </select>
          <p className="mt-2 text-sm text-slate-600">Select a saved profile only for the same person. If unsure, create a separate profile.</p>
          {family.isError&&<button type="button" onClick={()=>family.refetch()}>Retry loading saved profiles</button>}
        </div>}
        {/* Name Field */}
        <div className="co-input-group" style={{ animationDelay: "0.3s" }}>
          <label className="co-ig-label">
            {selectedPatient === "myself" ? "Your Full Name" : "Patient's Full Name"}
          </label>
          <div
            className={`co-input-wrapper ${errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] ? "error" : ""} ${touched[selectedPatient === "myself" ? "fullName" : "patientFullName"] && !errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] && ((selectedPatient === "myself" ? formData.fullName : formData.patientFullName) || "").length > 0 ? "success" : ""}`}
          >
            {errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] ? (
              <AlertCircle className="w-5 h-5 co-input-icon" />
            ) : (
              <User className="w-5 h-5 co-input-icon" />
            )}
            <input
              type="text"
              placeholder={
                selectedPatient === "myself" ? "Enter your full name" : "Enter patient's full name"
              }
              readOnly={selectedPatient==="someone-else" && !!formData.patientIdentityId}
              value={selectedPatient === "myself" ? formData.fullName || "" : formData.patientFullName || ""}
              onChange={(e) =>
                handleInputChange(
                  selectedPatient === "myself" ? "fullName" : "patientFullName",
                  e.target.value,
                )
              }
              onBlur={() => handleBlur(selectedPatient === "myself" ? "fullName" : "patientFullName")}
              className={`co-input ${errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] ? "error" : ""} ${touched[selectedPatient === "myself" ? "fullName" : "patientFullName"] && !errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] && ((selectedPatient === "myself" ? formData.fullName : formData.patientFullName) || "").length > 0 ? "success" : ""} ${((selectedPatient === "myself" ? formData.fullName : formData.patientFullName) || "").length > 0 ? "filled" : ""}`}
              required
            />
            {touched[selectedPatient === "myself" ? "fullName" : "patientFullName"] &&
              !errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] &&
              ((selectedPatient === "myself" ? formData.fullName : formData.patientFullName) || "").length >
                0 && <CheckCircle className="w-5 h-5 co-success-icon" />}
          </div>
          {errors[selectedPatient === "myself" ? "fullName" : "patientFullName"] && (
            <div className="co-error-msg">
              <AlertCircle className="w-4 h-4" />
              {errors[selectedPatient === "myself" ? "fullName" : "patientFullName"]}
            </div>
          )}
        </div>

        {/* Email Field */}
        <div className="co-input-group" style={{ animationDelay: "0.35s" }}>
          <label className="co-ig-label">
            {selectedPatient === "myself" ? "Your Email" : "Patient's Email"}
          </label>
          <div
            className={`co-input-wrapper ${selectedPatient !== "myself" && errors.patientEmail ? "error" : ""} ${selectedPatient !== "myself" && touched.patientEmail && !errors.patientEmail && (formData.patientEmail || "").length > 0 ? "success" : ""}`}
          >
            {selectedPatient !== "myself" && errors.patientEmail ? (
              <AlertCircle className="w-5 h-5 co-input-icon" />
            ) : (
              <Mail className="w-5 h-5 co-input-icon" />
            )}
            <input
              type="email"
              value={selectedPatient === "myself" ? email || "" : formData.patientEmail || ""}
              onChange={
                selectedPatient === "someone-else"
                  ? (e) => handleInputChange("patientEmail", e.target.value)
                  : undefined
              }
              onBlur={selectedPatient === "someone-else" ? () => handleBlur("patientEmail") : undefined}
              readOnly={selectedPatient === "myself"}
              placeholder={
                selectedPatient === "myself" ? "Enter your email address" : "Enter patient's email"
              }
              className={`co-input ${selectedPatient !== "myself" && errors.patientEmail ? "error" : ""} ${selectedPatient !== "myself" && touched.patientEmail && !errors.patientEmail && (formData.patientEmail || "").length > 0 ? "success" : ""} ${(selectedPatient === "myself" ? email : formData.patientEmail || "").length > 0 ? "filled" : ""}`}
              required={selectedPatient === "someone-else"}
            />
            {selectedPatient !== "myself" &&
              touched.patientEmail &&
              !errors.patientEmail &&
              (formData.patientEmail || "").length > 0 && <CheckCircle className="w-5 h-5 co-success-icon" />}
          </div>
          {selectedPatient !== "myself" && errors.patientEmail && (
            <div className="co-error-msg">
              <AlertCircle className="w-4 h-4" />
              {errors.patientEmail}
            </div>
          )}
        </div>

        {/* Phone Field */}
        <div className="co-input-group" style={{ animationDelay: "0.4s" }}>
          <label className="co-ig-label">
            Phone Number <span className="co-ig-opt">(Optional)</span>
          </label>
          <div
            className={`co-input-wrapper ${errors.phone ? "error" : ""} ${touched.phone && !errors.phone && (formData.phone || "").length > 0 ? "success" : ""}`}
          >
            <div className="co-phone-prefix">+91</div>
            <input
              type="tel"
              placeholder="Enter phone number"
              value={formData.phone || ""}
              onChange={(e) => handleInputChange("phone", e.target.value)}
              onBlur={() => handleBlur("phone")}
              className={`co-input phone-type ${errors.phone ? "error" : ""} ${touched.phone && !errors.phone && (formData.phone || "").length > 0 ? "success" : ""} ${(formData.phone || "").length > 0 ? "filled" : ""}`}
            />
            {touched.phone && !errors.phone && (formData.phone || "").length > 0 && (
              <CheckCircle className="w-5 h-5 co-success-icon" />
            )}
          </div>
          {errors.phone && (
            <div className="co-error-msg">
              <AlertCircle className="w-4 h-4" />
              {errors.phone}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
