import { useState } from 'react';
import SignaturePad from './SignaturePad.jsx';
import { backend } from '../lib/backend.js';
import { DOC_TYPES, ROLES, requiredSigsSigned, isEmsAdmin } from '../forms/definitions.js';
import { fmtDateTime } from '../lib/util.js';
import { IconButton } from './Icon.jsx';

export function canSignSlot(slot, user, session) {
  if (!user) return false;
  if (slot.role === 'trainee') return session.trainee_id === user.id;
  if (slot.role === 'fto') return user.role === 'fto' || user.role === 'admin';
  if (slot.role === 'admin') return user.role === 'admin';
  if (slot.role === 'ems_admin') return user.role === 'admin' || isEmsAdmin(user);
  return false;
}

export default function SignatureBlock({ doc, session, user, signatures, onChange, readOnly, beforeSign }) {
  const slots = DOC_TYPES[doc.type].sigs(doc);
  const [active, setActive] = useState(null);
  const [err, setErr] = useState('');

  const sign = async (image) => {
    setErr('');
    try {
      // Save any unsaved form changes first, then add the signature.
      if (beforeSign) await beforeSign();
      const sig = await backend.addSignature({ session_id: session.id, document_id: doc.id, slot: active.key, slot_role: active.role, image });
      const all = [...signatures, sig];
      if (requiredSigsSigned(doc, all) && !doc.locked) await backend.updateDocument(doc.id, { locked: true });
      setActive(null);
      onChange();
    } catch (e) {
      setErr(e.message);
      setActive(null);
    }
  };

  const remove = async (sig) => {
    if (!window.confirm(`Remove ${sig.signer_name}'s signature? The form will be unlocked for editing.`)) return;
    try {
      await backend.removeSignature(sig.id);
      onChange();
    } catch (e) {
      setErr(e.message);
    }
  };

  // Open the signature pad right away; unsaved changes are saved when the signature is applied.
  const start = (slot) => {
    setErr('');
    setActive(slot);
  };

  return (
    <div className="sig-block">
      <h3 className="section-title">Signatures</h3>
      {err && <div className="alert error">{err}</div>}
      <div className="sig-grid">
        {slots.map((slot) => {
          const sig = signatures.find((g) => g.document_id === doc.id && g.slot === slot.key);
          return (
            <div key={slot.key} className={`sig-slot ${sig ? 'signed' : ''}`}>
              <div className="sig-label">
                {slot.label}
                {slot.optional && <span className="muted small"> (optional)</span>}
              </div>
              {sig ? (
                <>
                  <img src={sig.image} alt={`Signature of ${sig.signer_name}`} className="sig-img" />
                  <div className="sig-meta">
                    {sig.signer_name}
                    {sig.signer_rank ? `, ${sig.signer_rank}` : ''}
                    {sig.signer_employee_id ? ` · ID #${sig.signer_employee_id}` : ''}
                    <br />
                    {fmtDateTime(sig.signed_at)}
                  </div>
                  {user?.role === 'admin' && !readOnly && (
                    <button className="btn link small no-print" onClick={() => remove(sig)}>Remove signature</button>
                  )}
                </>
              ) : (
                <>
                  <div className="sig-empty">Not signed</div>
                  <div className="muted small">Signed by: {slot.role === 'trainee' ? 'the trainee' : slot.role === 'ems_admin' ? 'an EMS Administrator' : ROLES[slot.role]}</div>
                  {!readOnly && canSignSlot(slot, user, session) && (
                    <IconButton icon="pen" label="Sign" className="primary small no-print" onClick={() => start(slot)} />
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      {active && (
        <SignaturePad
          title={active.label}
          signerLine={`Signing as ${user.full_name}${user.employee_id ? ` (ID #${user.employee_id})` : ''}`}
          onSave={sign}
          onCancel={() => setActive(null)}
        />
      )}
    </div>
  );
}
