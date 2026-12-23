// Pass/fail benchmarks for a scenario checkoff, tied to the KFD 2026 EMS Treatment Protocols.
// Built when the scenario is added and saved with the checkoff, so later edits to the scenario
// bank never change a checkoff that was already graded.

export const CATEGORIES = {
  cardiac: 'Cardiac',
  respiratory: 'Respiratory',
  pediatric: 'Pediatric',
  trauma: 'Trauma',
};
export const CATEGORY_ORDER = ['cardiac', 'respiratory', 'pediatric', 'trauma'];

export const GROUPS = [
  { key: 'scene', title: 'Scene and patient assessment' },
  { key: 'treat', title: 'Treatment per KFD protocol' },
  { key: 'avoid', title: 'Critical errors avoided' },
  { key: 'transport', title: 'Transport and communication' },
];

export const protocolUrl = (page) => `https://krumfire.github.io/protocols/#read=${page}`;

const TRAUMA_UPC = [12, 13];
const MEDICAL_UPC = [10, 11];
const TRANSPORT = [14, 15];

export function buildBenchmarks(s, category) {
  const trauma = category === 'trauma' || s.cat === 'trauma';
  const upc = trauma ? TRAUMA_UPC : MEDICAL_UPC;
  const peds = s.age === 'peds';
  const b = [];
  const add = (group, text, refs, critical) => b.push({ id: `${group}${b.filter((x) => x.group === group).length + 1}`, group, text, refs, critical });

  add('scene', 'Scene safety, BSI/PPE, number of patients and need for additional resources', upc, true);
  add('scene', trauma
    ? 'Primary survey (XABCDE): controls major hemorrhage, airway with spinal motion restriction as indicated, breathing, circulation, disability, exposure'
    : 'Primary assessment (ABCs) with recognition and immediate treatment of life threats', upc, true);
  add('scene', `Full set of vital signs and appropriate monitoring (cardiac monitor, SpO2, EtCO2${trauma ? '' : ', 12-lead when indicated'}, BGL when indicated)`, upc, false);
  add('scene', `Focused history (SAMPLE/OPQRST) and secondary exam${peds ? ' including weight-based dosing (length-based tape or stated weight)' : ''}`, upc, false);

  for (const t of s.tx) add('treat', t, s.ref, true);
  for (const p of s.pit) add('avoid', `Did not: ${p.replace(/^[A-Z]/, (c) => c.toLowerCase())}`, s.ref, true);

  add('transport', `Appropriate transport decision and destination${s.dest ? `: ${s.dest}` : ''}`, TRANSPORT, true);
  add('transport', 'Ongoing reassessment, clear radio report and hand-off (patient, findings, treatments and response)', TRANSPORT, false);
  return b;
}

// Result: Pass when every critical benchmark passes; incomplete until each benchmark is graded.
export function scoreCheck(check) {
  const list = check.benchmarks || [];
  const r = check.results || {};
  const graded = list.filter((x) => r[x.id] === 'pass' || r[x.id] === 'fail').length;
  const passed = list.filter((x) => r[x.id] === 'pass').length;
  const criticalFailed = list.filter((x) => x.critical && r[x.id] === 'fail').length;
  const result = criticalFailed > 0 ? 'fail' : graded === list.length && list.length ? 'pass' : 'incomplete';
  return { total: list.length, graded, passed, criticalFailed, result };
}
