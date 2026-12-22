import { GraduationCap, Plus, TrashIcon, Save } from "lucide-react";
import { Formik, Field, Form, ErrorMessage, FieldArray } from "formik";
import * as Yup from "yup";
import years, { currentYear } from "./educationYears";
// Education Section

// Education Section
const EducationSection = ({ fetchData, save }) => (
  <Formik
    enableReinitialize={true}
    initialValues={{
      education:
        fetchData?.education?.length > 0
          ? fetchData.education
          : [{ schoolName: "", degreeName: "", completionYear: "" }],
    }}
    validationSchema={Yup.object({
      education: Yup.array()
        .of(
          Yup.object().shape({
            schoolName: Yup.string().required("Required"),
            degreeName: Yup.string().required("Required"),
            completionYear: Yup.number().required("Required").max(currentYear, "Year cannot be in future"),
          }),
        )
        .min(1, "At least one education is required"),
    })}
    onSubmit={save("updateEducation")}
  >
    {({ isSubmitting, values }) => (
      <Form>
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-6">
            <div className="flex items-center gap-3">
              <GraduationCap className="h-6 w-6 text-white" />
              <h2 className="text-2xl font-bold text-white">Education & Qualifications</h2>
            </div>
          </div>

          <div className="p-8 space-y-6">
            <FieldArray name="educations">
              {({ push, remove }) => (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium text-gray-800">Education Details</h3>
                    <button
                      type="button"
                      onClick={() =>
                        push({
                          schoolName: "",
                          degreeName: "",
                          completionYear: "",
                        })
                      }
                      className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                      Add Education
                    </button>
                  </div>

                  {values.education.map((edu, index) => (
                    <div key={index} className="bg-gray-50 rounded-xl p-6 space-y-4 border border-gray-200">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-gray-800">Education {index + 1}</h4>
                        {values.education.length > 1 && (
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50 transition-colors"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Degree Name</label>
                          <Field
                            name={`education[${index}].degreeName`}
                            placeholder="e.g., MBBS, MD"
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                          <ErrorMessage
                            name={`education[${index}].degreeName`}
                            component="p"
                            className="text-red-500 text-xs mt-1"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            School/University
                          </label>
                          <Field
                            name={`education[${index}].schoolName`}
                            placeholder="Institution name"
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                          <ErrorMessage
                            name={`education[${index}].schoolName`}
                            component="p"
                            className="text-red-500 text-xs mt-1"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Completion Year
                          </label>
                          <Field
                            as="select"
                            name={`education[${index}].completionYear`}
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
                            name={`education[${index}].completionYear`}
                            component="p"
                            className="text-red-500 text-xs mt-1"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </FieldArray>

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
                    Save Education Info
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
export default EducationSection;
