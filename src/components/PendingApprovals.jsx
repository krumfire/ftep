import { useEffect, useState } from 'react';
import { backend } from '../lib/backend.js';
import { fmtDate } from '../lib/util.js';
import { IconButton } from './Icon.jsx';

// Online sign-ups waiting for an administrator or FTO to approve them.
// Shows nothing when there are none.
export default function PendingApprovals({ onChange }) {
  const [list, setList] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(null);
  const load = () => backend.listPendingUsers().then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const act = async (p, approve) => {
    if (!approve && !window.confirm(`Deny the account request from ${p.full_name}? They will not be able to use the app.`)) return;
    setErr('');
    setBusy(p.id);
    try {
      await (approve ? backend.approveUser(p.id) : backend.denyUser(p.id));
      await load();
      onChange?.();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  };

  if (!list.length && !err) return null;
  return (
    <section className="card pending-box">
      <h2 className="section-head">Accounts waiting for approval <span className="count-badge">{list.length}</span></h2>
      <p className="muted small">These people registered online. Approve them to let them use the app as trainees.</p>
      {err && <div className="alert error">{err}</div>}
      <ul className="pending-list">
        {list.map((p) => (
          <li key={p.id}>
            <div className="grow">
              <b>{p.full_name}</b>{p.rank ? ` · ${p.rank}` : ''}{p.employee_id ? ` · ID #${p.employee_id}` : ''}
              <div className="muted small">{p.email} · registered {fmtDate(p.created_at)}</div>
            </div>
            <div className="row gap nowrap-row">
              <IconButton icon="check" label="Approve" className="small primary" disabled={busy === p.id} onClick={() => act(p, true)} />
              <IconButton icon="x" label="Deny" className="small ghost danger" disabled={busy === p.id} onClick={() => act(p, false)} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
