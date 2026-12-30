import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { useSessionBundle, exportSessionJson } from '../lib/useSession.js';
import { docTitle } from '../forms/definitions.js';
import { sortDocs, sessionProgress, docStatus, download, sessionDetailCsv, today } from '../lib/util.js';
import { SessionFields } from './NewSession.jsx';
import Icon, { IconButton, MoreMenu } from '../components/Icon.jsx';
import { CATEGORIES, scoreCheck } from '../scenarios/benchmarks.js';

const GROUPS = [
  { title: 'Workbook', types: ['completion', 'workbook'] },
  { title: 'Skills / Procedure Check Lists', types: ['checklist'] },
  { title: 'Airway Skill Check Off', types: ['airway'] },
  { title: 'Megacode Evaluations', types: ['megacode'], add: 'megacode', page: 'megacodes', unit: ['megacode', 'megacodes'] },
  { title: 'Run Evaluations', types: ['run_eval'], add: 'run_eval', page: 'runs', unit: ['run', 'runs'] },
  { title: 'Trainee Evaluation of FTO & Essay', types: ['trainee_fto_eval', 'essay'] },
];

export default function SessionView() {
  const { sid } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const { loading, error, session, docs, sigs, profiles, reload } = useSessionBundle(sid);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const staff = user.role === 'fto' || user.role === 'admin';
  const [checks, setChecks] = useState([]);
  const [adding, setAdding] = useState(false);
  const loadChecks = () => staff && backend.listScenarioChecks(sid).then(setChecks).catch((e) => setErr(e.message));
  useEffect(() => { loadChecks(); }, [sid]);

  if (loading) return <div className="page muted">Loading…</div>;
  if (error) return <div className="page"><div className="alert error">{error}</div></div>;

  const p = sessionProgress(session, docs, sigs);
  const name = (id) => profiles.find((x) => x.id === id)?.full_name;

  const add = async (type) => {
    setErr('');
    try {
      const data = type === 'run_eval'
        ? { date: today(), evaluator_id: user.id, evaluator_name: user.full_name, scores: {} }
        : { date: today(), fto_name: user.full_name, ratings: {} };
      const d = await backend.createDocument(sid, type, `${type}-${Date.now()}`, data);
      nav(`/s/${sid}/d/${d.id}`);
    } catch (e) {
      setErr(e.message);
    }
  };

  const addScenarios = async () => {
    setErr('');
    setAdding(true);
    try {
      await backend.addScenarioChecks(sid);
      await loadChecks();
    } catch (e) {
      setErr(e.message);
    } finally {
      setAdding(false);
    }
  };

  const saveSession = async (e) => {
    e.preventDefault();
    try {
      await backend.updateSession(sid, editing);
      setEditing(null);
      reload();
    } catch (x) {
      setErr(x.message);
    }
  };

  const setStatus = async (status) => {
    await backend.updateSession(sid, { status });
    reload();
  };

  const exportJson = async () => {
    const data = await exportSessionJson(sid);
    download(`FTEP-${session.trainee_name.replace(/\W+/g, '_')}-${today()}.json`, JSON.stringify(data, null, 2));
    backend.logAction({ action: 'export.session_json', category: 'Exports', session_id: sid, summary: 'Exported session (JSON)' });
  };
  const exportCsv = () => {
    download(`FTEP-${session.trainee_name.replace(/\W+/g, '_')}-${today()}.csv`, sessionDetailCsv(session, docs, sigs, name), 'text/csv');
    backend.logAction({ action: 'export.session_csv', category: 'Exports', session_id: sid, summary: 'Exported session (CSV)' });
  };

  return (
    <div className="page">
      <div className="row between wrap page-head">
        <div>
          <Link to="/" className="small">← Sessions</Link>
          <h1>{session.trainee_name}</h1>
          <div className="muted">
            {session.level} · FTO: {[session.fto1_name, session.fto2_name].filter(Boolean).join(', ') || '—'} · Started {session.start_date || '—'}
            {' '}<span className={`badge ${session.status === 'complete' ? 'ok' : ''}`}>{session.status}</span>
          </div>
        </div>
        <div className="toolbar">
          <IconButton as={Link} to={`/s/${sid}/print`} icon="print" label="Print book" compact />
          {staff && <IconButton icon="edit" label="Edit details" compact onClick={() => setEditing({ ...session })} />}
          <MoreMenu
            items={[
              { icon: 'download', label: 'Export JSON', onClick: exportJson },
              { icon: 'download', label: 'Export CSV', onClick: exportCsv },
            ]}
            label="Export"
            icon="download"
            text="Export"
          />
        </div>
      </div>
      {err && <div className="alert error">{err}</div>}

      {editing && (
        <form className="card mt" onSubmit={saveSession}>
          <h3>Edit session</h3>
          <SessionFields f={editing} setF={setEditing} profiles={profiles} />
          <div className="row gap">
            <button className="btn primary">Save</button>
            <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="stats mt">
        <div className="stat"><b>{p.percent}%</b><span>overall</span></div>
        <div className="stat"><b>{p.workbook}</b><span>objectives initialed</span></div>
        <div className="stat"><b>{p.tasks}</b><span>check list tasks passed</span></div>
        <div className="stat"><b>{p.checklistsSigned}</b><span>check lists signed</span></div>
        <div className="stat"><b>{p.airway}</b><span>successful airways</span></div>
        <div className="stat"><b>{p.runEvalsSigned}/{p.runEvals}</b><span>run evals signed</span></div>
        <div className="stat"><b>{p.megacodesPassed}/{p.megacodes}</b><span>megacodes passed</span></div>
        <div className="stat"><b className="stat-text">{p.essay}</b><span>essay</span></div>
        {staff && <div className="stat"><b>{checks.filter((c) => scoreCheck(c).result === 'pass' && c.locked).length}/{checks.length}</b><span>scenarios passed</span></div>}
      </div>

      {GROUPS.map((g) => {
        const list = sortDocs(docs.filter((d) => g.types.includes(d.type)));
        return (
          <section key={g.title} className="mt">
            <div className="row between section-head">
              <h2>{g.title}</h2>
              {g.add && staff && <IconButton label="New" className="small primary" onClick={() => add(g.add)} />}
            </div>
            {g.page ? (
              // Run and megacode evaluations pile up over time, so each gets its own page (one line here).
              <ul className="doc-list">
                <li>
                  <Link to={`/s/${sid}/${g.page}`}>
                    <span>All {g.title.toLowerCase()} <span className="muted small">· {list.length} {list.length === 1 ? g.unit[0] : g.unit[1]}</span></span>
                    <span className="row gap">
                      {list.length > 0 && <span className={`badge ${list.every((d) => docStatus(d, sigs).cls === 'ok') ? 'ok' : 'warn'}`}>{list.filter((d) => docStatus(d, sigs).cls === 'ok').length}/{list.length} signed</span>}
                      <span className="badge">Open</span>
                    </span>
                  </Link>
                </li>
              </ul>
            ) : list.length === 0 && <p className="muted small">None yet.</p>}
            {!g.page && <ul className="doc-list">
              {list.map((d) => {
                const st = docStatus(d, sigs);
                return (
                  <li key={d.id}>
                    <Link to={`/s/${sid}/d/${d.id}`}>
                      <span>{docTitle(d)}</span>
                      <span className="row gap">
                        {d.locked && <span className="badge">locked</span>}
                        <span className={`badge ${st.cls}`}>{st.label}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>}
          </section>
        );
      })}

      {staff && (
        <section className="mt">
          <div className="row between section-head">
            <h2>Scenario Checkoffs <span className="badge" title="Trainees cannot see this section">FTO / admin only</span></h2>
            <IconButton label={adding ? 'Adding…' : checks.length ? 'Add 4 more scenarios' : 'Add scenario checkoff'} className="small primary" disabled={adding} onClick={addScenarios} />
          </div>
          {checks.length === 0 && <p className="muted small">None yet. “Add scenario checkoff” draws one random cardiac, respiratory, pediatric and trauma scenario from the KFD Sim Monitor, each with pass/fail benchmarks tied to the KFD 2026 protocols.</p>}
          <ul className="doc-list scn-list">
            {checks.map((c) => {
              const sc = scoreCheck(c);
              const st = c.locked ? (sc.result === 'pass' ? { cls: 'ok', label: 'Passed' } : { cls: 'err', label: 'Failed' })
                : sc.criticalFailed ? { cls: 'err', label: 'Failing' }
                : sc.graded ? { cls: 'warn', label: `${sc.graded}/${sc.total} graded` } : { cls: '', label: 'Not started' };
              return (
                <li key={c.id}>
                  <Link to={`/s/${sid}/scenario/${c.id}`}>
                    <span className="row gap">
                      <span className="badge scn-cat">{CATEGORIES[c.category]}</span>
                      <span>{c.scenario?.t}</span>
                    </span>
                    <span className="row gap">
                      {c.locked && <span className="badge">signed</span>}
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {staff && (
        <section className="mt card">
          <h3>Session status</h3>
          <div className="row gap wrap">
            {['active', 'submitted', 'complete'].map((s) => (
              <button key={s} className={`btn small ${session.status === s ? 'primary' : ''}`} onClick={() => setStatus(s)}>{s}</button>
            ))}
            {user.role === 'admin' && (
              <button
                className="btn small danger"
                onClick={async () => {
                  if (window.confirm(`Permanently delete ${session.trainee_name}'s FTEP session and all its forms and signatures?`)) {
                    await backend.deleteSession(sid);
                    nav('/');
                  }
                }}
              >
                Delete session
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
