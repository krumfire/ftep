// Demo backend: stores everything in this browser's localStorage.
// For trying the app only. Data never leaves the device and is NOT secure.
import { centralDay } from './util.js';
import { initialDocuments, awaitingEmsReview, isEmsAdmin } from '../forms/definitions.js';
import { drawScenarios } from '../scenarios/index.js';
import { welcomeMessages, sessionMessages, firstLoginMessages, approvalRequestMessages, approvedMessages, renderText } from './notify.js';

const KEY = 'kfd-ftep-demo-v1';
const AUTH_KEY = 'kfd-ftep-demo-auth';
const listeners = new Set();

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
}
function db() {
  return load() || { users: [], profiles: [], sessions: [], documents: [], signatures: [], files: {} };
}
function save(d) {
  localStorage.setItem(KEY, JSON.stringify(d));
}
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

async function hash(password, salt) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${password}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function currentId() {
  return localStorage.getItem(AUTH_KEY);
}
function me(d = db()) {
  const id = currentId();
  return d.profiles.find((p) => p.id === id && !p.disabled) || null;
}
function requireUser(d) {
  const u = me(d);
  if (!u) throw new Error('Not signed in');
  return u;
}
// Demo mode doesn't send email; messages are kept in an outbox (Admin > Email outbox).
function queueMail(d, messages) {
  d.outbox = d.outbox || [];
  for (const m of messages) {
    const r = renderText(m.template, m.data);
    // Demo mode has no real password links.
    for (const k of ['html', 'text']) r[k] = r[k].split('__PASSWORD_LINK__').join('#/login');
    d.outbox.unshift({ id: uid(), to: m.to, template: m.template, ...r, queued_at: now() });
    console.info('[demo email]', m.to.join(', '), r.subject);
  }
}
const isStaff = (u) => u && (u.role === 'fto' || u.role === 'admin');
function canSeeSession(u, s) {
  return isStaff(u) || s.trainee_id === u.id;
}
function emit() {
  listeners.forEach((fn) => fn());
}

export const demoBackend = {
  mode: 'demo',

  // ---- auth ----
  async getUser() {
    return me();
  },
  onAuthChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  async signUp({ email, password, full_name, rank, employee_id }) {
    const d = db();
    email = email.trim().toLowerCase();
    if (d.users.some((u) => u.email === email)) throw new Error('An account with that email already exists.');
    const salt = uid();
    const id = uid();
    d.users.push({ id, email, salt, hash: await hash(password, salt) });
    // In demo mode the first account becomes the administrator.
    // Everyone else who signs up online waits for approval by an administrator or FTO.
    const first = d.profiles.length === 0;
    const role = first ? 'admin' : 'trainee';
    const profile = { id, email, full_name, rank: rank || '', employee_id: employee_id || '', role, status: first ? 'active' : 'pending', created_at: now(), first_login_at: now() };
    const approvers = d.profiles.filter((p) => isStaff(p) && !p.disabled && (p.status || 'active') === 'active');
    d.profiles.push(profile);
    queueMail(d, [...welcomeMessages(profile, { selfRegistered: true }), ...(first ? [] : approvalRequestMessages(profile, approvers))]);
    save(d);
    localStorage.setItem(AUTH_KEY, id);
    emit();
    return { needsConfirmation: false };
  },
  async createUser({ email, password, full_name, rank, employee_id, role }) {
    const d = db();
    const u = requireUser(d);
    if (u.role !== 'admin') throw new Error('Only administrators can create users.');
    email = email.trim().toLowerCase();
    if (d.users.some((x) => x.email === email)) throw new Error('An account with that email already exists.');
    const salt = uid();
    const id = uid();
    d.users.push({ id, email, salt, hash: await hash(password, salt) });
    const profile = { id, email, full_name, rank: rank || '', employee_id: employee_id || '', role: role || 'trainee', created_at: now(), created_by: u.id, first_login_at: null };
    d.profiles.push(profile);
    queueMail(d, welcomeMessages(profile, { emailedReset: false }));
    save(d);
    return { id };
  },
  async signIn({ email, password }) {
    const d = db();
    const u = d.users.find((x) => x.email === email.trim().toLowerCase());
    if (!u || (await hash(password, u.salt)) !== u.hash) throw new Error('Invalid email or password.');
    const p = d.profiles.find((x) => x.id === u.id);
    if (p?.disabled) throw new Error('This account has been deleted. Contact an administrator.');
    if (p && p.first_login_at === null) {
      p.first_login_at = now();
      queueMail(d, firstLoginMessages(p, d.profiles.filter((x) => x.role === 'admin' && !x.disabled), { selfRegistered: false }));
      save(d);
    }
    localStorage.setItem(AUTH_KEY, u.id);
    emit();
  },
  async signOut() {
    localStorage.removeItem(AUTH_KEY);
    emit();
  },
  async resetPassword() {
    throw new Error('Password reset is not available in demo mode.');
  },

  async deleteUser(id) {
    const d = db();
    const u = requireUser(d);
    if (u.role !== 'admin') throw new Error('Only administrators can delete users.');
    if (id === u.id) throw new Error('You cannot delete your own account.');
    Object.assign(d.profiles.find((p) => p.id === id), { disabled: true, deleted_at: now(), deleted_by: u.id });
    save(d);
  },
  async restoreUser(id) {
    const d = db();
    const u = requireUser(d);
    if (u.role !== 'admin') throw new Error('Not allowed');
    Object.assign(d.profiles.find((p) => p.id === id), { disabled: false, deleted_at: null, deleted_by: null });
    save(d);
  },

  async resendWelcome(id) {
    const d = db();
    const u = requireUser(d);
    if (u.role !== 'admin') throw new Error('Only administrators can send account emails.');
    const p = d.profiles.find((x) => x.id === id);
    queueMail(d, welcomeMessages(p, { emailedReset: 'link' }));
    save(d);
    return p;
  },

  // ---- audit trail ----
  async writeAudit(entry) {
    const d = db();
    const u = me(d);
    if (!u) return;
    d.audit = d.audit || [];
    d.audit.unshift({ id: uid(), ...entry, actor_id: u.id, at: now() });
    save(d);
  },
  async listAudit({ limit = 500, afterAt } = {}) {
    const d = db();
    const u = requireUser(d);
    if (u.role !== 'admin') throw new Error('Not allowed');
    const all = d.audit || [];
    const start = afterAt ? all.findIndex((a) => a.at < afterAt) : 0;
    return start < 0 ? [] : all.slice(start, start + limit);
  },

  // ---- profiles ----
  async listPendingUsers() {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) return [];
    return d.profiles.filter((p) => p.status === 'pending');
  },
  async approveUser(id) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can approve accounts.');
    const p = d.profiles.find((x) => x.id === id);
    Object.assign(p, { status: 'active', approved_by: u.id, approved_at: now() });
    queueMail(d, approvedMessages(p, u));
    save(d);
    return p;
  },
  async denyUser(id) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can deny accounts.');
    const p = d.profiles.find((x) => x.id === id);
    Object.assign(p, { status: 'denied', approved_by: u.id, approved_at: now() });
    save(d);
    return p;
  },
  async listProfiles() {
    const d = db();
    requireUser(d);
    return [...d.profiles].sort((a, b) => a.full_name.localeCompare(b.full_name));
  },
  async updateProfile(id, patch) {
    const d = db();
    const u = requireUser(d);
    if (u.id !== id && u.role !== 'admin') throw new Error('Not allowed');
    if ('role' in patch && u.role !== 'admin') throw new Error('Only administrators can change roles');
    const p = d.profiles.find((x) => x.id === id);
    Object.assign(p, patch);
    save(d);
    if (id === u.id) emit();
    return p;
  },

  // ---- sessions ----
  async listSessions() {
    const d = db();
    const u = requireUser(d);
    return d.sessions.filter((s) => canSeeSession(u, s)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async getSession(id) {
    const d = db();
    const u = requireUser(d);
    const s = d.sessions.find((x) => x.id === id);
    if (!s || !canSeeSession(u, s)) throw new Error('Session not found');
    return s;
  },
  async createSession(data) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Only FTOs and administrators can start an FTEP session');
    const s = { id: uid(), status: 'active', ...data, created_by: u.id, created_at: now(), updated_at: now() };
    d.sessions.push(s);
    for (const doc of initialDocuments()) {
      d.documents.push({ id: uid(), session_id: s.id, locked: false, ...doc, created_by: u.id, created_at: now(), updated_at: now() });
    }
    queueMail(d, sessionMessages(s, null, d.profiles, u).filter((m) => m.to[0] !== u.email));
    save(d);
    return s;
  },
  async updateSession(id, patch) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Not allowed');
    const s = d.sessions.find((x) => x.id === id);
    const before = { ...s };
    Object.assign(s, patch, { updated_at: now() });
    queueMail(d, sessionMessages(s, before, d.profiles, u).filter((m) => m.to[0] !== u.email));
    save(d);
    return s;
  },
  async deleteSession(id) {
    const d = db();
    const u = requireUser(d);
    if (u.role !== 'admin') throw new Error('Only administrators can delete sessions');
    const docIds = d.documents.filter((x) => x.session_id === id).map((x) => x.id);
    d.sessions = d.sessions.filter((x) => x.id !== id);
    d.documents = d.documents.filter((x) => x.session_id !== id);
    d.signatures = d.signatures.filter((x) => !docIds.includes(x.document_id));
    d.scenario_checks = (d.scenario_checks || []).filter((x) => x.session_id !== id);
    save(d);
  },

  // ---- scenario checkoffs (administrators and FTOs only) ----
  async listScenarioChecks(sessionId) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) return [];
    return (d.scenario_checks || []).filter((x) => x.session_id === sessionId);
  },
  async getScenarioCheck(id) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Scenario checkoffs are only available to administrators and FTOs.');
    const c = (d.scenario_checks || []).find((x) => x.id === id);
    if (!c) throw new Error('Scenario checkoff not found.');
    return c;
  },
  async addScenarioChecks(sessionId) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can add scenario checkoffs.');
    const s = d.sessions.find((x) => x.id === sessionId);
    const prior = (d.scenario_checks || []).filter((x) => x.trainee_id === s.trainee_id).map((x) => x.scenario?.id);
    const drawn = await drawScenarios(undefined, prior);
    const at = now();
    const created = drawn.map((x, i) => ({
      id: uid(), ...x, order: i, session_id: sessionId, trainee_id: s.trainee_id, trainee_name: s.trainee_name || '',
      results: {}, comments: '', date: centralDay(at), evaluator_id: u.id, evaluator_name: u.full_name || '',
      locked: false, signature: null, created_by: u.id, created_at: at, updated_at: at,
    }));
    const d2 = db();
    d2.scenario_checks = [...(d2.scenario_checks || []), ...created];
    save(d2);
    return created;
  },
  async redrawScenarioCheck(id) {
    const d = db();
    requireUser(d);
    const c = (d.scenario_checks || []).find((x) => x.id === id);
    if (c.locked || Object.keys(c.results || {}).length) throw new Error('This scenario has already been graded, so it cannot be redrawn.');
    const prior = d.scenario_checks.filter((x) => x.trainee_id === c.trainee_id).map((x) => x.scenario?.id);
    const [x] = await drawScenarios([c.category], prior);
    const d2 = db();
    const c2 = d2.scenario_checks.find((y) => y.id === id);
    Object.assign(c2, x, { results: {}, updated_at: now() });
    save(d2);
    return c2;
  },
  async updateScenarioCheck(id, patch) {
    const d = db();
    const u = requireUser(d);
    const c = (d.scenario_checks || []).find((x) => x.id === id);
    if (c.locked && u.role !== 'admin') throw new Error('This checkoff is signed and locked.');
    for (const k of ['results', 'comments', 'date', 'evaluator_name']) if (k in patch) c[k] = patch[k];
    c.updated_at = now();
    save(d);
    return c;
  },
  async signScenarioCheck(id, image) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Only an FTO or administrator can sign a scenario checkoff.');
    const c = d.scenario_checks.find((x) => x.id === id);
    Object.assign(c, { locked: true, updated_at: now(), signature: { image, signer_id: u.id, signer_name: u.full_name, signer_rank: u.rank || '', signer_employee_id: u.employee_id || '', signer_role: u.role, signed_at: now() } });
    save(d);
    return c;
  },
  async unlockScenarioCheck(id) {
    const d = db();
    const u = requireUser(d);
    if (u.role !== 'admin') throw new Error('Only an administrator can unlock a signed scenario checkoff.');
    const c = d.scenario_checks.find((x) => x.id === id);
    Object.assign(c, { locked: false, signature: null, updated_at: now() });
    save(d);
    return c;
  },
  async deleteScenarioCheck(id) {
    const d = db();
    const u = requireUser(d);
    const c = (d.scenario_checks || []).find((x) => x.id === id);
    if (c?.locked && u.role !== 'admin') throw new Error('Only an administrator can delete a signed checkoff.');
    d.scenario_checks = d.scenario_checks.filter((x) => x.id !== id);
    save(d);
  },

  // ---- documents ----
  async listDocuments(sessionId) {
    const d = db();
    const u = requireUser(d);
    const s = d.sessions.find((x) => x.id === sessionId);
    if (!s || !canSeeSession(u, s)) return [];
    return d.documents.filter((x) => x.session_id === sessionId).sort((a, b) => a.created_at.localeCompare(b.created_at));
  },
  async listAllDocuments() {
    const d = db();
    const u = requireUser(d);
    const visible = new Set(d.sessions.filter((s) => canSeeSession(u, s)).map((s) => s.id));
    return d.documents.filter((x) => visible.has(x.session_id));
  },
  async getDocument(id) {
    const d = db();
    requireUser(d);
    return d.documents.find((x) => x.id === id) || null;
  },
  async createDocument(sessionId, type, key, data) {
    const d = db();
    const u = requireUser(d);
    const s = d.sessions.find((x) => x.id === sessionId);
    if (!s || !canSeeSession(u, s)) throw new Error('Not allowed');
    const doc = { id: uid(), session_id: sessionId, type, key, data, locked: false, created_by: u.id, created_at: now(), updated_at: now() };
    d.documents.push(doc);
    save(d);
    return doc;
  },
  async updateDocument(id, patch) {
    const d = db();
    const u = requireUser(d);
    const doc = d.documents.find((x) => x.id === id);
    const s = d.sessions.find((x) => x.id === doc.session_id);
    if (!canSeeSession(u, s)) throw new Error('Not allowed');
    if (doc.locked && u.role !== 'admin' && !(Object.keys(patch).length === 1 && patch.locked === true)) {
      throw new Error('This form is signed and locked. An administrator must unlock it.');
    }
    if ('locked' in patch && patch.locked === false && u.role !== 'admin') throw new Error('Only administrators can unlock forms');
    Object.assign(doc, patch, { updated_at: now(), updated_by: u.id });
    save(d);
    return doc;
  },
  async deleteDocument(id) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Not allowed');
    d.documents = d.documents.filter((x) => x.id !== id);
    d.signatures = d.signatures.filter((x) => x.document_id !== id);
    save(d);
  },

  // ---- signatures ----
  async listSignatures(sessionId) {
    const d = db();
    requireUser(d);
    return d.signatures.filter((x) => x.session_id === sessionId);
  },
  async listAllSignatures() {
    const d = db();
    const u = requireUser(d);
    const visible = new Set(d.sessions.filter((s) => canSeeSession(u, s)).map((s) => s.id));
    return d.signatures.filter((x) => visible.has(x.session_id));
  },
  async addSignature({ session_id, document_id, slot, slot_role, image }) {
    const d = db();
    const u = requireUser(d);
    const s = d.sessions.find((x) => x.id === session_id);
    if (slot_role === 'trainee' && s.trainee_id !== u.id) throw new Error('Only the trainee on this session can sign here.');
    if (slot_role === 'fto' && !isStaff(u)) throw new Error('Only an FTO or administrator can sign here.');
    if (slot_role === 'admin' && u.role !== 'admin') throw new Error('Only an administrator can sign here.');
    if (slot_role === 'ems_admin' && u.role !== 'admin' && !(isStaff(u) && u.ems_admin === true)) throw new Error('Only an EMS administrator can sign here.');
    if (d.signatures.some((g) => g.document_id === document_id && g.slot === slot)) throw new Error('Already signed.');
    const sig = {
      id: uid(), session_id, document_id, slot, slot_role, image,
      signer_id: u.id, signer_name: u.full_name, signer_rank: u.rank, signer_employee_id: u.employee_id, signer_role: u.role,
      signed_at: now(),
    };
    d.signatures.push(sig);
    save(d);
    return sig;
  },
  async removeSignature(id) {
    const d = db();
    const u = requireUser(d);
    const sig = d.signatures.find((x) => x.id === id);
    if (u.role !== 'admin') throw new Error('Only administrators can remove signatures');
    d.signatures = d.signatures.filter((x) => x.id !== id);
    const doc = d.documents.find((x) => x.id === sig.document_id);
    if (doc) doc.locked = false;
    save(d);
  },

  async listOutbox() {
    const d = db();
    const u = requireUser(d);
    if (u.role !== 'admin') return [];
    return d.outbox || [];
  },

  // ---- shared documents library ----
  async listLibrary() {
    const d = db();
    requireUser(d);
    return [...(d.library || [])].sort((a, b) => (b.uploaded_at || '').localeCompare(a.uploaded_at || ''));
  },
  async addLibraryItem({ title, category, description, file, url }) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can add documents.');
    let info = { path: url, name: '', size: 0, type: 'link' };
    if (file) info = await demoBackend.uploadFile('library', file);
    const item = {
      id: uid(), title: title.trim(), category: (category || '').trim() || 'General', description: (description || '').trim(),
      path: info.path, file_name: info.name || '', size: info.size || 0, type: info.type || '',
      uploaded_by: u.id, uploaded_by_name: u.full_name || '', uploaded_at: now(),
    };
    const d2 = db();
    d2.library = [...(d2.library || []), item];
    save(d2);
    return item;
  },
  async updateLibraryItem(id, patch) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can change documents.');
    const it = (d.library || []).find((x) => x.id === id);
    for (const k of ['title', 'category', 'description']) if (k in patch) it[k] = String(patch[k] || '').trim();
    Object.assign(it, { updated_by: u.id, updated_at: now() });
    save(d);
    return it;
  },
  async deleteLibraryItem(id) {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) throw new Error('Only administrators and FTOs can delete documents.');
    d.library = (d.library || []).filter((x) => x.id !== id);
    save(d);
  },

  // ---- files ----
  async uploadFile(sessionId, file) {
    const d = db();
    requireUser(d);
    if (file.size > 3 * 1024 * 1024) throw new Error('Demo mode only stores files up to 3 MB.');
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(file);
    });
    const path = `${sessionId}/${uid()}-${file.name}`;
    d.files[path] = dataUrl;
    save(d);
    return { path, name: file.name, size: file.size, type: file.type };
  },
  async fileUrl(path) {
    return db().files[path] || null;
  },
  async emsWaiting() {
    const d = db();
    const u = requireUser(d);
    if (!isStaff(u)) return [];
    return d.documents.filter((x) => awaitingEmsReview(x, d.signatures))
      .map((x) => ({ doc: x, session: d.sessions.find((s) => s.id === x.session_id) }))
      .filter((r) => r.session);
  },
  async remindEmsAdmins() {
    const waiting = await this.emsWaiting();
    const admins = db().profiles.filter(isEmsAdmin);
    return { waiting: waiting.length, admins: admins.length, emailed: 0 };
  },
  async pushSupported() {
    return { ok: false, reason: 'Push notifications need the Firebase version of the app (not available in demo mode).' };
  },
  async pushEnabled() { return false; },
  async enablePush() { throw new Error('Push notifications are not available in demo mode.'); },
  async disablePush() { return false; },
};
