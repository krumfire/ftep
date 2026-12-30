import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { docTitle } from '../forms/definitions.js';
import { IconButton } from './Icon.jsx';

// Run evaluations signed by the FTO and trainee and waiting for an EMS administrator.
// `remind` adds the administrators' button to email/push the EMS administrator(s) the list.
export default function EmsReview({ remind = false, hideWhenEmpty = false }) {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { backend.emsWaiting().then(setRows).catch((e) => setErr(e.message)); }, []);

  const send = async () => {
    setErr(''); setMsg(''); setBusy(true);
    try {
      const r = await backend.remindEmsAdmins();
      setMsg(r.waiting === 0 ? 'Nothing is waiting, so no reminder was sent.'
        : `Reminder sent to ${r.admins} EMS administrator${r.admins === 1 ? '' : 's'} by email and push notification (${r.waiting} evaluation${r.waiting === 1 ? '' : 's'}).`);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  if (hideWhenEmpty && (!rows || rows.length === 0)) return null;
  return (
    <section className="card mt ems-review">
      <div className="row between wrap">
        <h3>Waiting for EMS Administrator signature {rows && <span className="badge warn">{rows.length}</span>}</h3>
        {remind && <IconButton icon="mail" label={busy ? 'Sending…' : 'Remind EMS administrators'} className="small primary" disabled={busy || !rows} onClick={send} />}
      </div>
      {err && <div className="alert error">{err}</div>}
      {msg && <div className="alert ok">{msg}</div>}
      {!rows && !err && <p className="muted small">Loading…</p>}
      {rows && rows.length === 0 && <p className="muted small">No run evaluations are waiting for review.</p>}
      {rows && rows.length > 0 && (
        <ul className="doc-list">
          {rows.map(({ doc, session }) => (
            <li key={doc.id}>
              <Link to={`/s/${session.id}/d/${doc.id}`}>
                <span>{session.trainee_name} <span className="muted small">· {docTitle(doc)}</span></span>
                <span className="badge warn">Review &amp; sign</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
