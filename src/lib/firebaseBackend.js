// Firebase backend: Firebase Authentication (email/password) + Cloud Firestore.
// Files (essays) are uploaded to Cloudinary (see cloudinary.js).
// Access rules are enforced server-side by firestore.rules.
import { centralDay } from './util.js';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth, connectAuthEmulator, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut as fbSignOut, sendPasswordResetEmail,
} from 'firebase/auth';
import {
  initializeFirestore, connectFirestoreEmulator, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, writeBatch, serverTimestamp, orderBy, limit as qLimit, startAfter,
} from 'firebase/firestore';
import { initialDocuments, docTitle, awaitingEmsReview, isEmsAdmin } from '../forms/definitions.js';
import { uploadToCloudinary } from './cloudinary.js';
import { drawScenarios } from '../scenarios/index.js';
import { sendEmails, sendPasswordEmail, requestPasswordReset, welcomeMessages, sessionMessages, firstLoginMessages, approvalRequestMessages, approvedMessages, runEvalSavedMessages, sendPush, appUrl, emsReadyMessages, emsReminderMessages } from './notify.js';
import * as push from './push.js';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  // Needed for push notifications; the sender ID is the second part of the app ID (1:SENDER:web:...).
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || String(import.meta.env.VITE_FIREBASE_APP_ID || '').split(':')[1],
};
const app = initializeApp(config);
const auth = getAuth(app);
const fs = initializeFirestore(app, { ignoreUndefinedProperties: true });
// Local testing against the Firebase emulators (never set in production builds).
if (import.meta.env.VITE_FIREBASE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
}

const nowIso = () => new Date().toISOString();
const withId = (snap) => ({ id: snap.id, ...snap.data() });

let profileCache = null;
let ready = new Promise((res) => {
  const off = onAuthStateChanged(auth, () => {
    off();
    res();
  });
});

async function loadProfile(user) {
  if (!user) return null;
  const snap = await getDoc(doc(fs, 'profiles', user.uid));
  return snap.exists() ? withId(snap) : null;
}
async function me() {
  await ready;
  if (!auth.currentUser) return null;
  if (!profileCache || profileCache.id !== auth.currentUser.uid) profileCache = await loadProfile(auth.currentUser);
  if (profileCache?.disabled) {
    profileCache = null;
    await fbSignOut(auth);
    return null;
  }
  return profileCache;
}
async function requireUser() {
  const u = await me();
  if (!u) throw new Error('Not signed in');
  return u;
}
const isStaff = (u) => u && (u.role === 'fto' || u.role === 'admin');

async function notifyEmsIfReady(session, documentId, actor) {
  const d = withId(await getDoc(doc(fs, 'documents', documentId)));
  if (d.type !== 'run_eval') return;
  const sigs = (await getDocs(query(collection(fs, 'signatures'), where('document_id', '==', documentId),
    ...(isStaff(actor) ? [] : [where('trainee_id', '==', actor.id)])))).docs.map(withId);
  if (!awaitingEmsReview(d, sigs)) return;
  const admins = (await getDocs(query(collection(fs, 'profiles'), where('ems_admin', '==', true)))).docs.map(withId).filter(isEmsAdmin);
  if (!admins.length) return;
  const title = docTitle(d);
  const url = appUrl(`/s/${session.id}/d/${documentId}`);
  const fto = sigs.find((g) => g.slot === 'preceptor')?.signer_name;
  const getToken = () => auth.currentUser.getIdToken();
  await sendMail(emsReadyMessages(admins, { trainee: session.trainee_name, runTitle: title, fto, url }));
  await Promise.all(admins.map((a) => sendPush({
    uid: a.id, title: 'Run evaluation ready for your signature',
    body: `${session.trainee_name}: ${title} is signed by the FTO and trainee.`, url,
  }, getToken)));
}

// ---- email (Google Apps Script, see notify.js) ----
const sendMail = (messages) => sendEmails(messages, () => auth.currentUser.getIdToken());

// Welcome email with the set-password link inside it, sent by the department Gmail. If that
// isn't possible, Firebase sends its reset email and the welcome email says to look for it.
async function sendWelcomeWithLink(profile, firebaseReset) {
  const [msg] = welcomeMessages(profile, { emailedReset: 'link' });
  if (await sendPasswordEmail(msg, () => auth.currentUser.getIdToken())) return;
  await firebaseReset(profile.email);
  await sendMail(welcomeMessages(profile, { emailedReset: true }));
}
// Active administrators and FTOs (who can approve new accounts).
async function listApprovers() {
  return (await getDocs(query(collection(fs, 'profiles'), where('role', 'in', ['admin', 'fto'])))).docs.map(withId)
    .filter((p) => !p.disabled && (p.status || 'active') === 'active');
}
async function listAdmins() {
  return (await getDocs(query(collection(fs, 'profiles'), where('role', '==', 'admin')))).docs.map(withId).filter((p) => !p.disabled);
}

function friendly(err) {
  const map = {
    'auth/email-already-in-use': 'An account with that email already exists.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/wrong-password': 'Invalid email or password.',
    'auth/user-not-found': 'Invalid email or password.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-email': 'That email address is not valid.',
    'permission-denied': 'You do not have permission to do that.',
  };
  return new Error(map[err.code] || err.message);
}
const wrap = (fn) => async (...args) => {
  try {
    return await fn(...args);
  } catch (e) {
    throw friendly(e);
  }
};

async function visibleSessions(u) {
  const col = collection(fs, 'sessions');
  const q = isStaff(u) ? col : query(col, where('trainee_id', '==', u.id));
  return (await getDocs(q)).docs.map(withId);
}

export const firebaseBackend = {
  mode: 'firebase',

  // ---- auth ----
  getUser: me,
  onAuthChange(fn) {
    return onAuthStateChanged(auth, () => {
      profileCache = null;
      fn();
    });
  },
  signUp: wrap(async ({ email, password, full_name, rank, employee_id }) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    // Online sign-ups are trainees waiting for approval by an administrator or FTO.
    // (Look up who to notify before the profile exists: once it does, a pending user can't read other profiles.)
    const approvers = await listApprovers().catch(() => []);
    const profile = {
      email: email.trim().toLowerCase(), full_name, rank: rank || '', employee_id: employee_id || '', role: 'trainee',
      status: 'pending', created_at: nowIso(), first_login_at: nowIso(),
    };
    await setDoc(doc(fs, 'profiles', cred.user.uid), profile);
    profileCache = null;
    await sendMail([...welcomeMessages(profile, { selfRegistered: true }), ...approvalRequestMessages(profile, approvers)]);
    return { needsConfirmation: false, pending: true };
  }),
  signIn: wrap(async ({ email, password }) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    profileCache = null;
    // Accounts created by an administrator carry first_login_at: null until they first sign in.
    const p = await loadProfile(cred.user);
    if (p?.disabled) {
      await fbSignOut(auth);
      throw new Error('This account has been deleted. Contact an administrator.');
    }
    if (p && p.first_login_at === null) {
      await updateDoc(doc(fs, 'profiles', p.id), { first_login_at: nowIso() });
      const admins = await listAdmins().catch(() => []);
      await sendMail(firstLoginMessages(p, admins, { selfRegistered: false }));
    }
  }),
  signOut: wrap(async () => {
    profileCache = null;
    await fbSignOut(auth);
  }),
  // The department Gmail sends the reset link (so it shows in its Sent folder); if the email
  // script isn't set up or fails, Firebase sends its own reset email instead.
  resetPassword: wrap(async (email) => {
    if (await requestPasswordReset(email.trim())) return;
    await sendPasswordResetEmail(auth, email.trim());
  }),

  // Admin creates an account for someone else. A temporary second Firebase app is used
  // so the administrator stays signed in as themselves.
  createUser: wrap(async ({ email, password, full_name, rank, employee_id, role, sendReset }) => {
    const u = await requireUser();
    if (u.role !== 'admin') throw new Error('Only administrators can create users.');
    const tmp = initializeApp(config, `create-user-${Date.now()}`);
    try {
      const tmpAuth = getAuth(tmp);
      if (import.meta.env.VITE_FIREBASE_EMULATOR) connectAuthEmulator(tmpAuth, 'http://127.0.0.1:9099', { disableWarnings: true });
      const cred = await createUserWithEmailAndPassword(tmpAuth, email.trim(), password);
      const profile = {
        email: email.trim().toLowerCase(), full_name, rank: rank || '', employee_id: employee_id || '', role: role || 'trainee',
        created_at: nowIso(), created_by: u.id, first_login_at: null,
      };
      await setDoc(doc(fs, 'profiles', cred.user.uid), profile);
      if (sendReset) await sendWelcomeWithLink(profile, (m) => sendPasswordResetEmail(tmpAuth, m));
      else await sendMail(welcomeMessages(profile, { emailedReset: false }));
      await fbSignOut(tmpAuth);
      return { id: cred.user.uid };
    } finally {
      await deleteApp(tmp);
    }
  }),

  // "Deleting" a user disables their profile: they can no longer sign in or see anything,
  // and they're hidden from the app. Their past signatures and records stay intact.
  // (The login itself can be removed in the Firebase console > Authentication.)
  deleteUser: wrap(async (id) => {
    const u = await requireUser();
    if (u.role !== 'admin') throw new Error('Only administrators can delete users.');
    if (id === u.id) throw new Error('You cannot delete your own account.');
    await updateDoc(doc(fs, 'profiles', id), { disabled: true, deleted_at: nowIso(), deleted_by: u.id });
  }),
  restoreUser: wrap(async (id) => {
    await updateDoc(doc(fs, 'profiles', id), { disabled: false, deleted_at: null, deleted_by: null });
  }),

  // Re-sends the new-account email, with a link to set a new password.
  // ---- approving online sign-ups (administrators and FTOs) ----
  listPendingUsers: wrap(async () => {
    const u = await requireUser();
    if (!isStaff(u)) return [];
    return (await getDocs(query(collection(fs, 'profiles'), where('status', '==', 'pending')))).docs.map(withId)
      .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
  }),
  approveUser: wrap(async (id) => {
    const u = await requireUser();
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can approve accounts.');
    await updateDoc(doc(fs, 'profiles', id), { status: 'active', approved_by: u.id, approved_at: nowIso() });
    const p = withId(await getDoc(doc(fs, 'profiles', id)));
    await sendMail(approvedMessages(p, u));
    return p;
  }),
  denyUser: wrap(async (id) => {
    const u = await requireUser();
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can deny accounts.');
    await updateDoc(doc(fs, 'profiles', id), { status: 'denied', approved_by: u.id, approved_at: nowIso() });
    return withId(await getDoc(doc(fs, 'profiles', id)));
  }),

  resendWelcome: wrap(async (id) => {
    const u = await requireUser();
    if (u.role !== 'admin') throw new Error('Only administrators can send account emails.');
    const p = withId(await getDoc(doc(fs, 'profiles', id)));
    await sendWelcomeWithLink(p, (m) => sendPasswordResetEmail(auth, m));
    return p;
  }),

  // ---- audit trail ----
  writeAudit: async (entry) => {
    const u = auth.currentUser;
    if (!u) return;
    try {
      await addDoc(collection(fs, 'audit'), { ...entry, actor_id: u.uid, at: nowIso(), server_time: serverTimestamp() });
    } catch (e) {
      console.warn('Audit entry not saved', e);
    }
  },
  listAudit: wrap(async ({ limit = 500, afterAt } = {}) => {
    const clauses = [orderBy('at', 'desc'), qLimit(limit)];
    if (afterAt) clauses.splice(1, 0, startAfter(afterAt));
    return (await getDocs(query(collection(fs, 'audit'), ...clauses))).docs.map(withId);
  }),

  // ---- profiles ----
  listProfiles: wrap(async () => {
    await requireUser();
    const list = (await getDocs(collection(fs, 'profiles'))).docs.map(withId);
    return list.sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''));
  }),
  updateProfile: wrap(async (id, patch) => {
    await requireUser();
    await updateDoc(doc(fs, 'profiles', id), patch);
    profileCache = null;
    return withId(await getDoc(doc(fs, 'profiles', id)));
  }),

  // ---- sessions ----
  listSessions: wrap(async () => {
    const u = await requireUser();
    return (await visibleSessions(u)).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  }),
  getSession: wrap(async (id) => {
    await requireUser();
    const snap = await getDoc(doc(fs, 'sessions', id));
    if (!snap.exists()) throw new Error('Session not found');
    return withId(snap);
  }),
  createSession: wrap(async (data) => {
    const u = await requireUser();
    const ref = doc(collection(fs, 'sessions'));
    const s = { status: 'active', ...data, created_by: u.id, created_at: nowIso(), updated_at: nowIso() };
    const batch = writeBatch(fs);
    batch.set(ref, s);
    for (const d of initialDocuments()) {
      batch.set(doc(collection(fs, 'documents')), {
        session_id: ref.id, trainee_id: data.trainee_id, locked: false, ...d, created_by: u.id, created_at: nowIso(), updated_at: nowIso(),
      });
    }
    await batch.commit();
    const created = { id: ref.id, ...s };
    const profiles = (await getDocs(collection(fs, 'profiles'))).docs.map(withId);
    await sendMail(sessionMessages(created, null, profiles, u).filter((m) => m.to[0] !== u.email));
    return created;
  }),
  updateSession: wrap(async (id, patch) => {
    const u = await requireUser();
    const before = withId(await getDoc(doc(fs, 'sessions', id)));
    await updateDoc(doc(fs, 'sessions', id), { ...patch, updated_at: nowIso() });
    if (['trainee_id', 'fto1_id', 'fto2_id'].some((k) => k in patch && patch[k] !== before[k])) {
      const profiles = (await getDocs(collection(fs, 'profiles'))).docs.map(withId);
      await sendMail(sessionMessages({ ...before, ...patch, id }, before, profiles, u).filter((m) => m.to[0] !== u.email));
    }
    // keep trainee_id denormalized on child records so rules can check it
    if ('trainee_id' in patch) {
      const docs = await getDocs(query(collection(fs, 'documents'), where('session_id', '==', id)));
      const batch = writeBatch(fs);
      docs.forEach((d) => batch.update(d.ref, { trainee_id: patch.trainee_id }));
      const checks = await getDocs(query(collection(fs, 'scenario_checks'), where('session_id', '==', id)));
      checks.forEach((d) => batch.update(d.ref, { trainee_id: patch.trainee_id, trainee_name: patch.trainee_name || '' }));
      await batch.commit();
    }
    return withId(await getDoc(doc(fs, 'sessions', id)));
  }),
  deleteSession: wrap(async (id) => {
    const batch = writeBatch(fs);
    for (const c of ['documents', 'signatures', 'scenario_checks']) {
      const snaps = await getDocs(query(collection(fs, c), where('session_id', '==', id)));
      snaps.forEach((d) => batch.delete(d.ref));
    }
    batch.delete(doc(fs, 'sessions', id));
    await batch.commit();
  }),

  // ---- documents ----
  listDocuments: wrap(async (sessionId) => {
    const u = await requireUser();
    const clauses = [where('session_id', '==', sessionId)];
    if (!isStaff(u)) clauses.push(where('trainee_id', '==', u.id));
    const list = (await getDocs(query(collection(fs, 'documents'), ...clauses))).docs.map(withId);
    return list.sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
  }),
  listAllDocuments: wrap(async () => {
    const u = await requireUser();
    const col = collection(fs, 'documents');
    return (await getDocs(isStaff(u) ? col : query(col, where('trainee_id', '==', u.id)))).docs.map(withId);
  }),
  getDocument: wrap(async (id) => {
    const snap = await getDoc(doc(fs, 'documents', id));
    return snap.exists() ? withId(snap) : null;
  }),
  createDocument: wrap(async (sessionId, type, key, data) => {

    const u = await requireUser();
    const s = withId(await getDoc(doc(fs, 'sessions', sessionId)));
    const d = { session_id: sessionId, trainee_id: s.trainee_id, type, key, data, locked: false, created_by: u.id, created_at: nowIso(), updated_at: nowIso() };
    const ref = await addDoc(collection(fs, 'documents'), d);
    return { id: ref.id, ...d };
  }),
  updateDocument: wrap(async (id, patch) => {
    const u = await requireUser();
    // The first time an FTO or administrator saves a run evaluation, tell the trainee right away
    // by email and push notification. Later saves and signing the same evaluation don't repeat it.
    let notifyRun = null;
    if ('data' in patch && isStaff(u)) {
      const before = (await getDoc(doc(fs, 'documents', id))).data();
      if (before?.type === 'run_eval' && before.trainee_id !== u.id && !before.trainee_notified_at) notifyRun = before;
    }
    await updateDoc(doc(fs, 'documents', id), { ...patch, updated_at: nowIso(), updated_by: u.id, ...(notifyRun ? { trainee_notified_at: nowIso() } : {}) });
    const saved = withId(await getDoc(doc(fs, 'documents', id)));
    if (notifyRun) {
      // Sent in the background so saving (and signing) isn't held up waiting on email/push.
      (async () => {
        try {
          const trainee = withId(await getDoc(doc(fs, 'profiles', notifyRun.trainee_id)));
          const title = docTitle(saved);
          const url = appUrl(`/s/${saved.session_id}/d/${id}`);
          const getToken = () => auth.currentUser.getIdToken();
          await Promise.all([
            sendMail(runEvalSavedMessages(trainee, title, url, u)),
            sendPush({ uid: notifyRun.trainee_id, title: 'Run evaluation saved', body: `${u.full_name} saved ${title}. Tap to review it.`, url }, getToken),
          ]);
        } catch (e) {
          console.warn('Run evaluation notification failed', e);
        }
      })();
    }
    return saved;
  }),

  // ---- EMS administrator review of run evaluations ----
  emsWaiting: wrap(async () => {
    const u = await requireUser();
    if (!isStaff(u)) return [];
    const [docs, sigs, sessions] = await Promise.all([
      getDocs(query(collection(fs, 'documents'), where('type', '==', 'run_eval'))),
      getDocs(query(collection(fs, 'signatures'), where('slot', 'in', ['trainee', 'preceptor', 'ems_admin']))),
      getDocs(collection(fs, 'sessions')),
    ]);
    const allSigs = sigs.docs.map(withId);
    const byId = Object.fromEntries(sessions.docs.map((d) => [d.id, withId(d)]));
    return docs.docs.map(withId).filter((d) => awaitingEmsReview(d, allSigs) && byId[d.session_id])
      .map((d) => ({ doc: d, session: byId[d.session_id] }))
      .sort((a, b) => (a.doc.data?.date || '').localeCompare(b.doc.data?.date || ''));
  }),
  // Admin button: email + push every EMS administrator the list of run evaluations waiting on them.
  remindEmsAdmins: wrap(async () => {
    const u = await requireUser();
    if (u.role !== 'admin') throw new Error('Only administrators can send reminders.');
    const waiting = await firebaseBackend.emsWaiting();
    const admins = (await getDocs(query(collection(fs, 'profiles'), where('ems_admin', '==', true)))).docs.map(withId).filter(isEmsAdmin);
    if (!admins.length) throw new Error('No EMS administrators are assigned. Mark one on Admin > Users.');
    if (!waiting.length) return { waiting: 0, admins: admins.length, emailed: 0 };
    const items = waiting.map(({ doc: d, session: ss }) => ({ trainee: ss.trainee_name, title: docTitle(d), url: appUrl(`/s/${ss.id}/d/${d.id}`) }));
    const getToken = () => auth.currentUser.getIdToken();
    await sendMail(emsReminderMessages(admins, items, u));
    await Promise.all(admins.map((a) => sendPush({
      uid: a.id, title: 'Run evaluations waiting for you',
      body: `${items.length} run evaluation${items.length === 1 ? ' is' : 's are'} waiting for your review and signature.`,
      url: items.length === 1 ? items[0].url : appUrl('/'),
    }, getToken)));
    return { waiting: waiting.length, admins: admins.length, emailed: admins.length };
  }),

  // ---- push notifications on this device ----
  pushSupported: () => push.supported(),
  pushEnabled: async () => { const u = await requireUser(); return push.enabled(u.id); },
  enablePush: wrap(async () => { const u = await requireUser(); return push.enable(app, fs, u.id); }),
  disablePush: wrap(async () => { await requireUser(); return push.disable(app, fs); }),
  deleteDocument: wrap(async (id) => {
    const batch = writeBatch(fs);
    const sigs = await getDocs(query(collection(fs, 'signatures'), where('document_id', '==', id)));
    sigs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(fs, 'documents', id));
    await batch.commit();
  }),

  // ---- signatures ----
  listSignatures: wrap(async (sessionId) => {
    const u = await requireUser();
    const clauses = [where('session_id', '==', sessionId)];
    if (!isStaff(u)) clauses.push(where('trainee_id', '==', u.id));
    return (await getDocs(query(collection(fs, 'signatures'), ...clauses))).docs.map(withId);
  }),
  listAllSignatures: wrap(async () => {
    const u = await requireUser();
    const col = collection(fs, 'signatures');
    return (await getDocs(isStaff(u) ? col : query(col, where('trainee_id', '==', u.id)))).docs.map(withId);
  }),
  addSignature: wrap(async ({ session_id, document_id, slot, slot_role, image }) => {
    const u = await requireUser();
    const s = withId(await getDoc(doc(fs, 'sessions', session_id)));
    if (slot_role === 'trainee' && s.trainee_id !== u.id) throw new Error('Only the trainee on this session can sign here.');
    if (slot_role === 'fto' && !isStaff(u)) throw new Error('Only an FTO or administrator can sign here.');
    if (slot_role === 'admin' && u.role !== 'admin') throw new Error('Only an administrator can sign here.');
    if (slot_role === 'ems_admin' && u.role !== 'admin' && !isEmsAdmin(u)) throw new Error('Only an EMS administrator can sign here.');
    // Deterministic id = one signature per slot per document.
    const id = `${document_id}_${slot}`;
    // (No read-before-write: trainees can't read a signature that doesn't exist yet. If the slot is
    // already signed, the write counts as an update, which the rules always deny.)
    const sig = {
      session_id, document_id, trainee_id: s.trainee_id, slot, slot_role, image,
      signer_id: u.id, signer_name: u.full_name, signer_rank: u.rank || '', signer_employee_id: u.employee_id || '', signer_role: u.role,
      signed_at: nowIso(), server_time: serverTimestamp(),
    };
    await setDoc(doc(fs, 'signatures', id), sig);
    // Once the trainee and the preceptor have both signed a run evaluation, ask the EMS
    // administrator(s) to review and sign it (sent in the background).
    if (slot === 'trainee' || slot === 'preceptor') notifyEmsIfReady(s, document_id, u).catch((e) => console.warn('EMS notify failed', e));
    return { id, ...sig };
  }),
  removeSignature: wrap(async (id) => {
    const snap = await getDoc(doc(fs, 'signatures', id));
    const sig = snap.data();
    await deleteDoc(doc(fs, 'signatures', id));
    if (sig) await updateDoc(doc(fs, 'documents', sig.document_id), { locked: false, updated_at: nowIso() });
  }),

  // ---- files ----
  // ---- scenario checkoffs (administrators and FTOs only; trainees never see them) ----
  listScenarioChecks: wrap(async (sessionId) => {
    const u = await requireUser();
    if (!isStaff(u)) return [];
    return (await getDocs(query(collection(fs, 'scenario_checks'), where('session_id', '==', sessionId)))).docs.map(withId)
      .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || '') || (a.order || 0) - (b.order || 0));
  }),
  getScenarioCheck: wrap(async (id) => {
    const u = await requireUser();
    if (!isStaff(u)) throw new Error('Scenario checkoffs are only available to administrators and FTOs.');
    const snap = await getDoc(doc(fs, 'scenario_checks', id));
    if (!snap.exists()) throw new Error('Scenario checkoff not found.');
    return withId(snap);
  }),
  addScenarioChecks: wrap(async (sessionId) => {
    const u = await requireUser();
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can add scenario checkoffs.');
    const s = withId(await getDoc(doc(fs, 'sessions', sessionId)));
    const prior = (await getDocs(query(collection(fs, 'scenario_checks'), where('trainee_id', '==', s.trainee_id)))).docs.map((d) => d.data().scenario?.id);
    const drawn = await drawScenarios(undefined, prior);
    const batch = writeBatch(fs);
    const created = [];
    const at = nowIso();
    drawn.forEach((d, i) => {
      const ref = doc(collection(fs, 'scenario_checks'));
      const item = {
        ...d, order: i, session_id: sessionId, trainee_id: s.trainee_id, trainee_name: s.trainee_name || '',
        results: {}, comments: '', date: centralDay(at), evaluator_id: u.id, evaluator_name: u.full_name || '',
        locked: false, signature: null, created_by: u.id, created_at: at, updated_at: at,
      };
      batch.set(ref, item);
      created.push({ id: ref.id, ...item });
    });
    await batch.commit();
    return created;
  }),
  redrawScenarioCheck: wrap(async (id) => {
    const u = await requireUser();
    const c = withId(await getDoc(doc(fs, 'scenario_checks', id)));
    if (c.locked || Object.keys(c.results || {}).length) throw new Error('This scenario has already been graded, so it cannot be redrawn.');
    const prior = (await getDocs(query(collection(fs, 'scenario_checks'), where('trainee_id', '==', c.trainee_id)))).docs.map((d) => d.data().scenario?.id);
    const [d] = await drawScenarios([c.category], prior);
    await updateDoc(doc(fs, 'scenario_checks', id), { ...d, results: {}, updated_at: nowIso(), redrawn_by: u.id });
    return withId(await getDoc(doc(fs, 'scenario_checks', id)));
  }),
  updateScenarioCheck: wrap(async (id, patch) => {
    await requireUser();
    const clean = {};
    for (const k of ['results', 'comments', 'date', 'evaluator_name']) if (k in patch) clean[k] = patch[k];
    await updateDoc(doc(fs, 'scenario_checks', id), { ...clean, updated_at: nowIso() });
    return withId(await getDoc(doc(fs, 'scenario_checks', id)));
  }),
  signScenarioCheck: wrap(async (id, image) => {
    const u = await requireUser();
    if (!isStaff(u)) throw new Error('Only an FTO or administrator can sign a scenario checkoff.');
    const signature = { image, signer_id: u.id, signer_name: u.full_name, signer_rank: u.rank || '', signer_employee_id: u.employee_id || '', signer_role: u.role, signed_at: nowIso() };
    await updateDoc(doc(fs, 'scenario_checks', id), { signature, locked: true, updated_at: nowIso() });
    return withId(await getDoc(doc(fs, 'scenario_checks', id)));
  }),
  unlockScenarioCheck: wrap(async (id) => {
    const u = await requireUser();
    if (u.role !== 'admin') throw new Error('Only an administrator can unlock a signed scenario checkoff.');
    await updateDoc(doc(fs, 'scenario_checks', id), { signature: null, locked: false, updated_at: nowIso() });
    return withId(await getDoc(doc(fs, 'scenario_checks', id)));
  }),
  deleteScenarioCheck: wrap(async (id) => {
    await requireUser();
    await deleteDoc(doc(fs, 'scenario_checks', id));
  }),

  // ---- shared documents library (everyone reads; administrators and FTOs add/change) ----
  listLibrary: wrap(async () => {
    await requireUser();
    return (await getDocs(collection(fs, 'library'))).docs.map(withId)
      .sort((a, b) => (b.uploaded_at || '').localeCompare(a.uploaded_at || ''));
  }),
  addLibraryItem: wrap(async ({ title, category, description, file, url }) => {
    const u = await requireUser();
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can add documents.');
    let info = { path: url, name: '', size: 0, type: 'link' };
    if (file) info = await uploadToCloudinary(file, 'ftep/library');
    const item = {
      title: title.trim(), category: (category || '').trim() || 'General', description: (description || '').trim(),
      path: info.path, file_name: info.name || '', size: info.size || 0, type: info.type || '', public_id: info.public_id || null,
      uploaded_by: u.id, uploaded_by_name: u.full_name || '', uploaded_at: nowIso(),
    };
    const ref = await addDoc(collection(fs, 'library'), item);
    return { id: ref.id, ...item };
  }),
  updateLibraryItem: wrap(async (id, patch) => {
    const u = await requireUser();
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can change documents.');
    const clean = {};
    for (const k of ['title', 'category', 'description']) if (k in patch) clean[k] = String(patch[k] || '').trim();
    clean.updated_by = u.id;
    clean.updated_at = nowIso();
    await updateDoc(doc(fs, 'library', id), clean);
    return withId(await getDoc(doc(fs, 'library', id)));
  }),
  deleteLibraryItem: wrap(async (id) => {
    const u = await requireUser();
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can delete documents.');
    await deleteDoc(doc(fs, 'library', id));
  }),

  uploadFile: wrap(async (sessionId, file) => {
    await requireUser();
    return uploadToCloudinary(file, `ftep/${sessionId}`);
  }),
  async fileUrl(path) {
    return path; // Cloudinary returns a full https URL
  },
};
