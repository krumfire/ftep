import { useState } from 'react';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { ROLES } from '../forms/definitions.js';

export default function Profile() {
  const { user, refresh } = useAuth();
  const [f, setF] = useState({ full_name: user.full_name, rank: user.rank || '', employee_id: user.employee_id || '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await backend.updateProfile(user.id, f);
      await refresh();
      setMsg('Saved');
    } catch (x) {
      setErr(x.message);
    }
  };

  return (
    <div className="page narrow">
      <h1>My profile</h1>
      <form className="card" onSubmit={save}>
        <p className="muted">{user.email} · {ROLES[user.role]}</p>
        <label className="field"><span>Full name</span><input value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} required /></label>
        <div className="grid2">
          <label className="field"><span>Rank / Title</span><input value={f.rank} onChange={(e) => setF({ ...f, rank: e.target.value })} /></label>
          <label className="field"><span>Employee ID #</span><input value={f.employee_id} onChange={(e) => setF({ ...f, employee_id: e.target.value })} /></label>
        </div>
        <p className="muted small">Your name, initials and ID # are stamped on the forms you initial and sign.</p>
        {err && <div className="alert error">{err}</div>}
        {msg && <div className="alert ok">{msg}</div>}
        <button className="btn primary">Save</button>
      </form>
    </div>
  );
}
