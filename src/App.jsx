import LayoutShimmer from "./component/Shimmer/LayoutShimmer";
import { AccountQueries } from "./query/client";
import { AssistantSession } from "./assistant/AssistantSession";

import "./script.css";
import { loginDestination } from "./component/GlobalComponent/loginDestination";
import { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter as Router, Routes, Route, Outlet, useLocation } from "react-router-dom";
import { lazyWithToasts } from "./lazyWithToasts";
import ErrorBoundary from "./component/Common/ErrorBoudary";

import { AuthProvider } from "./component/GlobalComponent/AuthProvider";

import RequireAuth, { PatientArea } from "./component/GlobalComponent/RequireAuth";
import RequireOnline from "./component/GlobalComponent/RequireOnline";

import { DateTimeProvider } from "./component/GlobalComponent/DateTimeProvider";

import { ROLES } from "./constants/slots";

import { Navigate } from "react-router-dom";

import { NotificationProvider } from "./component/NotificationComponent/NotificationContext";

import Index from "./component/UserComponent/Homepage/Index";
import ScrollToTop from "./component/Common/ScrollToTop";

import { useAuth } from "./component/GlobalComponent/AuthProvider";
import UserLayout from "./layouts/UserLayout";

import { useAuthWithAxios } from "./hooks/useAuthWithAxios";

const VerifyPrescription = lazy(() => import("./component/UserComponent/VerifyPrescription"));
const Attendance = lazy(() => import("./component/DoctorComponent/Attendance"));
const FrontDesk = lazy(() => import("./component/DoctorComponent/FrontDesk"));
const ReviewDashboard = lazy(() => import("./component/DoctorComponent/ReviewDashboard"));
const ReviewReports = lazy(() => import("./component/AdminComponent/ReviewReports"));
const EarningsPage = lazy(() => import("./component/DoctorComponent/Earnings"));
const Consultation = lazy(() => import("./component/DoctorComponent/Consultation"));
const MyPatients = lazy(() => import("./component/DoctorComponent/MyPatients"));
const DoctorCalendar = lazy(() => import("./component/DoctorComponent/DoctorCalendar"));
const Chat = lazy(() => import("./assistant/Chat"));
const ReservedCheckout = lazy(() => import("./assistant/ReservedCheckout"));
const VerificationDesk = lazy(() => import("./component/AdminComponent/VerificationDesk"));
const BroadcastPanel = lazy(() => import("./component/AdminComponent/BroadcastPanel"));
const Specializations = lazy(() => import("./component/AdminComponent/Specializations"));
const AboutUs = lazy(() => import("./component/UserComponent/AboutUs"));
const ContactUs = lazy(() => import("./component/UserComponent/ContactUS"));
const DoctorDetails = lazy(() => import("./component/UserComponent/DoctorDetails"));
const Login = lazyWithToasts(() => import("./component/AuthComponent/Login"));
const SignUp = lazyWithToasts(() => import("./component/AuthComponent/SignUp"));
const ForgetPassword = lazy(() => import("./component/AuthComponent/ForgetPassword"));
const DoctorPersonalInfo = lazy(() => import("./component/DoctorComponent/DoctorPersonalInfo"));
const UserProfile = lazyWithToasts(() => import("./component/UserComponent/UserProfile"));
const ThankYou = lazy(() => import("./component/UserComponent/ThankYou"));
const BookingDetails = lazyWithToasts(() => import("./component/UserComponent/BookingDetails"));
const DoctorAssistant = lazy(() => import("./component/DoctorComponent/DoctorAssistant"));
const DoctorDashboard = lazy(() => import("./component/DoctorComponent/DoctorDashboard"));
const Appointments = lazyWithToasts(() => import("./component/DoctorComponent/Appointments"));
const DoctorLayout = lazy(() => import("./component/DoctorComponent/DoctorLayout"));
const DoctorSetting = lazy(() => import("./component/DoctorComponent/DoctorSetting"));
const PageNotFound = lazy(() => import("./component/Common/PageNotFound"));
const NotificationDashboard = lazy(() => import("./component/NotificationComponent/NotificationDashboard"));
const SecurityPassword = lazyWithToasts(() => import("./component/DoctorComponent/SecurityPassword"));
const DoctorProfile = lazy(() => import("./component/UserComponent/DoctorProfile"));
const DoctorOnboarding = lazy(() => import("./component/DoctorComponent/DoctorOnboarding"));
const AfterReviewStep = lazy(() => import("./component/DoctorComponent/AfterReviewStep"));
const BulkPatientOnboarding = lazyWithToasts(
  () => import("./component/DoctorComponent/BulkPatientOnboarding"),
);
const AdminLayout = lazy(() => import("./component/AdminComponent/AdminLayout"));
const AdminDashboard = lazy(() => import("./component/AdminComponent/AdminDashboard"));
const AdminSlots = lazy(() => import("./component/AdminComponent/AdminSlots"));
const AdminBooking = lazy(() => import("./component/AdminComponent/AdminBooking"));
const AdminReport = lazy(() => import("./component/AdminComponent/AdminReport"));
const AdminSettings = lazy(() => import("./component/AdminComponent/AdminSettings"));

const AppLayout = () => {

  const { isAuthenticated, user } = useAuth();
  const { pathname, state } = useLocation();

  // Login and restored sessions use the same redirect after auth state commits.
  if (isAuthenticated && /^\/(auth\/(login|signup)|forget)\/?$/i.test(pathname)) {
    return <Navigate replace to={loginDestination(user, state?.from?.pathname)} />;
  }

  return (
    <div
      style={{
        minHeight: "calc(100vh - 196px)",
      }}
    >
      {user?.userStatus === "SUSPENDED" && (
        <aside role="status" className="bg-amber-50 p-4 text-center text-amber-950">
          Your account is suspended. Booking and rescheduling are unavailable. You can still{" "}
          <a className="underline" href="/booking-details">
            view payments and cancel eligible appointments
          </a>{" "}
          or{" "}
          <a className="underline" href="/contact">
            contact support
          </a>
          .
        </aside>
      )}
      <Outlet />
    </div>
  );
};

const AppContent = () => {
  const { user } = useAuth();
  const email = user?.email;
  // Initialize axios interceptors with auth functions
  useAuthWithAxios();
  return (
    <Router future={{ v7_relativeSplatPath: true }}>
      <AccountQueries user={user}><NotificationProvider userEmail={email}>
        <AssistantSession>
          <ScrollToTop />
          <Suspense
            fallback={
              <LayoutShimmer label="Loading page…"/>
            }
          >
            <Routes>
              <Route path="/" element={<AppLayout />}>
                <Route element={<RequireOnline />}>
                  <Route element={<PatientArea />}>
                  <Route element={<UserLayout />}>
                    <Route index element={<Index />} />
                    <Route path="assistant" element={<Chat />} />
                    <Route path="verify-prescription" element={<VerifyPrescription />} />
                    <Route path="about" element={<AboutUs />} />
                    <Route path="contact" element={<ContactUs />} />
                    <Route path="specialist/:id" element={<DoctorDetails />} />
                    <Route path="auth/login" element={<Login />} />
                    <Route path="forget" element={<ForgetPassword />} />
                    <Route path="/search/doctor" element={<DoctorDetails />} />
                    <Route path="auth/signup" element={<SignUp />} />
                    <Route path="specialist/:specialist/:doctorId" element={<DoctorProfile />} />
                    <Route element={<RequireAuth allowedRoles={["USER"]} />}>
                      <Route path="assistant/checkout/:id/:slotId" element={<ReservedCheckout />} />
                      <Route path="/notifications" element={<NotificationDashboard userEmail={email} />} />
                      <Route path="thankyou" element={<ThankYou />} />
                      <Route path="/profile" element={<UserProfile />} />
                      <Route path="/appointment-details/:id" element={<ReservedCheckout manual />} />
                      <Route path="booking-details" element={<BookingDetails />} />
                    </Route>
                  </Route>
                  </Route>
                  <Route element={<RequireAuth allowedRoles={["RECEPTIONIST"]} />}><Route path="reception" element={<FrontDesk />} /></Route>
                  <Route element={<RequireAuth allowedRoles={[ROLES.doctor]} />}>
                    <Route path="doctor" element={<DoctorLayout />}>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="attendance" element={<Attendance />} />
                      <Route path="desk" element={<FrontDesk owner />} />
                      <Route path="assistant" element={<DoctorAssistant />} />
                      <Route path="dashboard" element={<DoctorDashboard />} />
                      <Route path="calendar" element={<DoctorCalendar />} />
                      <Route path="patients" element={<MyPatients />} />
                      <Route path="consultations/:id" element={<Consultation />} />
                      <Route path="earnings" element={<EarningsPage />} />
                      <Route path="reviews" element={<ReviewDashboard />} />
                      {["queue","prescriptions","availability"].map(page => <Route key={page} path={page} element={<DoctorDashboard key={page} mode={page}/>} />)}
                      <Route path="doctorOnboarding" element={<DoctorOnboarding />} />
                      <Route path="afterReview" element={<AfterReviewStep />} />
                      <Route path="personalInfo" element={<DoctorPersonalInfo />} />
                      <Route path="appointments" element={<Appointments />} />
                      <Route path="settings" element={<DoctorSetting />}>
                        <Route index element={<Navigate to="doctor-profile" replace />} />
                        <Route path="doctor-profile" element={<DoctorPersonalInfo />} />
                        <Route path="security" element={<SecurityPassword />} />
                      </Route>
                      <Route path="notifications" element={<NotificationDashboard userEmail={email} />} />
                    </Route>
                  </Route>
                </Route>
              </Route>

              {/* Admin Routes */}
              <Route element={<RequireAuth allowedRoles={["ADMIN"]} />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="book-appointment" element={<AdminBooking />} />
                  <Route path="slots" element={<AdminSlots />} />
                  <Route path="review-reports" element={<ReviewReports />} />
                  <Route
                    path="doctor-verification"
                    element={
                      <VerificationDesk/>
                    }
                  />
                  <Route path="doctors" element={<BulkPatientOnboarding />} />
                  <Route path="directory" element={<AdminReport name="directory" />} />
                  <Route path="patients" element={<AdminReport key="patients" name="patients" />} />
                  <Route
                    path="appointments"
                    element={<AdminReport key="appointments" name="appointments" />}
                  />
                  <Route path="payments" element={<AdminReport key="payments" name="payments" />} />
                  <Route path="specializations" element={<Specializations />} />
                  <Route
                    path="notifications"
                    element={
                      <>
                        <BroadcastPanel />
                        <AdminReport key="notifications" name="notifications" />
                      </>
                    }
                  />
                  <Route path="support" element={<AdminReport key="support" name="support" />} />
                  <Route path="financial-audit" element={<AdminReport key="financial-audit" name="financial-audit" />} />
                  <Route path="audit-logs" element={<AdminReport key="audit-logs" name="audit-logs" />} />
                  <Route path="settings" element={<AdminSettings />} />
                </Route>
              </Route>
              <Route path="*" element={<PageNotFound />} />
            </Routes>
          </Suspense>
        </AssistantSession>
      </NotificationProvider></AccountQueries>
    </Router>
  );
};

const App = () => {
  return (
    <>
      <ErrorBoundary>
        <AuthProvider>
          <DateTimeProvider>
            <AppContent />
          </DateTimeProvider>
        </AuthProvider>
      </ErrorBoundary>
    </>
  );
};

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
