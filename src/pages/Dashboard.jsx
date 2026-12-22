import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { sessionProgress, fmtDate, canStartSessions } from '../lib/util.js';
import { IconButton } from '../components/Icon.jsx';
import PendingApprovals from '../components/PendingApprovals.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const staff = user.role === 'fto' || user.role === 'admin';

  useEffect(() => {
    (async () => {
      try {
        const [sessions, docs, sigs] = await Promise.all([backend.listSessions(), backend.listAllDocuments(), backend.listAllSignatures()]);
        setRows(sessions.map((s) => ({ s, p: sessionProgress(s, docs.filter((d) => d.session_id === s.id), sigs.filter((g) => g.session_id === s.id)) })));
      } catch (e) {
        setErr(e.message);
      }
    })();
  }, []);

  const mine = rows?.filter(({ s }) => !staff || s.fto1_id === user.id || s.fto2_id === user.id || s.trainee_id === user.id) || [];
  const others = staff ? rows?.filter((r) => !mine.includes(r)) || [] : [];

  return (
    <div className="page">
      <div className="row between wrap page-head">
        <h1>{staff ? 'FTEP Sessions' : 'My Field Training'}</h1>
        {canStartSessions(user) && <IconButton as={Link} to="/new" label="New FTEP session" className="primary" />}
      </div>
      {staff && <PendingApprovals />}
      {err && <div className="alert error">{err}</div>}
      {!rows && !err && <p className="muted">Loading…</p>}
      {rows && rows.length === 0 && (
        <div className="card empty">
          {staff ? (canStartSessions(user) ? 'No FTEP sessions yet. Start one for a trainee with “New FTEP session”.' : 'No FTEP sessions yet. An administrator can start one.') : 'You have not been assigned an FTEP workbook yet. Your FTO or an administrator will start one for you.'}
        </div>
      )}
      {mine.length > 0 && <SessionCards title={staff ? 'Assigned to me' : null} rows={mine} />}
      {others.length > 0 && <SessionCards title="All other sessions" rows={others} />}
      {user.role === 'trainee' && (
        <p className="muted small mt">Signed in as a trainee. If you are an FTO, ask an administrator to update your role.</p>
      )}
    </div>
  );
}

function SessionCards({ title, rows }) {
  return (
    <>
      {title && <h2 className="mt">{title}</h2>}
      <div className="cards">
        {rows.map(({ s, p }) => (
          <Link to={`/s/${s.id}`} key={s.id} className="card session-card">
            <div className="row between">
              <b>{s.trainee_name}</b>
              <span className={`badge ${s.status === 'complete' ? 'ok' : ''}`}>{s.status}</span>
            </div>
            <div className="muted small">{s.level} · FTO: {[s.fto1_name, s.fto2_name].filter(Boolean).join(', ') || '—'}</div>
            <div className="progress"><div style={{ width: `${p.percent}%` }} /></div>
            <div className="small muted">{p.percent}% complete · started {s.start_date ? fmtDate(s.start_date + 'T12:00') : '—'}</div>
          </Link>
        ))}
      </div>
    </>
  );
}
