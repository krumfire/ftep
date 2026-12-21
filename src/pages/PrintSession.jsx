import { Link, useParams } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { useSessionBundle } from '../lib/useSession.js';
import { docTitle } from '../forms/definitions.js';
import { EDITORS } from '../forms/Editors.jsx';
import SignatureBlock from '../components/SignatureBlock.jsx';
import { fmtDateTime } from '../lib/util.js';

const ORDER = ['completion', 'workbook', 'checklist', 'airway', 'megacode', 'run_eval', 'trainee_fto_eval', 'essay'];

// Read-only, print-friendly view of one form or a whole FTEP book.
export default function PrintSession() {
  const { sid, did } = useParams();
  const { user } = useAuth();
  const { loading, error, session, docs, sigs, profiles } = useSessionBundle(sid);
  if (loading) return <div className="page muted">Loading…</div>;
  if (error) return <div className="page"><div className="alert error">{error}</div></div>;

  const list = (did ? docs.filter((d) => d.id === did) : [...docs].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type)));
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
    </div>
  );
}
