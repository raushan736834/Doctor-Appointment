import { AccountQueries } from "./query/client";
import { AssistantSession } from "./assistant/AssistantSession";

import "./script.css";
import { useEffect, lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter as Router, Routes, Route, Outlet, useNavigate, useLocation } from "react-router-dom";
import { lazyWithToasts } from "./lazyWithToasts";
import ErrorBoundary from "./component/Common/ErrorBoudary";

import { AuthProvider } from "./component/GlobalComponent/AuthProvider";

import RequireAuth from "./component/GlobalComponent/RequireAuth";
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

const Chat = lazy(() => import("./assistant/Chat"));
const ReservedCheckout = lazy(() => import("./assistant/ReservedCheckout"));
const CredentialReviews = lazy(() => import("./component/AdminComponent/CredentialReviews"));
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
const AdminReport = lazy(() => import("./component/AdminComponent/AdminReport"));
const AdminSettings = lazy(() => import("./component/AdminComponent/AdminSettings"));
const DoctorVerification = lazy(() => import("./component/AdminComponent/DoctorVerification"));

const AppLayout = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { pathname, state } = useLocation();

  useEffect(() => {
    // Fix: Add leading slashes to pathname comparisons
    const authRoutes = ["/auth/login", "/auth/signup", "/forget"];
    const isAuthRoute = authRoutes.includes(pathname);

    // Only redirect if user is authenticated AND currently on an auth route
    if (isAuthenticated && isAuthRoute) {
      navigate(state?.from?.pathname || "/", { replace: true });
    }
  }, [pathname, isAuthenticated, navigate, state]); // Add navigate to dependencies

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
              <p role="status" className="p-8 text-center">
                Loading page…
              </p>
            }
          >
            <Routes>
              <Route path="/" element={<AppLayout />}>
                <Route element={<RequireOnline />}>
                  <Route element={<UserLayout />}>
                    <Route index element={<Index />} />
                    <Route path="assistant" element={<Chat />} />
                    <Route path="about" element={<AboutUs />} />
                    <Route path="contact" element={<ContactUs />} />
                    <Route path="specialist/:id" element={<DoctorDetails />} />
                    <Route path="auth/login" element={<Login />} />
                    <Route path="forget" element={<ForgetPassword />} />
                    <Route path="/search/doctor" element={<DoctorDetails />} />
                    <Route path="auth/signup" element={<SignUp />} />
                    <Route path="specialist/:specialist/:doctorId" element={<DoctorProfile />} />
                    <Route element={<RequireAuth />}>
                      <Route path="assistant/checkout/:id/:slotId" element={<ReservedCheckout />} />
                      <Route path="/notifications" element={<NotificationDashboard userEmail={email} />} />
                      <Route path="thankyou" element={<ThankYou />} />
                      <Route path="/profile" element={<UserProfile />} />
                      <Route path="/appointment-details/:id" element={<ReservedCheckout manual />} />
                      <Route path="booking-details" element={<BookingDetails />} />
                    </Route>
                  </Route>
                  <Route element={<RequireAuth allowedRoles={[ROLES.doctor]} />}>
                    <Route path="doctor" element={<DoctorLayout />}>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<DoctorDashboard />} />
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
                  <Route
                    path="doctor-verification"
                    element={
                      <>
                        <CredentialReviews />
                        <DoctorVerification />
                      </>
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
