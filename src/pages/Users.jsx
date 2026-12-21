import { useEffect, useState } from 'react';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { ROLES } from '../forms/definitions.js';

export default function Users() {
  const { user, refresh } = useAuth();
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');

  const load = () => backend.listProfiles().then(setList).catch((e) => setErr(e.message));
  useEffect(() => {
    load();
  }, []);

  const setRole = async (p, role) => {
    if (p.id === user.id && role !== 'admin' && !window.confirm('Remove your own admin access?')) return;
    setErr('');
    try {
      await backend.updateProfile(p.id, { role });
      await load();
      if (p.id === user.id) refresh();
    } catch (e) {
      setErr(e.message);
    }
  };

  const shown = (list || []).filter((p) => `${p.full_name} ${p.email} ${p.rank}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="page">
      <h1>Users</h1>
      <p className="muted">Everyone who registers starts as a trainee. Promote FTOs and administrators (EMS Administrator, EMS Captain, Assistant Chief, Medical Director) here.</p>
      {err && <div className="alert error">{err}</div>}
      <input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="mt" />
      <div className="table-wrap mt">
        <table className="tbl stack">
          <thead><tr><th>Name</th><th>Email</th><th>Rank</th><th>ID #</th><th>Role</th></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}>
                <td data-label="Name"><b>{p.full_name}</b></td>
                <td data-label="Email">{p.email}</td>
                <td data-label="Rank">{p.rank}</td>
                <td data-label="ID #">{p.employee_id}</td>
                <td data-label="Role">
                  <select value={p.role} onChange={(e) => setRole(p, e.target.value)}>
                    {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
