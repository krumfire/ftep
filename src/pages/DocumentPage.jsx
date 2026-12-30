import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { useSessionBundle } from '../lib/useSession.js';
import { docTitle } from '../forms/definitions.js';
import { EDITORS } from '../forms/Editors.jsx';
import { EVAL_LISTS, listPathFor } from './EvalList.jsx';
import SignatureBlock from '../components/SignatureBlock.jsx';
import { IconButton } from '../components/Icon.jsx';

export default function DocumentPage() {
  const { sid, did } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const { loading, error, session, docs, sigs, profiles, reload } = useSessionBundle(sid);
  const doc = docs.find((d) => d.id === did);
  const [data, setData] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const loadedFor = useRef(null);

  useEffect(() => {
    if (doc && loadedFor.current !== doc.id + doc.updated_at) {
      loadedFor.current = doc.id + doc.updated_at;
      setData(doc.data || {});
      setDirty(false);
    }
  }, [doc]);

  useEffect(() => {
    const h = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  if (loading || (doc && !data)) return <div className="page muted">Loading…</div>;
  if (error) return <div className="page"><div className="alert error">{error}</div></div>;
  if (!doc) return <div className="page"><div className="alert error">Form not found.</div></div>;

  const isAdmin = user.role === 'admin';
  const isStaff = user.role === 'fto' || isAdmin;
  const isTrainee = session.trainee_id === user.id;
  const open = !doc.locked || isAdmin;
  const ctx = {
    user,
    profiles,
    isTrainee,
    staffEdit: open && isStaff,
    traineeEdit: open && (isTrainee || isStaff),
    adminEdit: open && isAdmin,
  };
  const canSave = ctx.staffEdit || ctx.traineeEdit;
  const Editor = EDITORS[doc.type];

  const update = (fn) => {
    setData((d) => fn(d));
    setDirty(true);
    setMsg('');
  };

  const save = async () => {
    setErr('');
    setSaving(true);
    try {
      await backend.updateDocument(doc.id, { data });
      setDirty(false);
      setMsg('Saved');
      await reload();
    } catch (e) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  const unlock = async () => {
    await backend.updateDocument(doc.id, { locked: false });
    reload();
  };
  const del = async () => {
    if (!window.confirm('Delete this form and its signatures?')) return;
    await backend.deleteDocument(doc.id);
    nav(listPathFor(doc.type) ? `/s/${sid}/${listPathFor(doc.type)}` : `/s/${sid}`);
  };

  return (
    <div className="page doc-page">
      <div className="row between wrap no-print">
        {listPathFor(doc.type)
          ? <Link to={`/s/${sid}/${listPathFor(doc.type)}`} className="small">← {EVAL_LISTS[doc.type].title}</Link>
          : <Link to={`/s/${sid}`} className="small">← {session.trainee_name}</Link>}
        <div className="toolbar">
          <IconButton as={Link} to={`/s/${sid}/print/${doc.id}`} icon="print" label="Print" className="small" compact />
          {isAdmin && doc.locked && <IconButton icon="unlock" label="Unlock" className="small" compact onClick={unlock} />}
          {isStaff && ['run_eval', 'megacode'].includes(doc.type) && !doc.locked && (
            <IconButton icon="trash" label="Delete" className="small danger" compact onClick={del} />
          )}
        </div>
      </div>
      <div className="form-head">
        <img src={`${import.meta.env.BASE_URL}kfd-patch.png`} alt="" />
        <div>
          <div className="muted small">Krum Fire Department</div>
          <h1>{docTitle(doc)}</h1>
          <div className="muted small">Trainee: {session.trainee_name}</div>
        </div>
      </div>
      {doc.locked && (
        <div className="alert">
          This form has been signed and is locked{isAdmin ? '. As an administrator you can still edit it, or remove a signature to reopen it.' : '. An administrator can unlock it if a correction is needed.'}
        </div>
      )}
      <div className="card">
        <Editor doc={doc} data={data} setData={update} session={session} ctx={ctx} />
      </div>

      {canSave && (
        <div className="savebar no-print">
          <span className="muted small">{dirty ? 'Unsaved changes' : msg || 'All changes saved'}</span>
          {err && <span className="alert error inline">{err}</span>}
          <IconButton icon="save" label={saving ? 'Saving…' : 'Save'} className="primary" onClick={save} disabled={!dirty || saving} />
        </div>
      )}

      <div className="card mt">
        <SignatureBlock
          doc={doc}
          session={session}
          user={user}
          signatures={sigs}
          onChange={reload}
          beforeSign={async () => {
            if (dirty) await save();
          }}
        />
      </div>
    </div>
  );
}
