import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { fmtDateTime } from '../lib/util.js';
import { CATEGORIES, GROUPS, protocolUrl, scoreCheck } from '../scenarios/benchmarks.js';
import SignaturePad from '../components/SignaturePad.jsx';
import Icon, { IconButton } from '../components/Icon.jsx';

export const RESULT_BADGE = {
  pass: { cls: 'ok', label: 'Passed' },
  fail: { cls: 'err', label: 'Failed' },
  incomplete: { cls: '', label: 'In progress' },
};

// Open protocol pages in one reusable pop-up window beside the checkoff, not a new browser tab.
// Phones and tablets have no pop-up windows, so there the browser opens it as usual.
function openProtocol(e) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
  const w = Math.min(900, Math.round(window.screen.availWidth * 0.45));
  const h = Math.round(window.screen.availHeight * 0.9);
  const left = (window.screenX || 0) + Math.max(0, window.outerWidth - w);
  const win = window.open(e.currentTarget.href, 'kfd-protocols', `popup=yes,width=${w},height=${h},left=${left},top=${window.screenY || 0}`);
  if (win) { e.preventDefault(); win.focus(); }
}

const PageLinks = ({ pages, titles }) => (
  <span className="proto-links">
    {pages.map((n) => (
      <a key={n} href={protocolUrl(n)} target="kfd-protocols" onClick={openProtocol} title={titles?.[n] || `Protocol page ${n}`}>p{n}</a>
    ))}
  </span>
);

// The scenario, its patient states and the pass/fail benchmark sheet. Used on screen and in print.
export function ScenarioSheet({ check, editable, results, setResult }) {
  const s = check.scenario;
  const sc = scoreCheck({ ...check, results });
  const refs = [...new Set(s.ref)];
  return (
    <>
      <div className="scn-meta">
        <span className="badge">{CATEGORIES[check.category]}</span>
        <span className="badge">Level {s.lvl}</span>
        <span className="muted small">KFD Sim {s.id} · {s.pt}</span>
      </div>
      <p className="small">
        <b>KFD 2026 protocols:</b>{' '}
        {refs.map((n, i) => (
          <span key={n}>{i ? ' · ' : ''}<a href={protocolUrl(n)} target="kfd-protocols" onClick={openProtocol}>p{n}</a>{check.protocol_titles?.[n] ? ` ${check.protocol_titles[n]}` : ''}</span>
        ))}
      </p>

      <details className="scn-details" open={!editable}>
        <summary>Scenario details (dispatch, history, patient states)</summary>
        <dl className="scn-dl">
          <dt>Dispatch</dt><dd>{s.disp}</dd>
          <dt>Scene</dt><dd>{s.scene}</dd>
          <dt>History</dt><dd>{s.hx}</dd>
          <dt>Exam</dt><dd>{s.exam}</dd>
          {s.flow && (<><dt>Instructor flow</dt><dd>{s.flow}</dd></>)}
          <dt>Destination</dt><dd>{s.dest}</dd>
        </dl>
        <div className="scroll-x">
          <table className="tbl scn-states">
            <thead><tr><th>State</th><th>Rhythm</th><th>HR</th><th>SpO2</th><th>RR</th><th>EtCO2</th><th>BP</th><th>Note</th></tr></thead>
            <tbody>
              {s.st.map((x, i) => (
                <tr key={i}><td>{i + 1}. {x.label}</td><td>{String(x.rhythm).toUpperCase()}</td><td>{x.hr}</td><td>{x.spo2}</td><td>{x.rr}</td><td>{x.etco2}</td><td>{x.bp}</td><td>{x.note}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        {s.db?.length > 0 && (
          <>
            <h4>Debrief questions</h4>
            <ul className="small">{s.db.map((q) => <li key={q}>{q}</li>)}</ul>
          </>
        )}
        <p className="small muted">Run this scenario on the <a href="https://krumfire.github.io/sim/" target="_blank" rel="noopener noreferrer">KFD Sim Monitor</a> (search {s.id}).</p>
      </details>

      <div className="row between wrap mt">
        <h3 className="section-title grow">Benchmarks</h3>
      </div>
      <p className="small muted">Grade every benchmark Pass or Fail. <b>★ Critical</b>: the scenario is failed if any critical benchmark fails. Page links open the KFD 2026 protocol each benchmark is graded against.</p>
      {GROUPS.map((g) => {
        const list = check.benchmarks.filter((b) => b.group === g.key);
        if (!list.length) return null;
        return (
          <div key={g.key} className="scn-group">
            <h4>{g.title}</h4>
            <table className="tbl stack scn-bench">
              <colgroup><col /><col className="c-pf" /></colgroup>
              <tbody>
                {list.map((b) => (
                  <tr key={b.id} className={results[b.id] === 'pass' ? 'done' : results[b.id] === 'fail' ? 'failed' : ''}>
                    <td data-label="Benchmark">
                      {b.critical && <span className="crit" title="Critical">★ </span>}{b.text}
                      <div className="muted small">Protocol: <PageLinks pages={b.refs} titles={check.protocol_titles} /></div>
                    </td>
                    <td data-label="Result">
                      <div className="seg yn">
                        {['pass', 'fail'].map((v) => (
                          <button key={v} type="button" className={`seg-btn ${results[b.id] === v ? 'on' : ''} ${v}`} disabled={!editable}
                            onClick={() => setResult(b.id, results[b.id] === v ? null : v)}>{v === 'pass' ? 'Pass' : 'Fail'}</button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
      <div className={`scn-score ${sc.result}`}>
        <b>{sc.passed}</b> of {sc.total} benchmarks passed{sc.criticalFailed ? ` · ${sc.criticalFailed} critical failed` : ''}
        {' · '}<span className={`badge ${RESULT_BADGE[sc.result].cls}`}>{sc.result === 'incomplete' ? `${sc.total - sc.graded} not graded` : RESULT_BADGE[sc.result].label}</span>
      </div>
    </>
  );
}

export default function ScenarioPage() {
  const { sid, cid } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [check, setCheck] = useState(null);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signing, setSigning] = useState(false);

  const load = async () => {
    try {
      const c = await backend.getScenarioCheck(cid);
      setCheck(c);
      setForm({ results: c.results || {}, comments: c.comments || '', date: c.date || '', evaluator_name: c.evaluator_name || '' });
      setDirty(false);
    } catch (e) { setErr(e.message); }
  };
  useEffect(() => { load(); }, [cid]);

  if (err && !check) return <div className="page"><div className="alert error">{err}</div></div>;
  if (!check || !form) return <div className="page muted">Loading…</div>;

  const editable = !check.locked;
  const graded = Object.keys(check.results || {}).length > 0;
  const set = (patch) => { setForm({ ...form, ...patch }); setDirty(true); };
  const setResult = (id, v) => {
    const r = { ...form.results };
    if (v) r[id] = v; else delete r[id];
    set({ results: r });
  };
  const sc = scoreCheck({ ...check, results: form.results });

  const save = async () => {
    setErr(''); setSaving(true);
    try {
      const c = await backend.updateScenarioCheck(cid, form);
      setCheck(c); setDirty(false);
    } catch (e) { setErr(e.message); } finally { setSaving(false); }
  };
  const sign = async (image) => {
    setErr('');
    try {
      if (dirty) await backend.updateScenarioCheck(cid, form);
      const c = await backend.signScenarioCheck(cid, image);
      setSigning(false);
      setCheck(c); setDirty(false);
    } catch (e) { setErr(e.message); setSigning(false); }
  };
  const startSign = () => {
    if (sc.graded < sc.total) return setErr(`Grade all ${sc.total} benchmarks before signing (${sc.total - sc.graded} left).`);
    setErr(''); setSigning(true);
  };
  const redraw = async () => {
    if (!window.confirm('Replace this scenario with a different random scenario from the same category?')) return;
    try { await backend.redrawScenarioCheck(cid); await load(); } catch (e) { setErr(e.message); }
  };
  const unlock = async () => {
    if (!window.confirm('Remove the signature and unlock this checkoff for editing?')) return;
    try { await backend.unlockScenarioCheck(cid); await load(); } catch (e) { setErr(e.message); }
  };
  const remove = async () => {
    if (!window.confirm(`Delete the ${CATEGORIES[check.category].toLowerCase()} scenario checkoff "${check.scenario.t}"?`)) return;
    try { await backend.deleteScenarioCheck(cid); nav(`/s/${sid}`); } catch (e) { setErr(e.message); }
  };
  const print = () => {
    backend.logAction({ action: 'print', category: 'Exports', session_id: sid, summary: `Printed scenario checkoff: ${check.scenario.t}` });
    window.print();
  };

  return (
    <div className="page scenario-page">
      <div className="row between wrap page-head no-print">
        <Link to={`/s/${sid}`} className="small">← {check.trainee_name || 'Session'}</Link>
        <div className="toolbar">
          {editable && !graded && <IconButton icon="restore" label="Draw a different scenario" compact onClick={redraw} />}
          <IconButton icon="print" label="Print" compact onClick={print} />
          {check.locked && user.role === 'admin' && <IconButton icon="unlock" label="Unlock" compact onClick={unlock} />}
          {(!check.locked || user.role === 'admin') && <IconButton icon="trash" label="Delete" className="danger" compact onClick={remove} />}
        </div>
      </div>
      <header className="form-head">
        <img src={`${import.meta.env.BASE_URL}kfd-patch.png`} alt="" />
        <div>
          <div className="small muted">Krum Fire Department · Scenario Checkoff</div>
          <h1>{CATEGORIES[check.category]}: {check.scenario.t}</h1>
          <div className="small muted">Trainee: {check.trainee_name} · Visible to administrators and FTOs only</div>
        </div>
      </header>
      {err && <div className="alert error">{err}</div>}
      {check.locked && <div className="alert">This checkoff is signed and locked.{user.role === 'admin' ? ' Use Unlock to make changes.' : ' An administrator can unlock it.'}</div>}

      <div className="card">
        <div className="grid2">
          <label className="field"><span>Date</span><input type="date" value={form.date} disabled={!editable} onChange={(e) => set({ date: e.target.value })} /></label>
          <label className="field"><span>Evaluator (FTO)</span><input value={form.evaluator_name} disabled={!editable} onChange={(e) => set({ evaluator_name: e.target.value })} /></label>
        </div>
        <ScenarioSheet check={check} editable={editable} results={form.results} setResult={setResult} />
        <label className="field mt"><span>Evaluator comments</span><textarea rows={4} value={form.comments} disabled={!editable} onChange={(e) => set({ comments: e.target.value })} /></label>

        <h3 className="section-title">Signature</h3>
        {check.signature ? (
          <div className="sig-slot signed">
            <div className="small muted">Evaluator</div>
            <img src={check.signature.image} alt={`Signature of ${check.signature.signer_name}`} className="sig-img" />
            <div className="small">{check.signature.signer_name}{check.signature.signer_rank ? `, ${check.signature.signer_rank}` : ''}{check.signature.signer_employee_id ? ` #${check.signature.signer_employee_id}` : ''} · {fmtDateTime(check.signature.signed_at)}</div>
          </div>
        ) : (
          <div className="sig-slot no-print">
            <div className="small muted">Evaluator signature (signing locks the checkoff)</div>
            <IconButton icon="pen" label="Sign" className="small primary" onClick={startSign} />
          </div>
        )}
      </div>

      {editable && (
        <div className="savebar no-print">
          <span className="muted small">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
          <IconButton icon="save" label={saving ? 'Saving…' : 'Save'} className="primary" disabled={!dirty || saving} onClick={save} />
        </div>
      )}
      {signing && (
        <SignaturePad
          title="Evaluator signature"
          signerLine={`${user.full_name}${user.rank ? `, ${user.rank}` : ''}${user.employee_id ? ` #${user.employee_id}` : ''}`}
          onSave={sign}
          onCancel={() => setSigning(false)}
        />
      )}
    </div>
  );
}
