import { useEffect, useState } from 'react';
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
      <PushSettings />
    </div>
  );
}

// Turn push notifications on or off for this phone or computer.
export function PushSettings() {
  const [sup, setSup] = useState(null);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    backend.pushSupported().then(setSup);
    backend.pushEnabled().then(setOn).catch(() => {});
  }, []);
  const toggle = async () => {
    setErr(''); setMsg(''); setBusy(true);
    try {
      if (on) { await backend.disablePush(); setOn(false); setMsg('Notifications are off on this device.'); }
      else { await backend.enablePush(); setOn(true); setMsg('Notifications are on for this device.'); }
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
      backend.pushSupported().then(setSup);
    }
  };
  return (
    <section className="card mt">
      <h3>Notifications on this device</h3>
      <p className="muted small">Get a notification on this phone or computer when an FTO saves a run evaluation for you. Turn it on separately on each device you use. You also get an email either way.</p>
      {sup && !sup.ok && !on && <div className="alert">{sup.reason}</div>}
      {err && <div className="alert error">{err}</div>}
      {msg && <div className="alert ok">{msg}</div>}
      <button type="button" className={`btn ${on ? '' : 'primary'}`} disabled={busy || (!on && sup && !sup.ok)} onClick={toggle}>
        {busy ? 'Working…' : on ? 'Turn off notifications' : 'Turn on notifications'}
      </button>
    </section>
  );
}
