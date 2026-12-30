import { WORKBOOK, WORKBOOK_ITEM_COUNT, CHECKLISTS, AIRWAY, DOC_TYPES, requiredSigsSigned, docTitle, RUN_EVAL_ITEMS } from '../forms/definitions.js';

export const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase()).join('');

// All dates and times are shown in Central time (Krum, TX), whatever time zone the device is in.
export const TZ = 'America/Chicago';
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
// A form date such as "2026-12-29" is a calendar day, not a moment: never shift it by time zone.
export const fmtDate = (v) => {
  if (!v) return '';
  if (DATE_ONLY.test(v)) { const [y, m, d] = v.split('-'); return `${+m}/${+d}/${y}`; }
  return new Date(v).toLocaleDateString('en-US', { timeZone: TZ });
};
export const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString('en-US', {
  timeZone: TZ, month: 'numeric', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
}) : '');
// Calendar day (YYYY-MM-DD) in Central time for a timestamp, or for now.
export const centralDay = (iso) => new Date(iso || Date.now()).toLocaleDateString('en-CA', { timeZone: TZ });
export const today = () => centralDay();

export function stamp(user) {
  return { by: user.id, name: user.full_name, initials: initials(user.full_name), employee_id: user.employee_id || '', at: new Date().toISOString() };
}
export const stampText = (s) => (s ? `${s.initials}${s.employee_id ? ` #${s.employee_id}` : ''}` : '');

export function runEvalScore(data) {
  const scores = RUN_EVAL_ITEMS.map((i) => data?.scores?.[i.key]).filter((v) => v !== undefined && v !== null && v !== 'na');
  return { total: scores.reduce((a, b) => a + Number(b), 0), max: scores.length * 3, rated: scores.length };
}

export function airwayCounts(rows = [], session) {
  const ok = rows.filter((r) => r.result === '1');
  const fto1 = ok.filter((r) => r.stamp && session?.fto1_id && r.stamp.by === session.fto1_id).length;
  const fto2 = ok.filter((r) => r.stamp && session?.fto2_id && r.stamp.by === session.fto2_id).length;
  return { attempts: rows.length, successful: ok.length, fto1, fto2 };
}

// Overall progress for one FTEP session.
export function sessionProgress(session, docs, sigs) {
  const by = (t) => docs.filter((d) => d.type === t);
  const signed = (d) => requiredSigsSigned(d, sigs);

  const wb = by('workbook')[0];
  const wbDone = wb ? Object.values(wb.data?.items || {}).filter((i) => i?.stamp).length : 0;

  let taskTotal = 0;
  let taskPassed = 0;
  let listsSigned = 0;
  for (const c of CHECKLISTS) {
    taskTotal += c.tasks.length;
    const d = docs.find((x) => x.type === 'checklist' && x.key === c.key);
    if (!d) continue;
    taskPassed += Object.values(d.data?.tasks || {}).filter((t) => t?.result === 'pass' && t?.stamp).length;
    if (signed(d)) listsSigned++;
  }

  const aw = by('airway')[0];
  const air = airwayCounts(aw?.data?.rows, session);
  const runs = by('run_eval');
  const megas = by('megacode');
  const essay = by('essay')[0];
  const tfe = by('trainee_fto_eval')[0];
  const comp = by('completion')[0];

  const parts = [
    wbDone / WORKBOOK_ITEM_COUNT,
    taskPassed / taskTotal,
    Math.min(1, air.successful / AIRWAY.required),
    runs.some(signed) ? 1 : 0,
    megas.some((m) => signed(m) && m.data?.outcome === 'Pass') ? 1 : 0,
    essay && signed(essay) ? 1 : 0,
    tfe && signed(tfe) ? 1 : 0,
    comp && signed(comp) ? 1 : 0,
  ];
  return {
    workbook: `${wbDone}/${WORKBOOK_ITEM_COUNT}`,
    tasks: `${taskPassed}/${taskTotal}`,
    checklistsSigned: `${listsSigned}/${CHECKLISTS.length}`,
    airway: `${air.successful}/${AIRWAY.required}`,
    runEvals: runs.length,
    runEvalsSigned: runs.filter(signed).length,
    megacodes: megas.length,
    megacodesPassed: megas.filter((m) => m.data?.outcome === 'Pass' && signed(m)).length,
    essay: essay ? (signed(essay) ? 'Assessed' : essay.data?.file ? 'Submitted' : 'Not submitted') : '-',
    traineeEval: tfe && signed(tfe) ? 'Done' : 'Pending',
    completion: comp && signed(comp) ? 'Certified' : 'Pending',
    percent: Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100),
  };
}

// Share of a check list's tasks that are passed and initialed.
export function checklistProgress(doc) {
  const c = CHECKLISTS.find((x) => x.key === doc.key);
  const total = c ? c.tasks.length : 0;
  const passed = Object.values(doc.data?.tasks || {}).filter((t) => t?.result === 'pass' && t?.stamp).length;
  return { passed, total, percent: total ? Math.round((passed / total) * 100) : 0 };
}

export function docStatus(doc, sigs) {
  const slots = DOC_TYPES[doc.type].sigs(doc);
  const have = slots.filter((s) => sigs.some((g) => g.document_id === doc.id && g.slot === s.key));
  if (requiredSigsSigned(doc, sigs)) return { label: 'Signed', cls: 'ok' };
  if (have.length) return { label: `${have.length}/${slots.filter((s) => !s.optional).length} signed`, cls: 'warn' };
  return { label: 'Open', cls: '' };
}

export function download(filename, content, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const csvCell = (v) => {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\n');

// Flat CSV of every line item in one session (for spreadsheets / records).
export function sessionDetailCsv(session, docs, sigs, profileName) {
  const rows = [['Trainee', 'Form', 'Item', 'Result / Value', 'Date', 'Initials/Signer', 'Recorded']];
  const t = session.trainee_name;
  for (const d of docs) {
    const title = docTitle(d);
    if (d.type === 'workbook') {
      WORKBOOK.forEach((m, mi) => m.items.forEach((it, ii) => {
        const v = d.data?.items?.[`${mi}.${ii}`];
        rows.push([t, title, `${m.module}: ${it.text}`, v?.stamp ? 'Complete' : '', v?.date || '', v?.stamp?.name || '', fmtDateTime(v?.stamp?.at)]);
      }));
    } else if (d.type === 'checklist') {
      const c = CHECKLISTS.find((x) => x.key === d.key);
      c.tasks.forEach((task, i) => {
        const v = d.data?.tasks?.[i];
        rows.push([t, title, task, v?.result || '', v?.date || '', v?.stamp ? `${v.stamp.name} ${stampText(v.stamp)}` : '', fmtDateTime(v?.stamp?.at)]);
      });
    } else if (d.type === 'airway') {
      (d.data?.rows || []).forEach((r, i) => {
        rows.push([t, title, `#${i + 1} ${r.airway_type || ''} @ ${r.location || ''}`, r.result === '1' ? 'Pass, no errors' : r.result === '2' ? 'Needs more practice' : '', r.date || '', r.stamp?.name || '', fmtDateTime(r.stamp?.at)]);
      });
    } else if (d.type === 'run_eval') {
      const s = runEvalScore(d.data);
      rows.push([t, title, 'Total score', `${s.total}/${s.max}`, d.data?.date || '', profileName(d.data?.evaluator_id) || '', fmtDateTime(d.updated_at)]);
    } else if (d.type === 'megacode') {
      rows.push([t, title, 'Outcome', d.data?.outcome || '', d.data?.date || '', '', fmtDateTime(d.updated_at)]);
    }
    for (const g of sigs.filter((x) => x.document_id === d.id)) {
      rows.push([t, title, `Signature: ${g.slot}`, 'Signed', '', `${g.signer_name}${g.signer_employee_id ? ` #${g.signer_employee_id}` : ''}`, fmtDateTime(g.signed_at)]);
    }
  }
  return toCsv(rows);
}

// Consistent order for a session's forms (workbook order; repeated forms by date created).
const TYPE_ORDER = ['completion', 'workbook', 'checklist', 'airway', 'megacode', 'run_eval', 'trainee_fto_eval', 'essay'];
export function sortDocs(docs) {
  const ck = (d) => (d.type === 'checklist' ? CHECKLISTS.findIndex((c) => c.key === d.key) : 0);
  return [...docs].sort((a, b) =>
    TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || ck(a) - ck(b) || (a.created_at || '').localeCompare(b.created_at || ''));
}

// Who may start a new FTEP session: administrators always; FTOs unless an administrator turned it off.
export const canStartSessions = (p) =>
  !!p && !p.disabled && (p.role === 'admin' || (p.role === 'fto' && p.can_create_sessions !== false));
