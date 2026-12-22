import useSpecializations from "../../hooks/useSpecializations";
import { IndianRupee, Save, Briefcase } from "lucide-react";
import { Formik, Field, Form, ErrorMessage } from "formik";
import * as Yup from "yup";

// Professional Info Section
const ProfessionalInfoSection = ({ fetchData, save }) => {
  const { names, error } = useSpecializations();
  const current = fetchData.professionalInfo?.specialization;
  return (
    <Formik
      enableReinitialize={true}
      initialValues={{
        medicalLicenseNumber: fetchData?.professionalInfo?.medicalLicenseNumber || "",
        yearOfExp: fetchData?.professionalInfo?.yearOfExp || "",
        specialization: fetchData?.professionalInfo?.specialization || "",
        subSpeciality: fetchData?.professionalInfo?.subSpeciality || "",
        consultationFees: fetchData?.professionalInfo?.consultationFees || "",
        currentHospital: fetchData?.professionalInfo?.currentHospital || "",
        medicalCouncil: fetchData?.professionalInfo?.medicalCouncil || "",
        languageKnown: fetchData?.professionalInfo?.languageKnown || "",
      }}
      validationSchema={Yup.object({
        yearOfExp: Yup.string().required("Required"),
        specialization: Yup.string().required("Required"),
        consultationFees: Yup.number()
          .required("Required")
          .integer("Use whole rupees")
          .positive("Must be positive"),
        currentHospital: Yup.string().required("Required"),
        medicalCouncil: Yup.string().required("Required"),
      })}
      onSubmit={save("updateProfessionalInfo")}
    >
      {({ isSubmitting }) => (
        <Form>
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-6">
              <div className="flex items-center gap-3">
                <Briefcase className="h-6 w-6 text-white" />
                <h2 className="text-2xl font-bold text-white">Professional Information</h2>
              </div>
            </div>

            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Medical License Number
                  </label>
                  <Field
                    name="medicalLicenseNumber"
                    readOnly
                    type="text"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter license number"
                  />
                  <ErrorMessage
                    name="medicalLicenseNumber"
                    component="div"
                    className="text-red-500 text-xs mt-1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Medical Council</label>
                  <Field
                    name="medicalCouncil"
                    type="text"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., NMC"
                  />
                  <ErrorMessage name="medicalCouncil" component="div" className="text-red-500 text-xs mt-1" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Years of Experience</label>
                  <Field
                    as="select"
                    name="yearOfExp"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select experience</option>
                    {fetchData.professionalInfo?.yearOfExp &&
                      !["0-1", "1-2", "2-5", "5-10", "10+"].includes(
                        fetchData.professionalInfo.yearOfExp,
                      ) && (
                        <option value={fetchData.professionalInfo.yearOfExp}>
                          {fetchData.professionalInfo.yearOfExp}
                        </option>
                      )}
                    <option value="0-1">0-1 years</option>
                    <option value="1-2">1-2 years</option>
                    <option value="2-5">2-5 years</option>
                    <option value="5-10">5-10 years</option>
                    <option value="10+">10+ years</option>
                  </Field>
                  <ErrorMessage name="yearOfExp" component="div" className="text-red-500 text-xs mt-1" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Current Hospital</label>
                  <Field
                    name="currentHospital"
                    type="text"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Hospital name"
                  />
                  <ErrorMessage
                    name="currentHospital"
                    component="div"
                    className="text-red-500 text-xs mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Specialization</label>
                  <Field as="select" name="specialization" className="w-full p-3 border rounded-xl">
                    <option value="">Select specialization</option>
                    {current && !names.includes(current) && (
                      <option value={current}>{current} (current)</option>
                    )}
                    {names.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </Field>
                  {error && <p role="alert">Could not load other specializations.</p>}
                  <ErrorMessage name="specialization" component="div" className="text-red-500 text-xs mt-1" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Sub-Speciality</label>
                  <Field
                    name="subSpeciality"
                    type="text"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Sub-speciality (optional)"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <IndianRupee className="inline h-4 w-4 mr-1" />
                    Consultation Fees (₹)
                  </label>
                  <Field
                    name="consultationFees"
                    type="number"
                    min="0"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter fees"
                  />
                  <ErrorMessage
                    name="consultationFees"
                    component="div"
                    className="text-red-500 text-xs mt-1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Languages Known</label>
                  <Field
                    name="languageKnown"
                    type="text"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., English, Hindi"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-400 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Professional Info
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </Form>
      )}
    </Formik>
  );
};
export default ProfessionalInfoSection;
