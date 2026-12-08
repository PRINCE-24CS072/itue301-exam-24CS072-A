import { useState } from 'react';
import { ArrowRight, CalendarCheck2, Clock3, ShieldCheck, Sparkles } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

function getHomePath(role) {
  if (role === 'doctor') return '/doctor';
  if (role === 'admin') return '/admin';
  return '/book';
}

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (token) return <Navigate to={getHomePath(role)} replace />;

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const body = mode === 'login'
        ? { email: form.email, password: form.password }
        : form;
      const result = await apiRequest(path, { method: 'POST', body: JSON.stringify(body) });
      login(result.data);
      navigate(getHomePath(result.data.user.role), { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="visual-orb orb-one" />
        <div className="visual-orb orb-two" />
        <div className="visual-content">
          <div className="visual-brand"><span className="brand-icon"><span className="plus-mark">+</span></span>MediSlot</div>
          <div className="visual-copy">
            <span className="eyebrow"><Sparkles size={14} /> YOUR HEALTH, IN GOOD HANDS</span>
            <h1>Better care<br />starts <em>right here.</em></h1>
            <p>Book trusted specialists, manage visits, and feel good about taking care of you.</p>
          </div>
          <div className="visual-card">
            <div className="visual-card-icon"><CalendarCheck2 size={20} /></div>
            <div><strong>Care that fits your day</strong><span>Appointments, made simple.</span></div>
            <div className="mini-check">✓</div>
          </div>
          <div className="visual-footer"><ShieldCheck size={16} /> Your health information stays secure</div>
        </div>
      </section>
      <section className="auth-main">
        <div className="auth-form-wrap">
          <div className="mobile-brand"><span className="brand-icon"><span className="plus-mark">+</span></span>MediSlot</div>
          <div className="auth-heading">
            <span className="auth-kicker">WELCOME {mode === 'login' ? 'BACK' : 'TO MEDISLOT'}</span>
            <h2>{mode === 'login' ? 'Let’s get you feeling better.' : 'Create your account.'}</h2>
            <p>{mode === 'login' ? 'Sign in to pick up where you left off.' : 'A healthier routine is just a few details away.'}</p>
          </div>
          <form onSubmit={submit} className="auth-form">
            {mode === 'register' && (
              <>
                <label>Full name<input name="name" value={form.name} onChange={update} placeholder="e.g. Alex Morgan" autoComplete="name" required minLength="2" /></label>
                <label>Phone number<input name="phone" value={form.phone} onChange={update} placeholder="10-digit mobile number" autoComplete="tel" inputMode="numeric" pattern="[0-9]{10}" required /></label>
              </>
            )}
            <label>Email address<input name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com" autoComplete="email" required /></label>
            <label>Password<input name="password" type="password" value={form.password} onChange={update} placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="8" required /></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="primary-button auth-submit" disabled={loading}>
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>
          <div className="auth-switch">
            {mode === 'login' ? 'New to MediSlot?' : 'Already have an account?'}
            <button onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login'); }}>
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </div>
          <div className="auth-trust"><span><ShieldCheck size={15} /> Private &amp; secure</span><span><Clock3 size={15} /> Book in minutes</span></div>
        </div>
      </section>
    </main>
  );
}
