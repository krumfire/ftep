import { useEffect, useState } from 'react';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import PendingApprovals from '../components/PendingApprovals.jsx';
import { ROLES } from '../forms/definitions.js';
import Icon, { IconButton, MoreMenu } from '../components/Icon.jsx';

export default function Users() {
  const { user, refresh } = useAuth();
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [restored, setRestored] = useState(null);

  const load = () => backend.listProfiles().then(setList).catch((e) => setErr(e.message));
  useEffect(() => {
    load();
  }, []);

  const approve = async (p) => {
    setErr('');
    try {
      await backend.approveUser(p.id);
      await load();
    } catch (e) { setErr(e.message); }
  };

  const setCanCreate = async (p, allowed) => {
    setErr('');
    try {
      await backend.updateProfile(p.id, { can_create_sessions: allowed });
      await load();
    } catch (e) { setErr(e.message); }
  };

  const setEms = async (p, on) => {
    setErr('');
    try {
      await backend.updateProfile(p.id, { ems_admin: on });
      await load();
    } catch (e) { setErr(e.message); }
  };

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

  const blank = { full_name: '', rank: '', employee_id: '', email: '', password: '', role: 'trainee', sendReset: backend.mode !== 'demo' };
  const [adding, setAdding] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const startEdit = (p) => {
    setOk('');
    setErr('');
    setAdding(null);
    setEditing({ id: p.id, email: p.email, full_name: p.full_name || '', rank: p.rank || '', employee_id: p.employee_id || '', role: p.role, before: p });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const ef = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });
  const saveEdit = async (e) => {
    e.preventDefault();
    setErr('');
    const { id, before, email, ...fields } = editing;
    const patch = Object.fromEntries(Object.entries(fields).filter(([k, v]) => v !== (before[k] || '')));
    if (!Object.keys(patch).length) return setEditing(null);
    if (id === user.id && patch.role && patch.role !== 'admin' && !window.confirm('Remove your own admin access?')) return;
    setSaving(true);
    try {
      await backend.updateProfile(id, patch);
      // Keep the names shown on FTEP sessions in step with the profile.
      if (patch.full_name) {
        const sessions = await backend.listSessions();
        for (const s of sessions) {
          const fix = {};
          if (s.trainee_id === id) fix.trainee_name = patch.full_name;
          if (s.fto1_id === id) fix.fto1_name = patch.full_name;
          if (s.fto2_id === id) fix.fto2_name = patch.full_name;
          if (Object.keys(fix).length) await backend.updateSession(s.id, fix);
        }
      }
      setOk(`Saved changes to ${fields.full_name}.`);
      setEditing(null);
      await load();
      if (id === user.id) refresh();
    } catch (x) {
      setErr(x.message);
    } finally {
      setSaving(false);
    }
  };
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState('');
  const genPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const a = crypto.getRandomValues(new Uint32Array(12));
    return [...a].map((n) => chars[n % chars.length]).join('');
  };
  const create = async (e) => {
    e.preventDefault();
    setErr('');
    setOk('');
    if (adding.password.length < 8) return setErr('Temporary password must be at least 8 characters.');
    setBusy(true);
    try {
      await backend.createUser(adding);
      setOk(`Created ${adding.full_name} (${ROLES[adding.role]}).${adding.sendReset ? ' A password setup email was sent to them.' : ` Give them their temporary password: ${adding.password}`}`);
      setAdding(null);
      await load();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  const af = (k) => (e) => setAdding({ ...adding, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const remove = async (p) => {
    setRestored(null);
    if (!window.confirm(`Delete ${p.full_name} (${p.email})?\n\nThey will no longer be able to sign in or see anything in the app. Their past signatures and records are kept. You can restore them later from "Show deleted users".`)) return;
    setErr('');
    setOk('');
    try {
      await backend.deleteUser(p.id);
      setOk(`Deleted ${p.full_name}.`);
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };
  const restore = async (p) => {
    setErr('');
    try {
      await backend.restoreUser(p.id);
      setOk(`Restored ${p.full_name}.`);
      setRestored(p);
      setShowDeleted(false);
      await load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const resend = async (p) => {
    setErr('');
    setOk('');
    try {
      await backend.resendWelcome(p.id);
      setRestored(null);
      setOk(`New account email sent to ${p.full_name} (${p.email}), with a link to set a new password.`);
    } catch (e) {
      setErr(e.message);
    }
  };

  const shown = (list || [])
    .filter((p) => (showDeleted ? p.disabled : !p.disabled))
    .filter((p) => `${p.full_name} ${p.email} ${p.rank}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="page">
      <div className="row between page-head">
        <h1>Users</h1>
        {!adding && <IconButton icon="userPlus" label="Add user" className="primary" onClick={() => { setOk(''); setEditing(null); setAdding({ ...blank, password: genPassword() }); }} />}
      </div>
      <p className="muted hide-mobile">People who register themselves start as trainees. Administrators can add users here and assign or change anyone’s role (FTO, or Administrator for the EMS Administrator, EMS Captain, Assistant Chief and Medical Director). Use “New sessions” to choose which FTOs can start new FTEP sessions.</p>
      {err && <div className="alert error">{err}</div>}
      {ok && (
        <div className="alert ok row between wrap">
          <span>{ok}</span>
          {restored && <IconButton icon="mail" label="Resend new account email" className="small primary" onClick={() => resend(restored)} />}
        </div>
      )}
      {editing && (
        <form className="card mt" onSubmit={saveEdit}>
          <h3>Edit user</h3>
          <label className="field"><span>Full name</span><input value={editing.full_name} onChange={ef('full_name')} required /></label>
          <div className="grid2">
            <label className="field"><span>Rank / Title</span><input value={editing.rank} onChange={ef('rank')} /></label>
            <label className="field"><span>Employee ID #</span><input value={editing.employee_id} onChange={ef('employee_id')} /></label>
            <label className="field">
              <span>Email</span>
              <input value={editing.email} disabled />
              <small className="muted">This is their sign-in, so it can’t be changed here.</small>
            </label>
            <label className="field">
              <span>Role</span>
              <select value={editing.role} onChange={ef('role')}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <p className="muted small">Name changes also update the trainee/FTO names shown on their FTEP sessions. Signatures already made keep the name used when signing.</p>
          <div className="row gap mt">
            <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
            <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}
      {adding && (
        <form className="card mt" onSubmit={create}>
          <h3>Add user</h3>
          <label className="field"><span>Full name</span><input value={adding.full_name} onChange={af('full_name')} required /></label>
          <div className="grid2">
            <label className="field"><span>Rank / Title</span><input value={adding.rank} onChange={af('rank')} /></label>
            <label className="field"><span>Employee ID #</span><input value={adding.employee_id} onChange={af('employee_id')} /></label>
            <label className="field"><span>Email</span><input type="email" value={adding.email} onChange={af('email')} required /></label>
            <label className="field">
              <span>Role</span>
              <select value={adding.role} onChange={af('role')}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="field"><span>Temporary password</span><input value={adding.password} onChange={af('password')} required /></label>
          </div>
          {backend.mode !== 'demo' && (
            <label className="check"><input type="checkbox" checked={adding.sendReset} onChange={af('sendReset')} /> Email them a link to set their own password</label>
          )}
          <div className="row gap mt">
            <button className="btn primary" disabled={busy}>{busy ? 'Creating…' : 'Create user'}</button>
            <button type="button" className="btn ghost" onClick={() => setAdding(null)}>Cancel</button>
          </div>
        </form>
      )}
      <PendingApprovals onChange={load} />
      <div className="row gap wrap mt">
        <input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="grow" />
        <label className="check"><input type="checkbox" checked={showDeleted} onChange={(e) => setShowDeleted(e.target.checked)} /> Show deleted users</label>
      </div>
      <div className="table-wrap mt">
        <table className="tbl stack">
          <thead><tr><th>Name</th><th>Email</th><th>Rank</th><th>ID #</th><th>Role</th><th>New sessions</th><th>EMS admin</th><th></th></tr></thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={8} className="muted">{showDeleted ? 'No deleted users.' : 'No users match.'}</td></tr>}
            {shown.map((p) => (
              <tr key={p.id}>
                <td data-label="Name"><b>{p.full_name}</b>{p.status === 'pending' && <span className="badge warn">Waiting for approval</span>}{p.status === 'denied' && <span className="badge muted-badge">Denied</span>}</td>
                <td data-label="Email">{p.email}</td>
                <td data-label="Rank">{p.rank}</td>
                <td data-label="ID #">{p.employee_id}</td>
                <td data-label="Role">
                  <select value={p.role} onChange={(e) => setRole(p, e.target.value)} disabled={p.disabled}>
                    {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td data-label="New sessions">
                  {p.role === 'admin' ? <span className="muted">Always allowed</span>
                    : p.role === 'fto' ? (
                      <label className="check" title="Allow this FTO to start new FTEP sessions">
                        <input type="checkbox" checked={p.can_create_sessions !== false} disabled={p.disabled}
                          onChange={(e) => setCanCreate(p, e.target.checked)} /> {p.can_create_sessions !== false ? 'Allowed' : 'Not allowed'}
                      </label>
                    ) : <span className="muted">Not allowed</span>}
                </td>
                <td data-label="EMS admin">
                  {p.role === 'fto' || p.role === 'admin' ? (
                    <label className="check" title="EMS administrators review and sign run evaluations after the FTO and trainee sign">
                      <input type="checkbox" checked={p.ems_admin === true} disabled={p.disabled}
                        onChange={(e) => setEms(p, e.target.checked)} /> {p.ems_admin === true ? 'Yes' : 'No'}
                    </label>
                  ) : <span className="muted">FTOs and admins only</span>}
                </td>
                <td data-label="">
                  {p.disabled ? (
                    <IconButton icon="restore" label="Restore" className="small" onClick={() => restore(p)} />
                  ) : (
                    <MoreMenu
                      label={`Actions for ${p.full_name}`}
                      items={[
                        p.status === 'denied' && { icon: 'check', label: 'Approve account', onClick: () => approve(p) },
                        { icon: 'edit', label: 'Edit user', onClick: () => startEdit(p) },
                        { icon: 'mail', label: 'Resend account email', onClick: () => resend(p) },
                        p.id !== user.id && { icon: 'trash', label: 'Delete user', onClick: () => remove(p), danger: true },
                      ]}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
