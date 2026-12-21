import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import AuthGate from "./components/shared/AuthGate";
import CourseScope from "./components/student/CourseScope";
import PageLoader from "./components/shared/PageLoader";
import Toaster from "./components/shared/Toaster";

// Pages are loaded on demand: a visitor downloads only the code of the pages they open.
// The public landing page stays in the main bundle so the first screen appears immediately.
import WorkshopsAnnouncements from "./pages/public/WorkshopsAnnouncements";

// ========================================
// STUDENT PAGES
// ========================================

const Login = lazy(() => import("./pages/student/Login"));
const StudentRegister = lazy(() => import("./pages/student/Register"));
const ForgotPassword = lazy(() => import("./pages/student/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/student/ResetPassword"));

const Dashboard = lazy(() => import("./pages/student/Dashboard"));
const TrainingOpportunities = lazy(() => import("./pages/student/TrainingOpportunities"));
const TrainingDetails = lazy(() => import("./pages/student/TrainingDetails"));
const Applications = lazy(() => import("./pages/student/Applications"));
const TrainingProfile = lazy(() => import("./pages/student/TrainingProfile"));
const Certificate = lazy(() => import("./pages/student/Certificate"));
const SuggestedOrganizations = lazy(() => import("./pages/student/SuggestedOrganizations"));
const StudentProfile = lazy(() => import("./pages/student/Profile"));
const Notifications = lazy(() => import("./pages/student/Notifications"));
const Messages = lazy(() => import("./pages/student/Messages"));
// ========================================
// ADMIN PAGES
// ========================================

const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminNotifications = lazy(() => import("./pages/admin/AdminNotifications"));
const AdminMessages = lazy(() => import("./pages/admin/AdminMessages"));
const Students = lazy(() => import("./pages/admin/Students"));
const StudentDetails = lazy(() => import("./pages/admin/StudentDetails"));
const IncomingForms = lazy(() => import("./pages/admin/IncomingForms"));
const ExternalTrainingRequests = lazy(() => import("./pages/admin/ExternalTrainingRequests"));

const AdminSuggestedOrganizations = lazy(() => import("./pages/admin/SuggestedOrganizations"));
const TrainingOrganizations = lazy(() => import("./pages/admin/TrainingOrganizations"));
const TrainingOrganizationDetails = lazy(() => import("./pages/admin/TrainingOrganizationDetails"));

const AdminWorkshops = lazy(() => import("./pages/admin/AdminWorkshops"));

const AddTrainingOrganization = lazy(() => import("./pages/admin/AddTrainingOrganization"));
const EditTrainingOrganization = lazy(() => import("./pages/admin/EditTrainingOrganization"));
const AdminLogin = lazy(() => import("./pages/admin/auth/AdminLogin"));
const AdminForgotPassword = lazy(() => import("./pages/admin/auth/ForgotPassword"));
const AdminResetPassword = lazy(() => import("./pages/admin/auth/ResetPassword"));

// ========================================
// STUDENT PAGES
// ========================================

const TrainingProviderLogin = lazy(() => import("./pages/training-provider/Login"));
const TrainingProviderRegister = lazy(() => import("./pages/training-provider/Register"));
const TrainingProviderForgotPassword = lazy(() => import("./pages/training-provider/ForgotPassword"));
const TrainingProviderResetPassword = lazy(() => import("./pages/training-provider/ResetPassword"));
const TrainingProviderSettings = lazy(() => import("./pages/training-provider/Settings"));
const TrainingProviderMessages = lazy(() => import("./pages/training-provider/Messages"));
const TrainingProviderDashboard = lazy(() => import("./pages/training-provider/Dashboard"));
const TrainingProviderOpportunities = lazy(() => import("./pages/training-provider/Opportunities"));
const TrainingProviderRequests = lazy(() => import("./pages/training-provider/Requests"));
const TrainingProviderNotifications = lazy(() => import("./pages/training-provider/Notifications"));
const TrainingProviderProfile = lazy(() => import("./pages/training-provider/Profile"));
const TrainingProviderSupervisors = lazy(() => import("./pages/training-provider/Supervisors"));
// ========================================
// MAIN APP
// ========================================

function App() {
  return (
    <BrowserRouter>
      <AuthGate>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public landing page: workshops and announcements are visible without login. */}
            <Route path="/" element={<WorkshopsAnnouncements />} />
            <Route path="/workshops-announcements" element={<WorkshopsAnnouncements />} />
            <Route path="/login" element={<Navigate to="/student/login" replace />} />

            <Route path="/student/login" element={<Login />} />
            <Route path="/student/register" element={<StudentRegister />} />

            <Route path="/forgot-password" element={<ForgotPassword />} />

            <Route path="/reset-password" element={<ResetPassword />} />

            {/* =================================
            STUDENT ROUTES
        ================================= */}

            <Route
              path="/student/dashboard"
              element={
                <CourseScope>
                  <Dashboard />
                </CourseScope>
              }
            />

            <Route
              path="/student/opportunities"
              element={
                <CourseScope kind="training">
                  <TrainingOpportunities />
                </CourseScope>
              }
            />

            <Route
              path="/student/opportunities/details"
              element={
                <CourseScope kind="training">
                  <TrainingDetails />
                </CourseScope>
              }
            />

            {/* Workshops: the same pages, showing workshops, for students in a workshop course. */}
            <Route
              path="/student/workshops"
              element={
                <CourseScope kind="workshop">
                  <TrainingOpportunities />
                </CourseScope>
              }
            />

            <Route
              path="/student/workshops/details"
              element={
                <CourseScope kind="workshop">
                  <TrainingDetails />
                </CourseScope>
              }
            />

            <Route
              path="/student/applications"
              element={
                <CourseScope>
                  <Applications />
                </CourseScope>
              }
            />

            <Route
              path="/student/applications/:id/accepted"
              element={<Navigate to="/student/training-profile" replace />}
            />

            <Route
              path="/student/training-profile"
              element={
                <CourseScope>
                  <TrainingProfile />
                </CourseScope>
              }
            />

            <Route
              path="/student/certificate"
              element={
                <CourseScope>
                  <Certificate />
                </CourseScope>
              }
            />

            <Route
              path="/student/opportunities/suggested"
              element={
                <CourseScope kind="training">
                  <SuggestedOrganizations />
                </CourseScope>
              }
            />

            <Route
              path="/student/workshops/suggested"
              element={
                <CourseScope kind="workshop">
                  <SuggestedOrganizations />
                </CourseScope>
              }
            />

            <Route path="/student/profile" element={<StudentProfile />} />
            <Route path="/student/courses" element={<Navigate to="/student/profile?tab=courses" replace />} />

            <Route path="/student/notifications" element={<Notifications />} />

            <Route path="/student/messages" element={<Messages />} />

            {/* Redirect to Admin Dashboard */}

            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

            {/* Admin Dashboard */}

            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/forgot-password" element={<AdminForgotPassword />} />
            <Route path="/admin/reset-password" element={<AdminResetPassword />} />

            <Route path="/admin/dashboard" element={<AdminDashboard />} />

            <Route path="/admin/notifications" element={<AdminNotifications />} />
            <Route path="/admin/messages" element={<AdminMessages />} />

            {/* Students Management */}

            <Route path="/admin/students" element={<Students />} />

            <Route path="/admin/students/:id" element={<StudentDetails />} />

            <Route path="/admin/incoming-forms" element={<IncomingForms />} />
            <Route path="/admin/incoming-forms/:id" element={<IncomingForms />} />
            {/* Training Requests */}

            <Route path="/admin/external-training-requests" element={<ExternalTrainingRequests />} />
            <Route
              path="/admin/student-registrations"
              element={<Navigate to="/admin/students?status=requests" replace />}
            />

            {/* Training Organizations */}

            <Route path="/admin/training-organizations" element={<TrainingOrganizations />} />

            <Route path="/admin/training-organizations/:id" element={<TrainingOrganizationDetails />} />

            <Route path="/admin/suggested-organizations" element={<AdminSuggestedOrganizations />} />

            {/* Announcements */}

            <Route path="/admin/announcements" element={<AdminWorkshops />} />

            {/* Admin Profile */}

            <Route path="/admin/training-organizations/add" element={<AddTrainingOrganization />} />
            <Route path="/admin/training-organizations/:id/edit" element={<EditTrainingOrganization />} />

            {/* Training Provider Authentication */}

            <Route path="/training-provider/login" element={<TrainingProviderLogin />} />

            <Route path="/training-provider/register" element={<TrainingProviderRegister />} />

            <Route path="/training-provider/forgot-password" element={<TrainingProviderForgotPassword />} />

            <Route path="/training-provider/reset-password/:token" element={<TrainingProviderResetPassword />} />

            <Route path="/training-provider/dashboard" element={<TrainingProviderDashboard />} />

            <Route path="/training-provider/opportunities" element={<TrainingProviderOpportunities />} />

            <Route path="/training-provider/opportunities/add" element={<TrainingProviderOpportunities />} />

            <Route path="/training-provider/opportunities/:id/edit" element={<TrainingProviderOpportunities />} />

            <Route path="/training-provider/opportunities/:id" element={<TrainingProviderOpportunities />} />

            {["", "/add", "/:id/edit", "/:id"].map((suffix) => (
              <Route
                key={suffix}
                path={`/training-provider/workshops${suffix}`}
                element={<TrainingProviderOpportunities key="workshops" kind="workshop" />}
              />
            ))}

            <Route path="/training-provider/requests" element={<TrainingProviderRequests />} />

            <Route path="/training-provider/notifications" element={<TrainingProviderNotifications />} />

            <Route path="/training-provider/profile" element={<TrainingProviderProfile />} />

            <Route path="/training-provider/supervisors" element={<TrainingProviderSupervisors />} />

            <Route path="/training-provider/settings" element={<TrainingProviderSettings />} />
            <Route path="/training-provider/messages" element={<TrainingProviderMessages />} />

            {/* =================================
            FALLBACK ROUTES
        ================================= */}

            <Route path="/admin/*" element={<Navigate to="/admin/dashboard" replace />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthGate>
      <Toaster />
    </BrowserRouter>
  );
}

export default App;
