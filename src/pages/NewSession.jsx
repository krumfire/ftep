import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { today } from '../lib/util.js';

export function SessionFields({ f, setF, profiles: all }) {
  // Deleted users and online sign-ups not yet approved can't be assigned, but keep whoever is
  // already on this session in the list.
  const profiles = all.filter((p) => (!p.disabled && (p.status || 'active') === 'active') || [f.trainee_id, f.fto1_id, f.fto2_id].includes(p.id));
  const staff = profiles.filter((p) => p.role === 'fto' || p.role === 'admin');
  const pick = (idKey, nameKey) => (e) => {
    const p = profiles.find((x) => x.id === e.target.value);
    setF({ ...f, [idKey]: e.target.value, [nameKey]: p?.full_name || '' });
  };
  return (
    <>
      <label className="field">
        <span>Trainee (registered account)</span>
        <select value={f.trainee_id} onChange={pick('trainee_id', 'trainee_name')} required>
          <option value="">Select trainee…</option>
          {profiles.map((p) => <option key={p.id} value={p.id}>{p.full_name} ({p.email}){p.role !== 'trainee' ? ` - ${p.role}` : ''}</option>)}
        </select>
        <small className="muted">The trainee must register an account first so they can sign their own forms.</small>
      </label>
      <label className="field"><span>Provider level</span><input value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} /></label>
      <div className="grid2">
        <label className="field">
          <span>1st FTO</span>
          <select value={f.fto1_id} onChange={pick('fto1_id', 'fto1_name')}>
            <option value="">—</option>
            {staff.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>2nd FTO</span>
          <select value={f.fto2_id} onChange={pick('fto2_id', 'fto2_name')}>
            <option value="">—</option>
            {staff.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
        </label>
        <label className="field"><span>Issued</span><input type="date" value={f.issued_date} onChange={(e) => setF({ ...f, issued_date: e.target.value })} /></label>
        <label className="field"><span>Date started</span><input type="date" value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} /></label>
      </div>
    </>
  );
}

export default function NewSession() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    trainee_id: '', trainee_name: '', level: 'Firefighter/Paramedic',
    fto1_id: user.role === 'fto' || user.role === 'admin' ? user.id : '', fto1_name: user.full_name,
    fto2_id: '', fto2_name: '', issued_date: today(), start_date: today(),
  });

  useEffect(() => {
    backend.listProfiles().then(setProfiles).catch((e) => setErr(e.message));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const s = await backend.createSession(f);
      nav(`/s/${s.id}`);
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  return (
    <div className="page narrow">
      <h1>New FTEP session</h1>
      <p className="muted">Creates the trainee’s Paramedic FTO Workbook: cover sheet, training objectives, all 14 skills check lists, airway check off, trainee evaluation of FTO and essay. Run evaluations and megacodes are added as they happen.</p>
      <form className="card mt" onSubmit={submit}>
        <SessionFields f={f} setF={setF} profiles={profiles} />
        {err && <div className="alert error">{err}</div>}
        <button className="btn primary" disabled={busy}>{busy ? 'Creating…' : 'Create session'}</button>
      </form>
    </div>
  );
}
