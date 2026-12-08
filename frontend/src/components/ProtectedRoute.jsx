import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ roles }) {
  const { token, role } = useAuth();
  if (!token) return <Navigate to="/" replace />;
  if (roles && !roles.includes(role)) {
    const destination = role === 'doctor'
      ? '/doctor'
      : role === 'admin'
        ? '/admin'
        : '/my-appointments';
    return <Navigate to={destination} replace />;
  }
  return <Outlet />;
}
