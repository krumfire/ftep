// Picks the Firebase backend when it is configured, otherwise the in-browser demo backend,
// and wraps it so every change made through the app is written to the audit trail.
import { demoBackend } from './demoBackend.js';
import { APP_VERSION } from '../version.js';
import { docTitle, DOC_TYPES, CHECKLISTS, WORKBOOK, RUN_EVAL_ITEMS, ROLES } from '../forms/definitions.js';

const configured = Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID);
const base = configured ? (await import('./firebaseBackend.js')).firebaseBackend : demoBackend;

// ---------------------------------------------------------------------------
// Audit trail
// ---------------------------------------------------------------------------
const sessionCache = new Map();
async function sessionLabel(id) {
  if (!id) return '';
  if (!sessionCache.has(id)) {
    try {
      sessionCache.set(id, (await base.getSession(id)).trainee_name || '');
    } catch {
      sessionCache.set(id, '');
    }
  }
  return sessionCache.get(id);
}
async function profileById(id) {
  try {
    return (await base.listProfiles()).find((p) => p.id === id) || null;
  } catch {
    return null;
  }
}
const short = (v) => {
  if (v === null || v === undefined || v === '') return '(blank)';
  if (typeof v === 'object') {
    if (v.result || v.stamp) return [v.result, v.stamp ? `initialed by ${v.stamp.name}` : null, v.date].filter(Boolean).join(', ');
    if ('rating' in v) return `rating ${v.rating ?? '-'}${v.comment ? `, "${v.comment}"` : ''}`;
    return JSON.stringify(v).slice(0, 80);
  }
  const s = String(v);
  return s.length > 80 ? `${s.slice(0, 77)}...` : s;
};

// Human-readable list of what changed in a form's data.
function describeChanges(doc, before = {}, after = {}) {
  const out = [];
  const keys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  for (const k of keys) {
    const a = before?.[k];
    const b = after?.[k];
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    const nestedMap = a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b);
    if (nestedMap && ['tasks', 'items', 'scores', 'ratings', 'answers', 'criteria', 'narratives', 'division', 'types'].includes(k)) {
      for (const sub of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (JSON.stringify(a[sub]) === JSON.stringify(b[sub])) continue;
        let label = `${k} ${sub}`;
        if (doc.type === 'checklist' && k === 'tasks') label = CHECKLISTS.find((c) => c.key === doc.key)?.tasks[sub] || label;
        if (doc.type === 'workbook' && k === 'items') {
          const [m, i] = sub.split('.').map(Number);
          label = WORKBOOK[m]?.items[i]?.text || label;
        }
        if (k === 'scores') label = RUN_EVAL_ITEMS.find((i) => i.key === sub)?.title || label;
        out.push(`${label}: ${short(a[sub])} → ${short(b[sub])}`);
      }
    } else if (k === 'rows' && Array.isArray(b)) {
      const n = (a || []).length;
      out.push(n === b.length ? 'Airway log rows edited' : `Airway log: ${n} → ${b.length} attempts`);
    } else if (k === 'file') {
      out.push(`Essay file: ${b?.name || '(removed)'}`);
    } else {
      out.push(`${k.replace(/_/g, ' ')}: ${short(a)} → ${short(b)}`);
    }
  }
  return out;
}

async function record(entry, actor) {
  try {
    const u = actor || (await base.getUser());
    if (!u) return;
    await base.writeAudit({
      actor_name: u.full_name || '',
      actor_email: u.email || '',
      actor_role: u.role || '',
      session_id: null,
      trainee_name: entry.session_id ? await sessionLabel(entry.session_id) : '',
      target_id: null,
      details: '',
      app_version: APP_VERSION,
      ...entry,
    });
  } catch (e) {
    console.warn('audit', e);
  }
}

// For each audited method: optional `pre` (runs first, its result is passed on as ctx) and
// `log` (returns the audit entry once the call has succeeded).
const AUDIT = {
  signUp: { log: ([f], r) => ({ action: 'account.registered', category: 'Account', summary: `Registered a new account (${f.email})${r?.pending ? ', waiting for approval' : ''}` }) },
  approveUser: { pre: ([id]) => profileById(id), log: ([id], r, p) => ({ action: 'user.approved', category: 'Users', target_id: id, summary: `Approved the account of ${p?.full_name || id} (${p?.email || ''})` }) },
  denyUser: { pre: ([id]) => profileById(id), log: ([id], r, p) => ({ action: 'user.denied', category: 'Users', target_id: id, summary: `Denied the account request of ${p?.full_name || id} (${p?.email || ''})` }) },
  signIn: { log: () => ({ action: 'auth.sign_in', category: 'Sign-in', summary: 'Signed in' }) },
  createUser: {
    log: ([f], r) => ({
      action: 'user.created', category: 'Users', target_id: r?.id,
      summary: `Created user ${f.full_name} (${f.email}) as ${ROLES[f.role] || f.role}`,
      details: f.sendReset ? 'Password setup email sent' : 'Temporary password set by admin',
    }),
  },
  updateProfile: {
    pre: ([id]) => profileById(id),
    log: ([id, patch], r, before) => {
      const name = before?.full_name || r?.full_name || id;
      if ('role' in patch && patch.role !== before?.role) {
        return { action: 'user.role_changed', category: 'Users', target_id: id, summary: `Changed role of ${name}: ${ROLES[before?.role] || before?.role} → ${ROLES[patch.role] || patch.role}` };
      }
      if ('ems_admin' in patch && Object.keys(patch).length === 1) {
        return { action: 'user.ems_admin', category: 'Users', target_id: id, summary: `${patch.ems_admin ? 'Made' : 'Removed'} ${name} ${patch.ems_admin ? 'an' : 'as'} EMS administrator` };
      }
      if ('can_create_sessions' in patch && Object.keys(patch).length === 1) {
        return { action: 'user.session_permission', category: 'Users', target_id: id, summary: `${patch.can_create_sessions ? 'Allowed' : 'Blocked'} ${name} ${patch.can_create_sessions ? 'to start' : 'from starting'} new FTEP sessions` };
      }
      const changes = Object.keys(patch).filter((k) => before?.[k] !== patch[k]).map((k) => `${k.replace(/_/g, ' ')}: ${short(before?.[k])} → ${short(patch[k])}`);
      if (!changes.length) return null;
      return { action: 'user.profile_updated', category: 'Users', target_id: id, summary: `Updated profile of ${name}`, details: changes.join('; ') };
    },
  },
  deleteUser: { pre: ([id]) => profileById(id), log: ([id], r, p) => ({ action: 'user.deleted', category: 'Users', target_id: id, summary: `Deleted user ${p?.full_name || id} (${p?.email || ''})` }) },
  resendWelcome: { log: ([id], p) => ({ action: 'user.welcome_resent', category: 'Users', target_id: id, summary: `Re-sent new account email to ${p?.full_name || id} (${p?.email || ''})`, details: 'Includes a link to set a new password' }) },
  restoreUser: { pre: ([id]) => profileById(id), log: ([id], r, p) => ({ action: 'user.restored', category: 'Users', target_id: id, summary: `Restored user ${p?.full_name || id}` }) },

  createSession: {
    log: ([data], r) => ({
      action: 'session.created', category: 'Sessions', session_id: r.id, target_id: r.id,
      summary: `Started FTEP session for ${data.trainee_name}`,
      details: `FTO(s): ${[data.fto1_name, data.fto2_name].filter(Boolean).join(', ') || '-'}; started ${data.start_date || '-'}`,
    }),
  },
  updateSession: {
    pre: ([id]) => base.getSession(id).catch(() => null),
    log: ([id, patch], r, before) => {
      if (Object.keys(patch).length === 1 && 'status' in patch) {
        return { action: 'session.status', category: 'Sessions', session_id: id, target_id: id, summary: `Changed session status: ${before?.status} → ${patch.status}` };
      }
      const skip = ['updated_at', 'id', 'created_at', 'created_by', 'trainee_id', 'fto1_id', 'fto2_id'];
      const changes = Object.keys(patch).filter((k) => !skip.includes(k) && before?.[k] !== patch[k]).map((k) => `${k.replace(/_/g, ' ')}: ${short(before?.[k])} → ${short(patch[k])}`);
      if (!changes.length) return null;
      return { action: 'session.updated', category: 'Sessions', session_id: id, target_id: id, summary: 'Edited session details', details: changes.join('; ') };
    },
  },
  deleteSession: {
    pre: async ([id]) => ({ name: await sessionLabel(id) }),
    log: ([id], r, ctx) => ({ action: 'session.deleted', category: 'Sessions', target_id: id, trainee_name: ctx.name, summary: `Deleted the FTEP session for ${ctx.name} with all its forms and signatures` }),
  },

  createDocument: {
    log: ([sid], doc) => ({ action: 'form.created', category: 'Forms', session_id: sid, target_id: doc.id, summary: `Created ${docTitle(doc)}` }),
  },
  remindEmsAdmins: {
    log: (_, r) => r?.waiting ? { action: 'ems.reminder', category: 'Notifications', summary: `Reminded ${r.admins} EMS administrator(s) of ${r.waiting} run evaluation(s) waiting for signature` } : null,
  },
  updateDocument: {
    pre: ([id]) => base.getDocument(id).catch(() => null),
    log: ([id, patch], r, before) => {
      const doc = before || r;
      const title = doc ? docTitle(doc) : 'form';
      const sid = doc?.session_id;
      if ('locked' in patch && !('data' in patch)) {
        return patch.locked
          ? { action: 'form.locked', category: 'Forms', session_id: sid, target_id: id, summary: `${title} locked (all required signatures complete)` }
          : { action: 'form.unlocked', category: 'Forms', session_id: sid, target_id: id, summary: `Unlocked ${title}` };
      }
      const changes = describeChanges(doc || {}, before?.data, patch.data);
      if (!changes.length) return null;
      return {
        action: 'form.edited', category: 'Forms', session_id: sid, target_id: id,
        summary: `Edited ${title} (${changes.length} change${changes.length === 1 ? '' : 's'})`,
        details: changes.slice(0, 40).join('\n') + (changes.length > 40 ? `\n...and ${changes.length - 40} more` : ''),
      };
    },
  },
  deleteDocument: {
    pre: ([id]) => base.getDocument(id).catch(() => null),
    log: ([id], r, doc) => ({ action: 'form.deleted', category: 'Forms', session_id: doc?.session_id, target_id: id, summary: `Deleted ${doc ? docTitle(doc) : 'a form'}` }),
  },
  addSignature: {
    pre: ([a]) => base.getDocument(a.document_id).catch(() => null),
    log: ([a], r, doc) => {
      const slot = doc ? DOC_TYPES[doc.type].sigs(doc).find((x) => x.key === a.slot) : null;
      return { action: 'signature.added', category: 'Signatures', session_id: a.session_id, target_id: a.document_id, summary: `Signed "${slot?.label || a.slot}" on ${doc ? docTitle(doc) : 'a form'}` };
    },
  },
  removeSignature: {
    pre: async ([id]) => {
      const sig = (await base.listAllSignatures().catch(() => [])).find((g) => g.id === id);
      const doc = sig ? await base.getDocument(sig.document_id).catch(() => null) : null;
      return { sig, doc };
    },
    log: ([id], r, { sig, doc }) => ({
      action: 'signature.removed', category: 'Signatures', session_id: sig?.session_id, target_id: sig?.document_id,
      summary: `Removed ${sig?.signer_name || 'a'}'s signature (${sig?.slot || ''}) from ${doc ? docTitle(doc) : 'a form'}; form unlocked`,
    }),
  },
  addScenarioChecks: {
    log: ([sid], r) => ({ action: 'scenario.added', category: 'Scenarios', session_id: sid, summary: `Added scenario checkoffs: ${(r || []).map((c) => `${c.scenario?.id} ${c.scenario?.t}`).join('; ')}` }),
  },
  redrawScenarioCheck: {
    pre: ([id]) => base.getScenarioCheck(id).catch(() => null),
    log: ([id], r, before) => ({ action: 'scenario.redrawn', category: 'Scenarios', session_id: r?.session_id, target_id: id, summary: `Redrew ${r?.category} scenario: ${before?.scenario?.t || ''} → ${r?.scenario?.t || ''}` }),
  },
  updateScenarioCheck: {
    pre: ([id]) => base.getScenarioCheck(id).catch(() => null),
    log: ([id, patch], r, before) => {
      const changes = [];
      if (patch.results) {
        for (const b of r?.benchmarks || []) {
          const was = before?.results?.[b.id] || 'blank';
          const now = patch.results[b.id] || 'blank';
          if (was !== now) changes.push(`${b.text.slice(0, 60)}: ${was} → ${now}`);
        }
      }
      for (const k of ['comments', 'date', 'evaluator_name']) if (k in patch && (before?.[k] || '') !== (patch[k] || '')) changes.push(`${k.replace('_', ' ')} changed`);
      if (!changes.length) return null;
      return { action: 'scenario.graded', category: 'Scenarios', session_id: r?.session_id, target_id: id, summary: `Updated scenario checkoff: ${r?.scenario?.t || id}`, details: changes.join('; ') };
    },
  },
  signScenarioCheck: { log: ([id], r) => ({ action: 'scenario.signed', category: 'Scenarios', session_id: r?.session_id, target_id: id, summary: `Signed and locked scenario checkoff: ${r?.scenario?.t || id}` }) },
  unlockScenarioCheck: { log: ([id], r) => ({ action: 'scenario.unlocked', category: 'Scenarios', session_id: r?.session_id, target_id: id, summary: `Unlocked scenario checkoff (signature removed): ${r?.scenario?.t || id}` }) },
  deleteScenarioCheck: {
    pre: ([id]) => base.getScenarioCheck(id).catch(() => null),
    log: ([id], r, before) => ({ action: 'scenario.deleted', category: 'Scenarios', session_id: before?.session_id, target_id: id, summary: `Deleted scenario checkoff: ${before?.scenario?.t || id}` }),
  },
  addLibraryItem: {
    log: ([f], r) => ({ action: 'library.added', category: 'Documents', target_id: r?.id, summary: `Added document "${f.title}"${f.file ? ` (${f.file.name})` : ' (link)'}`, details: `Category: ${r?.category || ''}` }),
  },
  updateLibraryItem: {
    pre: ([id]) => base.listLibrary().then((l) => l.find((x) => x.id === id)).catch(() => null),
    log: ([id, patch], r, before) => {
      const changes = Object.keys(patch).filter((k) => (before?.[k] || '') !== (patch[k] || '')).map((k) => `${k}: ${short(before?.[k])} → ${short(patch[k])}`);
      return { action: 'library.updated', category: 'Documents', target_id: id, summary: `Updated document "${r?.title || before?.title || id}"`, details: changes.join('; ') };
    },
  },
  deleteLibraryItem: {
    pre: ([id]) => base.listLibrary().then((l) => l.find((x) => x.id === id)).catch(() => null),
    log: ([id], r, before) => ({ action: 'library.deleted', category: 'Documents', target_id: id, summary: `Deleted document "${before?.title || id}"` }),
  },
  uploadFile: {
    log: ([sid, file]) => ({ action: 'file.uploaded', category: 'Files', session_id: sid, summary: `Uploaded file "${file.name}"` }),
  },
};

const wrapped = { ...base };
for (const [name, spec] of Object.entries(AUDIT)) {
  if (typeof base[name] !== 'function') continue;
  wrapped[name] = async (...args) => {
    let ctx;
    if (spec.pre) {
      try {
        ctx = await spec.pre(args);
      } catch {
        ctx = null;
      }
    }
    const result = await base[name](...args);
    try {
      const entry = spec.log(args, result, ctx);
      if (entry) record(entry);
    } catch (e) {
      console.warn('audit', name, e);
    }
    return result;
  };
}
// Sign-out is logged before the session ends.
wrapped.signOut = async (...args) => {
  await record({ action: 'auth.sign_out', category: 'Sign-in', summary: 'Signed out' });
  return base.signOut(...args);
};
// For actions that don't change data but should be on record (exports, printing).
wrapped.logAction = (entry) => record(entry);

export const backend = wrapped;
