
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import AuthGate from "./components/shared/AuthGate";
import WorkshopsAnnouncements from "./pages/public/WorkshopsAnnouncements";

// ========================================
// STUDENT PAGES
// ========================================

import Login from "./pages/student/Login";
import ForgotPassword from "./pages/student/ForgotPassword";
import ResetPassword from "./pages/student/ResetPassword";

import Dashboard from "./pages/student/Dashboard";
import TrainingOpportunities from "./pages/student/TrainingOpportunities";
import TrainingDetails from "./pages/student/TrainingDetails";
import Applications from "./pages/student/Applications";
import TrainingProfile from "./pages/student/TrainingProfile";
import Certificate from "./pages/student/Certificate";
import Notifications from "./pages/student/Notifications";
import Messages from "./pages/student/Messages";
// ========================================
// ADMIN PAGES
// ========================================

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminMessages from "./pages/admin/AdminMessages";
import Students from "./pages/admin/Students";
import StudentDetails from "./pages/admin/StudentDetails";
import IncomingForms from "./pages/admin/IncomingForms";
import ExternalTrainingRequests from "./pages/admin/ExternalTrainingRequests";

import TrainingOrganizations from "./pages/admin/TrainingOrganizations";
import TrainingOrganizationDetails from "./pages/admin/TrainingOrganizationDetails";

import AdminWorkshops from "./pages/admin/AdminWorkshops";

import AddTrainingOrganization from "./pages/admin/AddTrainingOrganization";
import EditTrainingOrganization from "./pages/admin/EditTrainingOrganization";
import AdminLogin from "./pages/admin/auth/AdminLogin";
import AdminForgotPassword from "./pages/admin/auth/ForgotPassword";
import AdminResetPassword from "./pages/admin/auth/ResetPassword";

// ========================================
// STUDENT PAGES
// ========================================

import TrainingProviderLogin from "./pages/training-provider/Login";
import TrainingProviderRegister from "./pages/training-provider/Register";
import TrainingProviderForgotPassword from "./pages/training-provider/ForgotPassword";
import TrainingProviderResetPassword from "./pages/training-provider/ResetPassword";
import TrainingProviderSettings from "./pages/training-provider/Settings";
import TrainingProviderMessages from "./pages/training-provider/Messages";
import TrainingProviderDashboard from "./pages/training-provider/Dashboard";
import TrainingProviderOpportunities from "./pages/training-provider/Opportunities";
import TrainingProviderOpportunityDetails from "./pages/training-provider/OpportunityDetails";
import TrainingProviderOpportunityForm from "./pages/training-provider/OpportunityForm";
import TrainingProviderRequests from "./pages/training-provider/Requests";
import TrainingProviderNotifications from "./pages/training-provider/Notifications";
import TrainingProviderProfile from "./pages/training-provider/Profile";
import TrainingProviderSupervisors from "./pages/training-provider/Supervisors";
// ========================================
// MAIN APP
// ========================================

function App() {
  return (
    <BrowserRouter>
      <AuthGate>
      <Routes>

        {/* Public landing page: workshops and announcements are visible without login. */}
        <Route path="/" element={<WorkshopsAnnouncements />} />
        <Route path="/workshops-announcements" element={<WorkshopsAnnouncements />} />
        <Route path="/login" element={<Navigate to="/student/login" replace />} />

        <Route path="/student/login" element={<Login />} />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        {/* =================================
            STUDENT ROUTES
        ================================= */}

        <Route
          path="/student/dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/student/opportunities"
          element={<TrainingOpportunities />}
        />

        <Route
          path="/student/opportunities/details"
          element={<TrainingDetails />}
        />

        <Route
          path="/student/applications"
          element={<Applications />}
        />

        <Route
          path="/student/applications/:id/accepted"
          element={<Navigate to="/student/training-profile" replace />}
        />

        <Route
          path="/student/training-profile"
          element={<TrainingProfile />}
        />

        <Route
          path="/student/certificate"
          element={<Certificate />}
        />

        <Route
          path="/student/notifications"
          element={<Notifications />}
        />

        <Route
          path="/student/messages"
          element={<Messages />}
        />

        {/* Redirect to Admin Dashboard */}

        <Route
          path="/admin"
          element={
            <Navigate
              to="/admin/dashboard"
              replace
            />
          }
        />

        {/* Admin Dashboard */}

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/forgot-password" element={<AdminForgotPassword />} />
        <Route path="/admin/reset-password" element={<AdminResetPassword />} />

        <Route
          path="/admin/dashboard"
          element={<AdminDashboard />}
        />

        <Route path="/admin/notifications" element={<AdminNotifications />} />
        <Route path="/admin/messages" element={<AdminMessages />} />

        {/* Students Management */}

        <Route
          path="/admin/students"
          element={<Students />}
        />

        <Route
          path="/admin/students/:id"
          element={<StudentDetails />}
        />

        <Route path="/admin/incoming-forms" element={<IncomingForms />} />
        <Route path="/admin/incoming-forms/:id" element={<IncomingForms />} />
        {/* Training Requests */}

        <Route
          path="/admin/external-training-requests"
          element={<ExternalTrainingRequests />}
        />

        {/* Training Organizations */}

        <Route
          path="/admin/training-organizations"
          element={<TrainingOrganizations />}
        />

        <Route
          path="/admin/training-organizations/:id"
          element={<TrainingOrganizationDetails />}
        />

        {/* Announcements */}

        <Route
          path="/admin/announcements"
          element={<AdminWorkshops />}
        />

        {/* Admin Profile */}

<Route
          path="/admin/training-organizations/add"
          element={<AddTrainingOrganization />}
        />
        <Route
          path="/admin/training-organizations/:id/edit"
          element={<EditTrainingOrganization />}
        />

        {/* Training Provider Authentication */}

        <Route
          path="/training-provider/login"
          element={<TrainingProviderLogin />}
        />

        <Route
          path="/training-provider/register"
          element={<TrainingProviderRegister />}
        />

        <Route
          path="/training-provider/forgot-password"
          element={<TrainingProviderForgotPassword />}
        />

        <Route
          path="/training-provider/reset-password/:token"
          element={<TrainingProviderResetPassword />}
        />

        <Route
          path="/training-provider/dashboard"
          element={<TrainingProviderDashboard />}
        />

        <Route
          path="/training-provider/opportunities"
          element={<TrainingProviderOpportunities />}
        />

        <Route
          path="/training-provider/opportunities/add"
          element={<TrainingProviderOpportunityForm />}
        />

        <Route
          path="/training-provider/opportunities/:id/edit"
          element={<TrainingProviderOpportunityForm />}
        />

        <Route
          path="/training-provider/opportunities/:id"
          element={<TrainingProviderOpportunityDetails />}
        />

        <Route
          path="/training-provider/requests"
          element={<TrainingProviderRequests />}
        />

<Route
          path="/training-provider/notifications"
          element={<TrainingProviderNotifications />}
        />

        <Route
          path="/training-provider/profile"
          element={<TrainingProviderProfile />}
        />

        <Route
          path="/training-provider/supervisors"
          element={<TrainingProviderSupervisors />}
        />

        <Route path="/training-provider/settings" element={<TrainingProviderSettings />} />
        <Route path="/training-provider/messages" element={<TrainingProviderMessages />} />

        {/* =================================
            FALLBACK ROUTES
        ================================= */}

        <Route
          path="/admin/*"
          element={
            <Navigate
              to="/admin/dashboard"
              replace
            />
          }
        />

        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />

      </Routes>
      </AuthGate>
    </BrowserRouter>
  );
}

export default App;
