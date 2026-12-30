import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { useSessionBundle } from '../lib/useSession.js';
import { docTitle } from '../forms/definitions.js';
import { docStatus, today, fmtDate } from '../lib/util.js';
import { IconButton } from '../components/Icon.jsx';

// Evaluations a trainee collects many of over time. Each type gets its own list page
// (/s/:sid/runs, /s/:sid/megacodes) so they don't fill up the session page.
export const EVAL_LISTS = {
  run_eval: { path: 'runs', title: 'Run Evaluations', one: 'run', many: 'runs', newLabel: 'New run evaluation',
    who: (d) => d.data?.evaluator_name,
    blank: (user) => ({ date: today(), evaluator_id: user.id, evaluator_name: user.full_name, scores: {} }) },
  megacode: { path: 'megacodes', title: 'Megacode Evaluations', one: 'megacode', many: 'megacodes', newLabel: 'New megacode evaluation',
    who: (d) => d.data?.fto_name,
    blank: (user) => ({ date: today(), fto_name: user.full_name, ratings: {} }) },
};
export const listPathFor = (type) => EVAL_LISTS[type]?.path;

// Start a new evaluation of this type for a session and open it.
export async function newEval(type, sid, user, nav) {
  const d = await backend.createDocument(sid, type, `${type}-${Date.now()}`, EVAL_LISTS[type].blank(user));
  nav(`/s/${sid}/d/${d.id}`);
}

// "Tuesday, December 29, 2026" for a YYYY-MM-DD calendar day (no time zone shift).
const dayLabel = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return fmtDate(ymd);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
};

export default function EvalList({ type }) {
  const cfg = EVAL_LISTS[type];
  const { sid } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const { loading, error, session, docs, sigs } = useSessionBundle(sid);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const staff = user.role === 'fto' || user.role === 'admin';

  if (loading) return <div className="page muted">Loading…</div>;
  if (error) return <div className="page"><div className="alert error">{error}</div></div>;

  // Newest run first.
  const runs = docs
    .filter((d) => d.type === type)
    .sort((a, b) => (b.data?.date || '').localeCompare(a.data?.date || '') || (b.created_at || '').localeCompare(a.created_at || ''));
  // Group by the evaluation's date, newest day first.
  const groups = [];
  for (const d of runs) {
    const key = d.data?.date || '';
    const g = groups.find(([k]) => k === key);
    if (g) g[1].push(d); else groups.push([key, [d]]);
  }
  const signed = runs.filter((d) => docStatus(d, sigs).cls === 'ok').length;

  const add = async () => {
    setErr(''); setBusy(true);
    try { await newEval(type, sid, user, nav); } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <div className="page">
      <div className="row between wrap page-head">
        <div>
          <Link to={`/s/${sid}`} className="small">← {session.trainee_name}</Link>
          <h1>{cfg.title}</h1>
          <div className="muted small">{runs.length} {runs.length === 1 ? cfg.one : cfg.many} · {signed} signed</div>
        </div>
        {staff && session.status !== 'complete' && <IconButton label={busy ? 'Starting…' : cfg.newLabel} className="primary" disabled={busy} onClick={add} />}
      </div>
      {err && <div className="alert error">{err}</div>}
      {runs.length === 0 && <div className="card empty">No {cfg.title.toLowerCase()} yet.{staff ? ` Start one with “${cfg.newLabel}”.` : ''}</div>}
      {groups.map(([date, list], gi) => (
        // Each day expands and collapses; the newest day starts open.
        <details key={date} className="eval-day" open={gi === 0}>
          <summary className="eval-day-head">
            <span>
              {date ? dayLabel(date) : 'No date'}
              <span className="muted small"> · {list.length} {list.length === 1 ? cfg.one : cfg.many}</span>
            </span>
            <span className={`badge ${list.every((d) => docStatus(d, sigs).cls === 'ok') ? 'ok' : 'warn'}`}>
              {list.filter((d) => docStatus(d, sigs).cls === 'ok').length}/{list.length} signed
            </span>
          </summary>
          <ul className="doc-list">
            {list.map((d) => {
              const st = docStatus(d, sigs);
              return (
                <li key={d.id}>
                  <Link to={`/s/${sid}/d/${d.id}`}>
                    <span>
                      {docTitle(d)}
                      {cfg.who(d) && <span className="muted small"> · {cfg.who(d)}</span>}
                    </span>
                    <span className="row gap">
                      {d.locked && <span className="badge">locked</span>}
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </div>
  );
}
