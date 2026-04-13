import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import SupervisorDashboard from "./pages/admin/supervisor/SupervisorDashboard";
import SupervisorLayout from "./pages/admin/supervisor/SupervisorLayout";
import Dashboard from "./pages/admin/supervisor/Dashboard";
import DSPRoster from "./pages/admin/supervisor/DSPRoster";
import DSPDetail from "./pages/admin/supervisor/DSPDetail";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SupervisorLayout />}>
          <Route index element={<SupervisorDashboard />} />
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
        <Route path="/dsp-roster" element={<DSPRoster />} />
        <Route path="/dsp/:id" element={<DSPDetail />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
