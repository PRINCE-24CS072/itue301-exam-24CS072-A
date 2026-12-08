import { CalendarDays, LayoutDashboard, LogOut, Stethoscope } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const homePath = role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/book';

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="topbar">
      <Link to={homePath} className="brand">
        <span className="brand-icon"><span className="plus-mark">+</span></span>
        <span>Medi<span className="brand-light">Slot</span></span>
      </Link>
      <nav className="nav-links" aria-label="Main navigation">
        {role === 'doctor' ? (
          <NavLink to="/doctor" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Stethoscope size={17} /> Doctor panel
          </NavLink>
        ) : role === 'admin' ? (
          <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={17} /> Admin console
          </NavLink>
        ) : (
          <>
            <NavLink to="/book" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <CalendarDays size={17} /> Book a visit
            </NavLink>
            <NavLink to="/my-appointments" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              My appointments
            </NavLink>
          </>
        )}
      </nav>
      <div className="profile-menu">
        <div className="avatar">{user?.name?.slice(0, 1).toUpperCase() || 'M'}</div>
        <span className="profile-name">{user?.name || 'My account'}</span>
        <button className="icon-button" onClick={handleLogout} aria-label="Sign out" title="Sign out">
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
