import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { useSessionBundle } from '../lib/useSession.js';
import { docTitle } from '../forms/definitions.js';
import { docStatus, today } from '../lib/util.js';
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
      <ul className="doc-list">
        {runs.map((d) => {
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
    </div>
  );
}
