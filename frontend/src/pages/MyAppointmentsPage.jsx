import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ClipboardList } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');

  useEffect(() => {
    let active = true;
    async function loadAppointments() {
      setLoading(true);
      setError('');
      try {
        const { data } = await apiRequest('/appointments/my', { token });
        if (active) setAppointments(data);
      } catch (requestError) {
        if (!active) return;
        if (requestError.status === 401) {
          logout();
          navigate('/', { replace: true });
        } else {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAppointments();
    return () => { active = false; };
  }, [token, logout, navigate]);

  const filteredAppointments = useMemo(
    () => appointments.filter((appointment) =>
      (status === 'All' || appointment.status === status)
      && (type === 'All' || appointment.visitType === type)),
    [appointments, status, type],
  );

  async function cancelAppointment(appointmentNo) {
    const appointment = appointments.find((item) => item.appointmentNo === appointmentNo);
    if (!appointment) return;
    try {
      const { data } = await apiRequest(`/appointments/${appointment._id}/cancel`, {
        method: 'PATCH',
        token,
      });
      setAppointments((current) => current.map((item) => item._id === data._id ? data : item));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="app-shell page-wrap">
      <section className="welcome-row appointments-welcome">
        <div>
          <span className="eyebrow ink-eyebrow"><CalendarDays size={15} /> YOUR CARE, ALL IN ONE PLACE</span>
          <h1>My appointments</h1>
          <p>Keep track of your visits and what’s coming up.</p>
        </div>
        <div className="appointment-count"><span>{appointments.length.toString().padStart(2, '0')}</span><small>Total visits</small></div>
      </section>
      <section className="appointments-section">
        <div className="list-heading">
          <div><h2>Your visits</h2><p>Appointments made just for you.</p></div>
          <div className="filters">
            <label className="filter-select"><span className="sr-only">Filter by status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option>All</option><option>booked</option><option>checked-in</option><option>in-consultation</option><option>completed</option><option>cancelled</option></select><ChevronDown size={15} /></label>
            <label className="filter-select"><span className="sr-only">Filter by visit type</span><select value={type} onChange={(event) => setType(event.target.value)}><option>All</option><option>in-person</option><option>video</option></select><ChevronDown size={15} /></label>
          </div>
        </div>
        {loading ? (
          <div className="loading-state"><span className="spinner" />Loading your appointments…</div>
        ) : error ? (
          <div className="empty-state"><div className="empty-icon"><ClipboardList size={23} /></div><h3>We couldn’t load your visits</h3><p>{error}</p></div>
        ) : filteredAppointments.length ? (
          <div className="appointment-grid">
            {filteredAppointments.map((appointment) => (
              <AppointmentCard
                key={appointment._id}
                appointmentNo={appointment.appointmentNo}
                doctorName={appointment.doctorId?.name}
                date={appointment.date}
                timeSlot={appointment.timeSlot}
                visitType={appointment.visitType}
                status={appointment.status}
                fee={appointment.fee}
                onCancel={cancelAppointment}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon"><ClipboardList size={23} /></div>
            <h3>{appointments.length ? 'No visits match those filters' : 'Your next visit starts here'}</h3>
            <p>{appointments.length ? 'Try another status or visit type.' : 'Once you book an appointment, it will show up here.'}</p>
          </div>
        )}
      </section>
    </main>
  );
}
