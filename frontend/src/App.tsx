import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './lib/auth';
import LoginPage from './pages/LoginPage';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import AppointmentsPage from './pages/AppointmentsPage';
import PatientsPage from './pages/PatientsPage';
import ConsultationPage from './pages/ConsultationPage';
import LabPage from './pages/LabPage';
import InventoryPage from './pages/InventoryPage';
import ModulesPage from './pages/ModulesPage';
import BookingFlowPage from './pages/BookingFlowPage';
import GuidePage, { PublicHelpPage } from './pages/GuidePage';
import SmartHubPage from './pages/SmartHubPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-clinic-600 border-t-transparent rounded-full" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/help" element={<PublicHelpPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="appointments" element={<AppointmentsPage />} />
        <Route path="patients" element={<PatientsPage />} />
        <Route path="consultation/:appointmentId" element={<ConsultationPage />} />
        <Route path="lab" element={<LabPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="modules" element={<ModulesPage />} />
        <Route path="book" element={<BookingFlowPage />} />
        <Route path="guide" element={<GuidePage />} />
        <Route path="smart" element={<SmartHubPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
