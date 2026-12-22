import { useState } from "react";
import { Phone, Mail, MapPin, Building, Clock, Save } from "lucide-react";
import { Formik, Field, Form, ErrorMessage, FieldArray } from "formik";
import * as Yup from "yup";
import years, { currentYear } from "./educationYears";
// Clinic Info Section

// Clinic Info Section
const ClinicInfoSection = ({ fetchData, save }) => {
  const [isOperatingHoursExpanded, setIsOperatingHoursExpanded] = useState(true);
  return (
    <Formik
      enableReinitialize={true}
      initialValues={{
        clinicName: fetchData?.clinicInfos?.clinicName || "",
        clinicType: fetchData?.clinicInfos?.clinicType || "",
        clinicPhone: fetchData?.clinicInfos?.clinicPhone || "",
        clinicEmail: fetchData?.clinicInfos?.clinicEmail || "",
        establishedYear: fetchData?.clinicInfos?.establishedYear || "",
        clinicAddress: fetchData?.clinicInfos?.clinicAddress || "",
        clinicCity: fetchData?.clinicInfos?.clinicCity || "",
        clinicState: fetchData?.clinicInfos?.clinicState || "",
        clinicPincode: fetchData?.clinicInfos?.clinicPincode || "",
        consultationDuration: fetchData?.clinicInfos?.consultationDuration || "",
        operatingHours: fetchData.clinicInfos.operatingHours,
      }}
      validationSchema={Yup.object({
        clinicName: Yup.string().required("Required"),
        clinicType: Yup.string().required("Required"),
        clinicPhone: Yup.string()
          .required("Required")
          .matches(/^\d{10}$/, "Phone must be 10 digits"),
        clinicEmail: Yup.string().email("Invalid email").required("Required"),
        establishedYear: Yup.number().required("Required").max(currentYear, "Year cannot be in future"),
        clinicAddress: Yup.string().required("Required"),
        clinicCity: Yup.string().required("Required"),
        clinicState: Yup.string().required("Required"),
        clinicPincode: Yup.string()
          .required("Required")
          .matches(/^\d{6}$/, "Pincode must be 6 digits"),
        consultationDuration: Yup.number().required("Required").integer().min(1).max(1440),
      })}
      onSubmit={save("updateClinicInfo")}
    >
      {({ isSubmitting, values, setFieldValue }) => (
        <Form>
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-6">
              <div className="flex items-center gap-3">
                <Building className="h-6 w-6 text-white" />
                <h2 className="text-2xl font-bold text-white">Clinic Information</h2>
              </div>
            </div>

            <div className="p-8 space-y-6">
              {/* Basic Clinic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Clinic Name</label>
                  <Field
                    name="clinicName"
                    type="text"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter clinic name"
                  />
                  <ErrorMessage name="clinicName" component="div" className="text-red-500 text-xs mt-1" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Clinic Type</label>
                  <Field
                    as="select"
                    name="clinicType"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select type</option>
                    {fetchData.clinicInfos.clinicType &&
                      !["General Clinic", "Specialty Clinic", "Multi-Specialty Clinic", "Hospital"].includes(
                        fetchData.clinicInfos.clinicType,
                      ) && (
                        <option value={fetchData.clinicInfos.clinicType}>
                          {fetchData.clinicInfos.clinicType}
                        </option>
                      )}
                    <option value="General Clinic">General Clinic</option>
                    <option value="Specialty Clinic">Specialty Clinic</option>
                    <option value="Multi-Specialty Clinic">Multi-Specialty Clinic</option>
                    <option value="Hospital">Hospital</option>
                  </Field>
                  <ErrorMessage name="clinicType" component="div" className="text-red-500 text-xs mt-1" />
                </div>
              </div>

              {/* Contact Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Phone className="inline h-4 w-4 mr-1" />
                    Clinic Phone
                  </label>
                  <Field
                    name="clinicPhone"
                    type="tel"
                    maxLength="10"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="10-digit phone"
                  />
                  <ErrorMessage name="clinicPhone" component="div" className="text-red-500 text-xs mt-1" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Mail className="inline h-4 w-4 mr-1" />
                    Clinic Email
                  </label>
                  <Field
                    name="clinicEmail"
                    type="email"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="clinic@example.com"
                  />
                  <ErrorMessage name="clinicEmail" component="div" className="text-red-500 text-xs mt-1" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Established Year</label>
                  <Field
                    as="select"
                    name="establishedYear"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select year</option>
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </Field>
                  <ErrorMessage
                    name="establishedYear"
                    component="div"
                    className="text-red-500 text-xs mt-1"
                  />
                </div>
              </div>

              {/* Address */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-800 flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-blue-600" />
                  Clinic Address
                </h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <Field
                    name="clinicAddress"
                    type="text"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter clinic address"
                  />
                  <ErrorMessage name="clinicAddress" component="div" className="text-red-500 text-xs mt-1" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                    <Field
                      name="clinicCity"
                      type="text"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="City"
                    />
                    <ErrorMessage name="clinicCity" component="div" className="text-red-500 text-xs mt-1" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                    <Field
                      name="clinicState"
                      type="text"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="State"
                    />
                    <ErrorMessage name="clinicState" component="div" className="text-red-500 text-xs mt-1" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Pincode</label>
                    <Field
                      name="clinicPincode"
                      type="text"
                      maxLength="6"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="6-digit pincode"
                    />
                    <ErrorMessage
                      name="clinicPincode"
                      component="div"
                      className="text-red-500 text-xs mt-1"
                    />
                  </div>
                </div>
              </div>

              {/* Consultation Duration */}
              <div className="max-w-xs">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Clock className="inline h-4 w-4 mr-1" />
                  Consultation Duration (minutes)
                </label>
                <Field
                  name="consultationDuration"
                  type="number"
                  min="0"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., 30"
                />
                <ErrorMessage
                  name="consultationDuration"
                  component="div"
                  className="text-red-500 text-xs mt-1"
                />
              </div>

              {/* Operating Hours */}
              <div className="space-y-4 bg-gray-200 px-4 md:px-6 lg:md-8 py-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-800">Operating Hours</h3>
                  <button
                    type="button"
                    onClick={() => setIsOperatingHoursExpanded(!isOperatingHoursExpanded)}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    {isOperatingHoursExpanded ? (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                        Collapse
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 19l7-7-7-7"
                          />
                        </svg>
                        Expand
                      </>
                    )}
                  </button>
                </div>
                {isOperatingHoursExpanded && (
                  <FieldArray name="operatingHours">
                    {() => (
                      <div className="space-y-3">
                        {values.operatingHours.map((hour, index) => (
                          <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
                                <input
                                  type="text"
                                  value={hour.days}
                                  disabled
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600"
                                />
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  Opening Time
                                </label>
                                <Field
                                  name={`operatingHours[${index}].open`}
                                  type="time"
                                  disabled={values.operatingHours[index].isClosedToday}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                                />
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  Closing Time
                                </label>
                                <Field
                                  name={`operatingHours[${index}].close`}
                                  type="time"
                                  disabled={values.operatingHours[index].isClosedToday}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                                />
                              </div>

                              <div className="flex items-center gap-2">
                                <Field
                                  name={`operatingHours[${index}].isClosedToday`}
                                  type="checkbox"
                                  className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                                />
                                <label className="text-sm font-medium text-gray-700">Closed</label>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </FieldArray>
                )}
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
                      Save Clinic Info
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
export default ClinicInfoSection;
