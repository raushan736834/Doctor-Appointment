import Chat from "./assistant/Chat";
import ReservedCheckout from "./assistant/ReservedCheckout";
import CredentialReviews from "./component/AdminComponent/CredentialReviews";
import BroadcastPanel from "./component/AdminComponent/BroadcastPanel";
import Specializations from "./component/AdminComponent/Specializations";
import "./script.css";
import { useEffect } from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { ChakraProvider } from "@chakra-ui/react";
import ErrorBoundary from "./component/Common/ErrorBoudary";

import AboutUs from "./component/UserComponent/AboutUs";
import ContactUs from "./component/UserComponent/ContactUS";
import DoctorDetails from "./component/UserComponent/DoctorDetails";
import Login from "./component/AuthComponent/Login";
import SignUp from "./component/AuthComponent/SignUp";
import ForgetPassword from "./component/AuthComponent/ForgetPassword";
import { AuthProvider } from "./component/GlobalComponent/AuthProvider";
import AppointmentDetails from "./component/UserComponent/AppointmentDetails";
import RequireAuth from "./component/GlobalComponent/RequireAuth";
import RequireOnline from "./component/GlobalComponent/RequireOnline";
import DoctorPersonalInfo from "./component/DoctorComponent/DoctorPersonalInfo";
import { DateTimeProvider } from "./component/GlobalComponent/DateTimeProvider";
import UserProfile from "./component/UserComponent/UserProfile";
import ThankYou from "./component/UserComponent/ThankYou";
import BookingDetails from "./component/UserComponent/BookingDetails";
import DoctorDashboard from "./component/DoctorComponent/DoctorDashboard";

import { ROLES } from "./constants/slots";
import Appointments from "./component/DoctorComponent/Appointments";
import DoctorLayout from "./component/DoctorComponent/DoctorLayout";
import DoctorSetting from "./component/DoctorComponent/DoctorSetting";
import { Navigate } from "react-router-dom";
import PageNotFound from "./component/Common/PageNotFound";
import { NotificationProvider } from "./component/NotificationComponent/NotificationContext";
import NotificationDashboard from "./component/NotificationComponent/NotificationDashboard";
import SecurityPassword from "./component/DoctorComponent/SecurityPassword";
import Index from "./component/UserComponent/Homepage/Index";
import ScrollToTop from "./component/Common/ScrollToTop";
import DoctorProfile from "./component/UserComponent/DoctorProfile";
import DoctorOnboarding from "./component/DoctorComponent/DoctorOnboarding";
import { useAuth } from "./component/GlobalComponent/AuthProvider";
import UserLayout from "./layouts/UserLayout";
import AfterReviewStep from "./component/DoctorComponent/AfterReviewStep";
import BulkPatientOnboarding from "./component/DoctorComponent/BulkPatientOnboarding";
import { useAuthWithAxios } from "./hooks/useAuthWithAxios";
import AdminLayout from "./component/AdminComponent/AdminLayout";
import AdminDashboard, { AdminReport, AdminSettings } from "./component/AdminComponent/AdminDashboard";
import DoctorVerification from "./component/AdminComponent/DoctorVerification";


const AppLayout = () => {
  const navigate = useNavigate();
  const { isAuthenticated,user } = useAuth();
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
      {user?.userStatus==="SUSPENDED"&&<aside role="status" className="bg-amber-50 p-4 text-center text-amber-950">
        Your account is suspended. Booking and rescheduling are unavailable. You can still <a className="underline" href="/booking-details">view payments and cancel eligible appointments</a> or <a className="underline" href="/contact">contact support</a>.
      </aside>}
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
      <NotificationProvider key={email || "guest"} userEmail={email}>
        <ScrollToTop />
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
                <Route
                  path="specialist/:specialist/:doctorId"
                  element={<DoctorProfile />}
                />
                <Route element={<RequireAuth />}>
                  <Route path="assistant/checkout/:id/:slotId" element={<ReservedCheckout />} />
                  <Route
                    path="/notifications"
                    element={<NotificationDashboard userEmail={email} />}
                  />
                  <Route path="thankyou" element={<ThankYou />} />
                  <Route path="/profile" element={<UserProfile />} />
                  <Route
                    path="/appointment-details/:id"
                    element={user?.userStatus==="SUSPENDED"?<Navigate to="/booking-details" replace/>:<AppointmentDetails />}
                  />
                  <Route path="booking-details" element={<BookingDetails />} />
                </Route>
              </Route>
              <Route element={<RequireAuth allowedRoles={[ROLES.doctor]} />}>
                <Route path="doctor" element={<DoctorLayout />}>
                  <Route
                    index
                    element={<Navigate to="dashboard" replace />}
                  />
                  <Route path="dashboard" element={<DoctorDashboard />} />
                  <Route
                    path="doctorOnboarding"
                    element={<DoctorOnboarding />}
                  />
                  <Route
                    path="afterReview"
                    element={<AfterReviewStep />}
                  />
                  <Route
                    path="personalInfo"
                    element={<DoctorPersonalInfo />}
                  />
                  <Route path="appointments" element={<Appointments />} />
                  <Route path="settings" element={<DoctorSetting />}>
                    <Route
                      index
                      element={<Navigate to="doctor-profile" replace />}
                    />
                    <Route
                      path="doctor-profile"
                      element={<DoctorPersonalInfo />}
                    />
                    <Route path="security" element={<SecurityPassword />} />
                  </Route>
                  <Route
                    path="notifications"
                    element={<NotificationDashboard userEmail={email} />}
                  />
                </Route>
              </Route>
            </Route>
          </Route>

          {/* Admin Routes */}
          <Route element={<RequireAuth allowedRoles={["ADMIN"]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="doctor-verification" element={<><CredentialReviews/><DoctorVerification /></>} />
            <Route path="doctors" element={<BulkPatientOnboarding />} />
            <Route path="directory" element={<AdminReport name="directory" />} />
            <Route path="patients" element={<AdminReport key="patients" name="patients" />} />
            <Route path="appointments" element={<AdminReport key="appointments" name="appointments" />} />
            <Route path="payments" element={<AdminReport key="payments" name="payments" />} />
            <Route path="specializations" element={<Specializations />} />
            <Route path="notifications" element={<><BroadcastPanel/><AdminReport key="notifications" name="notifications" /></>} />
            <Route path="support" element={<AdminReport key="support" name="support" />} />
            <Route path="audit-logs" element={<AdminReport key="audit-logs" name="audit-logs" />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          </Route>
          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </NotificationProvider>
    </Router>
  );
};

const App = () => {
  return (
    <>
      <ErrorBoundary>
        <ChakraProvider>
          <AuthProvider>
            <DateTimeProvider>
              <AppContent />
            </DateTimeProvider>
          </AuthProvider>
        </ChakraProvider>
      </ErrorBoundary>
    </>
  );
};

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
