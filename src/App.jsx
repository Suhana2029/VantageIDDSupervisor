import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import SupervisorDashboard from "./pages/admin/supervisor/SupervisorDashboard";
import SupervisorLayout from "./pages/admin/supervisor/SupervisorLayout";
import Dashboard from "./pages/admin/supervisor/Dashboard";
import DSPRoster from "./pages/admin/supervisor/DSPRoster";
import DSPDetail from "./pages/admin/supervisor/DSPDetail";
import TrainingProgress from './pages/admin/supervisor/TrainingProgress'
import Assessments from './pages/admin/supervisor/Assessments'
import NeedsAttention from './pages/admin/supervisor/NeedsAttention'
import Analytics from './pages/admin/supervisor/Analytics'
import Reports from './pages/admin/supervisor/Reports'
import CoachActivity from './pages/admin/supervisor/CoachActivity'
import Notifications from './pages/admin/supervisor/Notifications'
import Settings from './pages/admin/supervisor/Settings'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/admin/supervisor" replace />} />
        <Route path="/admin/supervisor" element={<SupervisorLayout />}>
          <Route index element={<SupervisorDashboard />} />
          <Route path="dsp-roster" element={<DSPRoster />} />
          <Route path="training-progress" element={<TrainingProgress />} />
          <Route path="assessments" element={<Assessments />} />
          <Route path="at-risk" element={<NeedsAttention />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="reports" element={<Reports />} />
          <Route path="coach-activity" element={<CoachActivity />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
          <Route path="dsp/:id" element={<DSPDetail />} />
        </Route>
        {/* TEMPORARY: remove when login page is built */}
        <Route
          path="/test-supervisor"
          element={
            <ProtectedRoute requiredRole="supervisor">
              <SupervisorLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
