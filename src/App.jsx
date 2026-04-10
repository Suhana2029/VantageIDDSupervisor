import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import SupervisorLayout from "./pages/admin/supervisor/SupervisorLayout";
import SupervisorDashboard from "./pages/admin/supervisor/SupervisorDashboard";
import DSPRoster from "./pages/admin/supervisor/DSPRoster";
import DSPDetail from "./pages/admin/supervisor/DSPDetail";

function RoutedPage({ activeNav, children }) {
  const navigate = useNavigate();

  function handleNavChange(id) {
    if (id === "dsp-roster") {
      navigate("/dsp-roster");
      return;
    }
    if (id === "dashboard") {
      navigate("/");
      return;
    }
    console.log(id);
  }

  return (
    <SupervisorLayout
      pageTitle="Dashboard"
      userName="Suhana"
      activeNav={activeNav}
      onNavChange={handleNavChange}
      onLogout={() => console.log("logout")}
    >
      {children}
    </SupervisorLayout>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <RoutedPage activeNav="dashboard">
              <SupervisorDashboard />
            </RoutedPage>
          }
        />
        <Route
          path="/dsp-roster"
          element={
            <RoutedPage activeNav="dsp-roster">
              <DSPRoster />
            </RoutedPage>
          }
        />
        <Route
          path="/dsp/:id"
          element={
            <RoutedPage activeNav="dsp-roster">
              <DSPDetail />
            </RoutedPage>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;