import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Stethoscope } from 'lucide-react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function DoctorPanel() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState('');

  useEffect(() => {
    apiRequest('/doctors')
      .then(({ data }) => setDoctors(data))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  async function toggleAvailability(doctor) {
    setError('');
    setUpdating(doctor._id);
    try {
      const { data } = await apiRequest(`/doctors/${doctor._id}`, { method: 'PATCH', token });
      setDoctors((current) => current.map((item) => item._id === data._id ? data : item));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdating('');
    }
  }

  return (
    <main className="app-shell page-wrap">
      <section className="welcome-row">
        <div><span className="eyebrow ink-eyebrow"><Stethoscope size={15} /> CLINIC WORKSPACE</span><h1>Doctor panel</h1><p>Manage your availability and keep the day moving.</p></div>
        <div className="welcome-stats"><span className="stats-icon"><Activity size={20} /></span><span><strong>Care in motion</strong><small>Your clinic tools, at a glance</small></span></div>
      </section>
      <section className="panel doctor-panel-content">
        <div className="panel-heading"><div><span className="step-label">PRACTICE SETTINGS</span><h2>Availability</h2><p>Update whether patients can book with you.</p></div><span className="panel-symbol"><Stethoscope size={21} /></span></div>
        {error && <div className="form-error" role="alert">{error}</div>}
        {loading ? <div className="loading-state"><span className="spinner" />Loading doctor tools…</div> : (
          <div className="doctor-list">
            {doctors.map((doctor) => (
              <div className="doctor-row" key={doctor._id}>
                <div className="doctor-avatar">{doctor.name.split(' ').slice(-1)[0].slice(0, 1)}</div>
                <div className="doctor-row-info"><strong>{doctor.name}</strong><span>{doctor.specialization} · ₹{doctor.consultationFee}</span></div>
                <span className={`availability ${doctor.isAvailable ? '' : 'unavailable'}`}><i />{doctor.isAvailable ? 'Available' : 'Unavailable'}</span>
                <button className="secondary-button" disabled={updating === doctor._id} onClick={() => toggleAvailability(doctor)}>
                  {updating === doctor._id ? 'Updating…' : doctor.isAvailable ? 'Mark unavailable' : 'Mark available'}
                </button>
              </div>
            ))}
            {!doctors.length && <div className="empty-state"><CheckCircle2 size={24} /><h3>No doctor records found</h3><p>Ask an administrator to add the doctor record for this account.</p></div>}
          </div>
        )}
      </section>
    </main>
  );
}
