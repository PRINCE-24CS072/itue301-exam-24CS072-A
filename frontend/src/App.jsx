import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import BookAppointmentPage from './pages/BookAppointmentPage';
import LoginPage from './pages/LoginPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));

function AppLayout({ children }) {
  return <><NavBar />{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route element={<ProtectedRoute roles={['patient']} />}>
        <Route path="/book" element={<AppLayout><BookAppointmentPage /></AppLayout>} />
        <Route path="/my-appointments" element={<AppLayout><MyAppointmentsPage /></AppLayout>} />
      </Route>
      <Route element={<ProtectedRoute roles={['doctor']} />}>
        <Route path="/doctor" element={<AppLayout><Suspense fallback={<main className="app-shell page-wrap loading-state"><span className="spinner" />Loading doctor tools…</main>}><DoctorPanel /></Suspense></AppLayout>} />
      </Route>
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="/admin" element={<AppLayout><Suspense fallback={<main className="app-shell page-wrap loading-state"><span className="spinner" />Loading admin tools…</main>}><AdminPanel /></Suspense></AppLayout>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
