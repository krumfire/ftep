import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { useSessionBundle } from '../lib/useSession.js';
import { docTitle } from '../forms/definitions.js';
import { EDITORS } from '../forms/Editors.jsx';
import SignatureBlock from '../components/SignatureBlock.jsx';
import { fmtDateTime, sortDocs } from '../lib/util.js';
import { ScenarioSheet } from './ScenarioPage.jsx';
import { CATEGORIES } from '../scenarios/benchmarks.js';


// Read-only, print-friendly view of one form or a whole FTEP book.
export default function PrintSession() {
  const { sid, did } = useParams();
  const { user } = useAuth();
  const { loading, error, session, docs, sigs, profiles } = useSessionBundle(sid);
  const staff = user.role === 'fto' || user.role === 'admin';
  // Scenario checkoffs print with the full book for administrators and FTOs only.
  const [checks, setChecks] = useState([]);
  useEffect(() => { if (staff && !did) backend.listScenarioChecks(sid).then(setChecks).catch(() => {}); }, [sid, did, staff]);
  if (loading) return <div className="page muted">Loading…</div>;
  if (error) return <div className="page"><div className="alert error">{error}</div></div>;

  const list = did ? docs.filter((d) => d.id === did) : sortDocs(docs);
  const ctx = { user, profiles, isTrainee: false, staffEdit: false, traineeEdit: false, adminEdit: false };

  return (
    <div className="print-view">
      <div className="row between no-print print-toolbar">
        <Link to={did ? `/s/${sid}/d/${did}` : `/s/${sid}`}>← Back</Link>
        <span className="muted small">Tip: choose “Save as PDF” in the print dialog to export a PDF.</span>
        <button
          className="btn primary"
          onClick={() => {
            backend.logAction({ action: 'print', category: 'Exports', session_id: sid, summary: did ? `Printed ${list[0] ? docTitle(list[0]) : 'a form'}` : 'Printed the full FTEP book' });
            window.print();
          }}
        >
          Print
        </button>
      </div>
      {list.map((doc) => {
        const Editor = EDITORS[doc.type];
        return (
          <article key={doc.id} className="print-page">
            <header className="print-head">
              <img src={`${import.meta.env.BASE_URL}kfd-patch.png`} alt="" />
              <div>
                <div className="small">Krum Fire Department</div>
                <h2>{docTitle(doc)}</h2>
                <div className="small">Trainee: {session.trainee_name} · {session.level}</div>
              </div>
            </header>
            <div className="readonly">
              <Editor doc={doc} data={doc.data || {}} setData={() => {}} session={session} ctx={ctx} />
            </div>
            <SignatureBlock doc={doc} session={session} user={user} signatures={sigs} onChange={() => {}} readOnly />
            <footer className="print-foot small">
              Printed {fmtDateTime(new Date().toISOString())} · Last updated {fmtDateTime(doc.updated_at)} {doc.locked ? '· Locked' : ''}
            </footer>
          </article>
        );
      })}
      {checks.map((c) => (
        <article key={c.id} className="print-page">
          <header className="print-head">
            <img src={`${import.meta.env.BASE_URL}kfd-patch.png`} alt="" />
            <div>
              <div className="small">Krum Fire Department · Scenario Checkoff</div>
              <h2>{CATEGORIES[c.category]}: {c.scenario?.t}</h2>
              <div className="small">Trainee: {session.trainee_name} · Date {c.date || '—'} · Evaluator {c.evaluator_name || '—'}</div>
            </div>
          </header>
          <ScenarioSheet check={c} editable={false} results={c.results || {}} setResult={() => {}} />
          {c.comments && <p><b>Evaluator comments:</b> {c.comments}</p>}
          {c.signature && (
            <div className="sig-slot signed">
              <img src={c.signature.image} alt="" className="sig-img" />
              <div className="small">{c.signature.signer_name}{c.signature.signer_employee_id ? ` #${c.signature.signer_employee_id}` : ''} · {fmtDateTime(c.signature.signed_at)}</div>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
