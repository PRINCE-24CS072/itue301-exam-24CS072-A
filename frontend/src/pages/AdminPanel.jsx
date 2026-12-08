import { useCallback, useEffect, useState } from 'react';
import { Activity, CalendarDays, CheckCircle2, Stethoscope, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

const EMPTY_DOCTOR_FORM = {
  name: '',
  specialization: '',
  consultationFee: '',
  isAvailable: 'true',
};

const EMPTY_USER_FORM = {
  name: '',
  email: '',
  phone: '',
  role: 'patient',
  password: '',
};

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const TABS = ['overview', 'users', 'doctors', 'appointments'];

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export default function AdminPanel() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);
  const [editingUserId, setEditingUserId] = useState('');
  const [doctorForm, setDoctorForm] = useState(EMPTY_DOCTOR_FORM);
  const [editingDoctorId, setEditingDoctorId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewResult, usersResult, doctorsResult, appointmentsResult] = await Promise.all([
        apiRequest('/admin/overview', { token }),
        apiRequest('/admin/users', { token }),
        apiRequest('/admin/doctors', { token }),
        apiRequest('/admin/appointments', { token }),
      ]);
      setOverview(overviewResult.data);
      setUsers(usersResult.data);
      setDoctors(doctorsResult.data);
      setAppointments(appointmentsResult.data);
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else {
        setError(requestError.message);
      }
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function performAction(action, successMessage) {
    setError('');
    setNotice('');
    try {
      const result = await action();
      setNotice(result?.message || successMessage);
      await loadData();
      return true;
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else {
        setError(requestError.message);
      }
      return false;
    }
  }

  async function updateUserRole(person, role) {
    if (role === person.role) return;
    await performAction(
      () => apiRequest(`/admin/users/${person._id}/role`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ role }),
      }),
      'User role updated.',
    );
  }

  function editUser(person) {
    setEditingUserId(person._id);
    setUserForm({
      name: person.name,
      email: person.email,
      phone: person.phone,
      role: person.role,
      password: '',
    });
    setError('');
    setNotice('');
  }

  function resetUserForm() {
    setEditingUserId('');
    setUserForm(EMPTY_USER_FORM);
  }

  async function saveUser(event) {
    event.preventDefault();
    const path = editingUserId ? `/admin/users/${editingUserId}` : '/admin/users';
    const method = editingUserId ? 'PATCH' : 'POST';
    const saved = await performAction(
      () => apiRequest(path, { method, token, body: JSON.stringify(userForm) }),
      editingUserId ? 'User account updated.' : 'User account created.',
    );
    if (saved) resetUserForm();
  }

  async function deleteUser(person) {
    if (!window.confirm(`Delete ${person.name}? Users with appointment history cannot be deleted.`)) return;
    await performAction(
      () => apiRequest(`/admin/users/${person._id}`, { method: 'DELETE', token }),
      'User deleted.',
    );
  }

  function editDoctor(doctor) {
    setEditingDoctorId(doctor._id);
    setDoctorForm({
      name: doctor.name,
      specialization: doctor.specialization,
      consultationFee: String(doctor.consultationFee),
      isAvailable: String(doctor.isAvailable),
    });
    setActiveTab('doctors');
    setError('');
    setNotice('');
  }

  function resetDoctorForm() {
    setEditingDoctorId('');
    setDoctorForm(EMPTY_DOCTOR_FORM);
  }

  async function saveDoctor(event) {
    event.preventDefault();
    const payload = {
      name: doctorForm.name.trim(),
      specialization: doctorForm.specialization.trim(),
      consultationFee: Number(doctorForm.consultationFee),
      isAvailable: doctorForm.isAvailable === 'true',
    };
    const path = editingDoctorId ? `/admin/doctors/${editingDoctorId}` : '/admin/doctors';
    const method = editingDoctorId ? 'PATCH' : 'POST';
    const saved = await performAction(
      () => apiRequest(path, { method, token, body: JSON.stringify(payload) }),
      editingDoctorId ? 'Doctor updated.' : 'Doctor added.',
    );
    if (saved) resetDoctorForm();
  }

  async function deleteDoctor(doctor) {
    if (!window.confirm(`Delete ${doctor.name}? Doctors with appointment history cannot be deleted.`)) return;
    await performAction(
      () => apiRequest(`/admin/doctors/${doctor._id}`, { method: 'DELETE', token }),
      'Doctor deleted.',
    );
  }

  async function updateAppointment(appointment, next) {
    const path = next === 'cancelled'
      ? `/admin/appointments/${appointment._id}/cancel`
      : `/admin/appointments/${appointment._id}/status`;
    await performAction(
      () => apiRequest(path, {
        method: 'PATCH',
        token,
        ...(next === 'cancelled' ? {} : { body: JSON.stringify({ status: next }) }),
      }),
      next === 'cancelled' ? 'Appointment cancelled.' : `Appointment moved to ${next}.`,
    );
  }

  return (
    <main className="app-shell page-wrap">
      <section className="welcome-row">
        <div>
          <span className="eyebrow ink-eyebrow"><Activity size={15} /> CLINIC OPERATIONS</span>
          <h1>Admin console</h1>
          <p>Manage users, doctors, and clinic appointments.</p>
        </div>
        <div className="welcome-stats">
          <span className="stats-icon"><CheckCircle2 size={20} /></span>
          <span><strong>Administrator access</strong><small>Signed in as {user?.name || 'admin'}</small></span>
        </div>
      </section>

      <nav className="admin-tabs" aria-label="Administration sections">
        {TABS.map((tab) => (
          <button
            key={tab}
            className={`admin-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>

      {error && <div className="form-error" role="alert">{error}</div>}
      {notice && <div className="form-success" role="status">{notice}</div>}

      {loading ? (
        <div className="loading-state"><span className="spinner" />Loading administration data…</div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <section className="admin-summary-grid" aria-label="Clinic summary">
              <article className="admin-summary-card"><Users size={20} /><span>Users</span><strong>{overview?.users ?? 0}</strong></article>
              <article className="admin-summary-card"><Stethoscope size={20} /><span>Doctors</span><strong>{overview?.doctors ?? 0}</strong></article>
              <article className="admin-summary-card"><CalendarDays size={20} /><span>Appointments</span><strong>{overview?.appointments ?? 0}</strong></article>
              <article className="admin-summary-card"><CheckCircle2 size={20} /><span>Completed</span><strong>{overview?.appointmentsByStatus?.completed ?? 0}</strong></article>
              <section className="panel admin-status-summary">
                <h2>Appointment statuses</h2>
                <div>
                  {['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map((status) => (
                    <span key={status}>{status}<strong>{overview?.appointmentsByStatus?.[status] ?? 0}</strong></span>
                  ))}
                </div>
              </section>
            </section>
          )}

          {activeTab === 'users' && (
            <section className="panel admin-section">
              <div className="admin-section-heading"><div><h2>User accounts</h2><p>Change roles or remove accounts without appointment history.</p></div></div>
              <form className="admin-user-form" onSubmit={saveUser}>
                <h3>{editingUserId ? 'Edit account' : 'Create account'}</h3>
                <div className="admin-user-form-grid">
                  <label>Name<input value={userForm.name} onChange={(event) => setUserForm({ ...userForm, name: event.target.value })} minLength="2" required /></label>
                  <label>Email<input type="email" value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} required /></label>
                  <label>10-digit phone<input value={userForm.phone} onChange={(event) => setUserForm({ ...userForm, phone: event.target.value })} pattern="[0-9]{10}" inputMode="numeric" required /></label>
                  <label>Role<select value={userForm.role} onChange={(event) => setUserForm({ ...userForm, role: event.target.value })}><option value="patient">Patient</option><option value="doctor">Doctor</option><option value="admin">Admin</option></select></label>
                  <label>{editingUserId ? 'New password (optional)' : 'Password'}
                    <input type="password" value={userForm.password} onChange={(event) => setUserForm({ ...userForm, password: event.target.value })} minLength="8" required={!editingUserId} autoComplete="new-password" placeholder={editingUserId ? 'Leave blank to keep current password' : 'At least 8 characters'} />
                  </label>
                </div>
                <div className="admin-form-actions">
                  <button className="primary-button" type="submit">{editingUserId ? 'Save account' : 'Create account'}</button>
                  {editingUserId && <button className="secondary-button" type="button" onClick={resetUserForm}>Cancel edit</button>}
                </div>
              </form>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Actions</th></tr></thead>
                  <tbody>
                    {users.map((person) => (
                      <tr key={person._id}>
                        <td>{person.name}</td>
                        <td>{person.email}</td>
                        <td>{person.phone}</td>
                        <td>
                          <select aria-label={`Role for ${person.name}`} value={person.role} onChange={(event) => updateUserRole(person, event.target.value)}>
                            <option value="patient">Patient</option>
                            <option value="doctor">Doctor</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td>
                          <div className="admin-form-actions">
                            <button className="secondary-button" onClick={() => editUser(person)}>Edit</button>
                            <button className="cancel-button" disabled={person._id === user?.id} onClick={() => deleteUser(person)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!users.length && <div className="empty-state"><h3>No user accounts found</h3></div>}
              </div>
            </section>
          )}

          {activeTab === 'doctors' && (
            <div className="admin-management-grid">
              <section className="panel admin-section">
                <div className="admin-section-heading"><div><h2>{editingDoctorId ? 'Edit doctor' : 'Add a doctor'}</h2><p>Doctor fees must be between ₹100 and ₹5,000.</p></div></div>
                <form className="admin-doctor-form" onSubmit={saveDoctor}>
                  <label>Name<input value={doctorForm.name} onChange={(event) => setDoctorForm({ ...doctorForm, name: event.target.value })} minLength="2" required /></label>
                  <label>Specialization<input value={doctorForm.specialization} onChange={(event) => setDoctorForm({ ...doctorForm, specialization: event.target.value })} required /></label>
                  <label>Consultation fee<input type="number" min="100" max="5000" value={doctorForm.consultationFee} onChange={(event) => setDoctorForm({ ...doctorForm, consultationFee: event.target.value })} required /></label>
                  <label>Availability<select value={doctorForm.isAvailable} onChange={(event) => setDoctorForm({ ...doctorForm, isAvailable: event.target.value })}><option value="true">Available</option><option value="false">Unavailable</option></select></label>
                  <div className="admin-form-actions">
                    <button className="primary-button" type="submit">{editingDoctorId ? 'Save changes' : 'Add doctor'}</button>
                    {editingDoctorId && <button className="secondary-button" type="button" onClick={resetDoctorForm}>Cancel edit</button>}
                  </div>
                </form>
              </section>
              <section className="panel admin-section">
                <div className="admin-section-heading"><div><h2>Doctor directory</h2><p>{doctors.length} doctors</p></div></div>
                <div className="admin-doctor-list">
                  {doctors.map((doctor) => (
                    <article className="admin-doctor-row" key={doctor._id}>
                      <div><strong>{doctor.name}</strong><span>{doctor.specialization} · ₹{doctor.consultationFee}</span></div>
                      <span className={`availability ${doctor.isAvailable ? '' : 'unavailable'}`}><i />{doctor.isAvailable ? 'Available' : 'Unavailable'}</span>
                      <div className="admin-form-actions">
                        <button className="secondary-button" onClick={() => editDoctor(doctor)}>Edit</button>
                        <button className="cancel-button" onClick={() => deleteDoctor(doctor)}>Delete</button>
                      </div>
                    </article>
                  ))}
                  {!doctors.length && <div className="empty-state"><h3>No doctors found</h3></div>}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'appointments' && (
            <section className="panel admin-section">
              <div className="admin-section-heading"><div><h2>All appointments</h2><p>Advance visits one stage at a time or cancel booked visits.</p></div></div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Appointment</th><th>Patient</th><th>Doctor</th><th>Schedule</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {appointments.map((appointment) => {
                      const next = NEXT_STATUS[appointment.status];
                      return (
                        <tr key={appointment._id}>
                          <td>{appointment.appointmentNo}</td>
                          <td>{appointment.patientId?.name || 'Unknown patient'}<small>{appointment.patientId?.email}</small></td>
                          <td>{appointment.doctorId?.name || 'Unknown doctor'}</td>
                          <td>{formatDate(appointment.date)} · {appointment.timeSlot}</td>
                          <td><span className="admin-status-pill">{appointment.status}</span></td>
                          <td>
                            <div className="admin-form-actions">
                              {next && <button className="secondary-button" onClick={() => updateAppointment(appointment, next)}>Move to {next}</button>}
                              {appointment.status === 'booked' && <button className="cancel-button" onClick={() => updateAppointment(appointment, 'cancelled')}>Cancel</button>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!appointments.length && <div className="empty-state"><h3>No appointments found</h3></div>}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
