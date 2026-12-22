import { useState, useRef } from "react";
import { User, Phone, Mail, MapPin, Camera, TrashIcon, Save } from "lucide-react";
import { Formik, Field, Form, ErrorMessage } from "formik";
import * as Yup from "yup";

function photoURL(raw) {
  if (!raw || raw.startsWith("data:")) return raw;
  const format = raw.startsWith("iVBOR") ? "png" : raw.startsWith("R0lG") ? "gif" : "jpeg";
  return "data:image/" + format + ";base64," + raw;
}
// Personal Info Form
const PersonalInfoSection = ({ fetchData, save }) => {
  const fileInputRef = useRef(null);
  const [imagePreview, setImagePreview] = useState(fetchData?.personalInfo?.profileImage || "");

  return (
    <Formik
      enableReinitialize={true}
      initialValues={{
        profileImage: fetchData?.personalInfo?.profileImage || "",
        firstName: fetchData?.personalInfo?.firstName || "",
        lastName: fetchData?.personalInfo?.lastName || "",
        phone: fetchData?.personalInfo?.phone || "",
        email: fetchData?.personalInfo?.email || "",
        dob: fetchData?.personalInfo?.dob || "",
        gender: fetchData?.personalInfo?.gender?.toLowerCase() || "",
        address: fetchData?.personalInfo?.address || "",
        city: fetchData?.personalInfo?.city || "",
        state: fetchData?.personalInfo?.state || "",
        pincode: fetchData?.personalInfo?.pincode || "",
      }}
      validationSchema={Yup.object({
        firstName: Yup.string().required("Required"),
        lastName: Yup.string().required("Required"),
        phone: Yup.string()
          .required("Required")
          .matches(/^\d{10}$/, "Phone must be 10 digits"),

        dob: Yup.date().required("Required"),
        gender: Yup.string().required("Required"),
        address: Yup.string().required("Required"),
        city: Yup.string().required("Required"),
        state: Yup.string().required("Required"),
        pincode: Yup.string()
          .required("Required")
          .matches(/^\d{6}$/, "Pincode must be 6 digits"),
      })}
      onSubmit={save("updatePersonalInfo")}
    >
      {({ isSubmitting, values, setFieldValue }) => {
        const handleFileChange = (event) => {
          const file = event.target.files[0];
          if (file) {
            // Validate file type
            if (!["image/jpeg", "image/png", "image/gif"].includes(file.type)) {
              alert("Please select an image file");
              return;
            }

            // Validate file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
              alert("File size should be less than 5MB");
              return;
            }

            const reader = new FileReader();
            reader.onload = () => {
              const base64String = reader.result;
              setImagePreview(base64String);
              setFieldValue("profileImage", base64String);
            };
            reader.readAsDataURL(file);
          }
        };

        const handleRemovePhoto = () => {
          setImagePreview("");
          setFieldValue("profileImage", "");
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
        };

        return (
          <Form>
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-6">
                <div className="flex items-center gap-3">
                  <User className="h-6 w-6 text-white" />
                  <h2 className="text-2xl font-bold text-white">Personal Information</h2>
                </div>
              </div>

              <div className="p-8 space-y-6">
                {/* Profile Photo */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                  <div className="relative group">
                    <div className="w-32 h-32 rounded-full overflow-hidden bg-gray-100 border-4 border-white shadow-lg">
                      {imagePreview || values.profileImage ? (
                        <img
                          src={photoURL(imagePreview || values.profileImage)}
                          alt="Profile"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300">
                          <User className="h-12 w-12 text-gray-400" />
                        </div>
                      )}
                    </div>
                    {(imagePreview || values.profileImage) && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 shadow-lg transition-all transform hover:scale-110"
                        title="Remove photo"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex-1 space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Profile Photo</label>
                      <div className="flex flex-wrap gap-3">
                        <label className="flex items-center gap-2 px-4 py-3 bg-blue-50 text-blue-600 rounded-lg cursor-pointer">
                          <Camera className="h-5 w-5" />
                          {imagePreview ? "Change Photo" : "Choose Photo"}
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/gif"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">Supported formats: JPG, PNG, GIF (Max 5MB)</p>
                    </div>

                    <input type="hidden" name="profileImage" value={values.profileImage} />
                    <ErrorMessage name="profileImage" component="div" className="text-red-500 text-xs" />
                  </div>
                </div>

                {/* Name Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                    <Field
                      name="firstName"
                      type="text"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter first name"
                    />
                    <ErrorMessage name="firstName" component="div" className="text-red-500 text-xs mt-1" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                    <Field
                      name="lastName"
                      type="text"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter last name"
                    />
                    <ErrorMessage name="lastName" component="div" className="text-red-500 text-xs mt-1" />
                  </div>
                </div>

                {/* Contact Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Phone className="inline h-4 w-4 mr-1" />
                      Phone Number
                    </label>
                    <Field
                      name="phone"
                      type="tel"
                      maxLength="10"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="10-digit phone"
                    />
                    <ErrorMessage name="phone" component="div" className="text-red-500 text-xs mt-1" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Mail className="inline h-4 w-4 mr-1" />
                      Email
                    </label>
                    <Field
                      name="email"
                      readOnly
                      type="email"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Email address"
                    />
                    <ErrorMessage name="email" component="div" className="text-red-500 text-xs mt-1" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
                    <Field
                      name="dob"
                      type="date"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <ErrorMessage name="dob" component="div" className="text-red-500 text-xs mt-1" />
                  </div>
                </div>

                {/* Gender */}
                <div className="max-w-xs">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                  <Field
                    as="select"
                    name="gender"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </Field>
                  <ErrorMessage name="gender" component="div" className="text-red-500 text-xs mt-1" />
                </div>

                {/* Address */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-blue-600" />
                    Address Information
                  </h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                    <Field
                      name="address"
                      type="text"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter full address"
                    />
                    <ErrorMessage name="address" component="div" className="text-red-500 text-xs mt-1" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                      <Field
                        name="city"
                        type="text"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="City"
                      />
                      <ErrorMessage name="city" component="div" className="text-red-500 text-xs mt-1" />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                      <Field
                        name="state"
                        type="text"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="State"
                      />
                      <ErrorMessage name="state" component="div" className="text-red-500 text-xs mt-1" />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Pincode</label>
                      <Field
                        name="pincode"
                        type="text"
                        maxLength="6"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="6-digit pincode"
                      />
                      <ErrorMessage name="pincode" component="div" className="text-red-500 text-xs mt-1" />
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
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
                        Save Personal Info
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </Form>
        );
      }}
    </Formik>
  );
};
export default PersonalInfoSection;
