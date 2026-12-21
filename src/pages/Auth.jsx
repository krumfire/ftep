import { useState } from 'react';
import { Link } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';

function AuthShell({ title, children }) {
  return (
    <div className="auth">
      <img src={`${import.meta.env.BASE_URL}kfd-patch.png`} alt="Krum Fire Department patch" className="auth-logo" />
      <h1>Krum Fire Department</h1>
      <p className="muted">Paramedic Field Training & Evaluation Program</p>
      <div className="card">
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Login() {
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await backend.signIn({ email, password });
      await refresh();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  const reset = async () => {
    setErr('');
    setMsg('');
    if (!email) return setErr('Enter your email above first.');
    try {
      await backend.resetPassword(email);
      setMsg('Password reset email sent.');
    } catch (x) {
      setErr(x.message);
    }
  };

  return (
    <AuthShell title="Sign in">
      <form onSubmit={submit}>
        <label className="field"><span>Email</span><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {err && <div className="alert error">{err}</div>}
        {msg && <div className="alert ok">{msg}</div>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <div className="row between small mt">
        <button className="btn link" onClick={reset}>Forgot password?</button>
        <Link to="/register">Create an account</Link>
      </div>
    </AuthShell>
  );
}

export function Register() {
  const { refresh } = useAuth();
  const [f, setF] = useState({ full_name: '', rank: '', employee_id: '', email: '', password: '', confirm: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (f.password.length < 8) return setErr('Password must be at least 8 characters.');
    if (f.password !== f.confirm) return setErr('Passwords do not match.');
    setBusy(true);
    try {
      await backend.signUp(f);
      await refresh();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create an account">
      <form onSubmit={submit}>
        <label className="field"><span>Full name</span><input value={f.full_name} onChange={set('full_name')} required autoComplete="name" /></label>
        <div className="grid2">
          <label className="field"><span>Rank / Title</span><input value={f.rank} onChange={set('rank')} placeholder="e.g. FF/Paramedic" /></label>
          <label className="field"><span>Employee ID #</span><input value={f.employee_id} onChange={set('employee_id')} /></label>
        </div>
        <label className="field"><span>Email</span><input type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></label>
        <label className="field"><span>Password</span><input type="password" value={f.password} onChange={set('password')} required autoComplete="new-password" /></label>
        <label className="field"><span>Confirm password</span><input type="password" value={f.confirm} onChange={set('confirm')} required autoComplete="new-password" /></label>
        <p className="muted small">New accounts start as trainees. An administrator assigns FTO and admin access.</p>
        {err && <div className="alert error">{err}</div>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <div className="small mt">Already registered? <Link to="/login">Sign in</Link></div>
    </AuthShell>
  );
}
