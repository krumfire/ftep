import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { download, toCsv, today, fmtDateTime, centralDay } from '../lib/util.js';
import { IconButton } from '../components/Icon.jsx';

const PAGE = 500;
const CATEGORIES = ['Sign-in', 'Account', 'Users', 'Sessions', 'Forms', 'Signatures', 'Files', 'Exports'];

export default function Audit() {
  const [rows, setRows] = useState([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [f, setF] = useState({ q: '', who: '', category: '', from: '', to: '' });
  const [open, setOpen] = useState(null);

  const load = async (afterAt) => {
    setLoading(true);
    try {
      const page = await backend.listAudit({ limit: PAGE, afterAt });
      setRows((r) => (afterAt ? [...r, ...page] : page));
      setMore(page.length === PAGE);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const people = useMemo(() => [...new Set(rows.map((r) => r.actor_name).filter(Boolean))].sort(), [rows]);
  const shown = rows.filter((r) => {
    if (f.who && r.actor_name !== f.who) return false;
    if (f.category && r.category !== f.category) return false;
    if (f.from && centralDay(r.at) < f.from) return false;
    if (f.to && centralDay(r.at) > f.to) return false;
    if (f.q) {
      const hay = `${r.summary} ${r.details} ${r.trainee_name} ${r.actor_name} ${r.actor_email}`.toLowerCase();
      if (!hay.includes(f.q.toLowerCase())) return false;
    }
    return true;
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const exportCsv = () => {
    const head = ['Date/time', 'User', 'User email', 'User role', 'Category', 'Action', 'Trainee / session', 'Summary', 'Details', 'App version'];
    const body = shown.map((r) => [fmtDateTime(r.at), r.actor_name, r.actor_email, r.actor_role, r.category, r.action, r.trainee_name, r.summary, r.details, r.app_version || '']);
    download(`FTEP-audit-log-${today()}.csv`, toCsv([head, ...body]), 'text/csv');
    backend.logAction({ action: 'export.audit_csv', category: 'Exports', summary: `Exported audit log CSV (${shown.length} entries)` });
  };

  return (
    <div className="page">
      <div className="row between page-head">
        <h1>Audit log</h1>
        <div className="toolbar no-print">
          <IconButton icon="download" label="Export CSV" compact onClick={exportCsv} disabled={!shown.length} />
          <IconButton icon="print" label="Print" compact onClick={() => window.print()} disabled={!shown.length} />
        </div>
      </div>
      <p className="muted no-print hide-mobile">
        Every sign-in, account change, session change, form edit, signature, upload and export is recorded here with who did it and when. Entries can’t be edited or deleted.
      </p>
      {err && <div className="alert error">{err}</div>}
      <div className="audit-filters no-print">
        <input placeholder="Search…" value={f.q} onChange={set('q')} />
        <select value={f.who} onChange={set('who')}>
          <option value="">All users</option>
          {people.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select value={f.category} onChange={set('category')}>
          <option value="">All activity</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="inline-date">From <input type="date" value={f.from} onChange={set('from')} /></label>
        <label className="inline-date">To <input type="date" value={f.to} onChange={set('to')} /></label>
      </div>
      <p className="small muted">{shown.length} of {rows.length} loaded entries{more ? ' (older entries not loaded yet)' : ''}</p>
      <div className="table-wrap">
        <table className="tbl stack audit-tbl">
          <thead><tr><th>When</th><th>Who</th><th>Activity</th><th>Trainee</th><th>What happened</th></tr></thead>
          <tbody>
            {!loading && shown.length === 0 && <tr><td colSpan={5} className="muted">No entries.</td></tr>}
            {shown.map((r) => (
              <tr key={r.id} onClick={() => r.details && setOpen(open === r.id ? null : r.id)} className={r.details ? 'clickable' : ''}>
                <td data-label="When" className="nowrap">{fmtDateTime(r.at)}</td>
                <td data-label="Who"><b>{r.actor_name}</b><div className="muted small">{r.actor_email}</div></td>
                <td data-label="Activity"><span className="badge">{r.category}</span></td>
                <td data-label="Trainee">{r.session_id ? <Link to={`/s/${r.session_id}`} onClick={(e) => e.stopPropagation()}>{r.trainee_name || 'session'}</Link> : r.trainee_name || ''}</td>
                <td data-label="What happened">
                  {r.summary}
                  {r.details && (open === r.id ? <pre className="audit-details">{r.details}</pre> : <span className="muted small no-print"> · details</span>)}
                  {r.details && <pre className="audit-details print-only">{r.details}</pre>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {loading && <p className="muted">Loading…</p>}
      {more && !loading && (
        <button className="btn mt no-print" onClick={() => load(rows[rows.length - 1]?.at)}>Load older entries</button>
      )}
    </div>
  );
}
