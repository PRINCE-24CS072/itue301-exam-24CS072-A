import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, Clock3, HeartPulse, Video } from 'lucide-react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export default function BookAppointmentPage() {
  const { token, user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({ doctorId: '', date: '', timeSlot: '', visitType: 'in-person' });
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/doctors')
      .then(({ data }) => {
        if (active) {
          setDoctors(data);
          setForm((current) => ({ ...current, doctorId: current.doctorId || data.find((doctor) => doctor.isAvailable)?._id || '' }));
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoadingDoctors(false); });
    return () => { active = false; };
  }, []);

  const selectedDoctor = doctors.find((doctor) => doctor._id === form.doctorId);
  const payableFee = useMemo(() => {
    if (!selectedDoctor) return 0;
    return form.visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee;
  }, [selectedDoctor, form.visitType]);

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setError('');
    setSuccess('');
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const { data } = await apiRequest('/appointments', {
        method: 'POST',
        token,
        body: JSON.stringify(form),
      });
      setSuccess(`Your appointment ${data.appointmentNo} is confirmed.`);
      setForm((current) => ({ ...current, date: '', timeSlot: '' }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  const today = new Date();
  const todayString = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())).toISOString().slice(0, 10);

  return (
    <main className="app-shell page-wrap">
      <section className="welcome-row">
        <div>
          <span className="eyebrow ink-eyebrow"><HeartPulse size={15} /> YOUR NEXT STEP TO FEELING GOOD</span>
          <h1>Good to see you, {user?.name?.split(' ')[0] || 'there'}.</h1>
          <p>Let’s find a time that works for you.</p>
        </div>
        <div className="welcome-stats"><span className="stats-icon"><Clock3 size={20} /></span><span><strong>Care on your time</strong><small>Choose a slot that fits your day</small></span></div>
      </section>
      <div className="booking-layout">
        <section className="panel booking-panel">
          <div className="panel-heading">
            <div><span className="step-label">NEW APPOINTMENT</span><h2>Plan your visit</h2><p>Choose your specialist and preferred time.</p></div>
            <span className="panel-symbol"><HeartPulse size={21} /></span>
          </div>
          <form className="booking-form" onSubmit={submit}>
            <label>Choose a specialist
              <span className="select-wrap">
                <select name="doctorId" value={form.doctorId} onChange={update} required disabled={loadingDoctors}>
                  <option value="">{loadingDoctors ? 'Loading specialists…' : 'Select a doctor'}</option>
                  {doctors.map((doctor) => (
                    <option key={doctor._id} value={doctor._id} disabled={!doctor.isAvailable}>
                      {doctor.name} · {doctor.specialization}{doctor.isAvailable ? '' : ' · Unavailable'}
                    </option>
                  ))}
                </select>
                <ChevronDown size={17} />
              </span>
            </label>
            {selectedDoctor && (
              <div className="doctor-preview">
                <div className="doctor-avatar">{selectedDoctor.name.split(' ').slice(-1)[0].slice(0, 1)}</div>
                <div><strong>{selectedDoctor.name}</strong><span>{selectedDoctor.specialization}</span></div>
                <div className={`availability ${selectedDoctor.isAvailable ? '' : 'unavailable'}`}><i />{selectedDoctor.isAvailable ? 'Available' : 'Unavailable'}</div>
              </div>
            )}
            <div className="form-grid">
              <label>Appointment date<input name="date" type="date" min={todayString} value={form.date} onChange={update} required /></label>
              <label>Time slot
                <span className="select-wrap">
                  <select name="timeSlot" value={form.timeSlot} onChange={update} required>
                    <option value="">Select a time</option>
                    {timeSlots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                  </select>
                  <ChevronDown size={17} />
                </span>
              </label>
            </div>
            <fieldset className="visit-type-field">
              <legend>How would you like to meet?</legend>
              <div className="visit-type-options">
                <label className={`visit-option ${form.visitType === 'in-person' ? 'selected' : ''}`}>
                  <input type="radio" name="visitType" value="in-person" checked={form.visitType === 'in-person'} onChange={update} />
                  <span className="visit-option-icon"><HeartPulse size={18} /></span>
                  <span><strong>In person</strong><small>Visit the clinic</small></span>
                  <span className="radio-dot" />
                </label>
                <label className={`visit-option ${form.visitType === 'video' ? 'selected' : ''}`}>
                  <input type="radio" name="visitType" value="video" checked={form.visitType === 'video'} onChange={update} />
                  <span className="visit-option-icon"><Video size={18} /></span>
                  <span><strong>Video visit</strong><small>Meet from anywhere</small></span>
                  <span className="radio-dot" />
                </label>
              </div>
            </fieldset>
            <div className="booking-submit-row">
              <span className="payable-label">Payable fee <strong>₹{payableFee.toLocaleString('en-IN')}</strong>{form.visitType === 'video' && selectedDoctor && <small>20% video visit savings</small>}</span>
              <button className="primary-button" disabled={submitting || loadingDoctors || !selectedDoctor?.isAvailable}>
                {submitting ? 'Booking…' : 'Confirm booking'} <ArrowRight size={17} />
              </button>
            </div>
            {error && <div className="form-error" role="alert">{error}</div>}
            {success && <div className="form-success" role="status"><CheckCircle2 size={18} />{success}</div>}
          </form>
        </section>
        <aside className="booking-aside">
          <div className="aside-card aside-teal">
            <span className="aside-icon"><HeartPulse size={20} /></span>
            <span className="aside-eyebrow">A LITTLE PEACE OF MIND</span>
            <h3>Your health, at your pace.</h3>
            <p>Pick a specialist and a time that feels right. We’ll take care of the details.</p>
            <div className="aside-line" />
            <span className="aside-foot"><CheckCircle2 size={15} /> Easy to manage, anytime</span>
          </div>
          <div className="aside-note"><span className="note-icon"><Clock3 size={17} /></span><p><strong>On time, every time.</strong><br />Arrive 10 minutes before your in-person visit.</p></div>
        </aside>
      </div>
    </main>
  );
}
