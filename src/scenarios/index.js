// Scenario bank access. The bank is loaded on demand so trainees' browsers never download it.
import { buildBenchmarks, CATEGORY_ORDER } from './benchmarks.js';

let bank = null;
export async function loadBank() {
  if (!bank) bank = await import('./simBank.js');
  return bank;
}

// One random scenario per category, skipping scenarios this trainee already had when possible.
export async function drawScenarios(categories = CATEGORY_ORDER, exclude = []) {
  const { POOLS, PAGE_TITLES, SIM_VERSION } = await loadBank();
  const used = new Set(exclude);
  return categories.map((category) => {
    const pool = POOLS[category] || [];
    const fresh = pool.filter((s) => !used.has(s.id));
    const from = fresh.length ? fresh : pool;
    const s = from[Math.floor(Math.random() * from.length)];
    used.add(s.id);
    const refs = [...new Set([...s.ref, 10, 11, 12, 13, 14, 15])];
    return {
      category,
      // Firestore can't store nested arrays, so each patient state becomes an object.
      scenario: {
        ...s,
        st: s.st.map(([label, rhythm, hr, spo2, rr, etco2, bp, note]) => ({ label, rhythm, hr, spo2, rr, etco2, bp, note: note || '' })),
      },
      benchmarks: buildBenchmarks(s, category),
      protocol_titles: Object.fromEntries(refs.filter((p) => PAGE_TITLES[p]).map((p) => [p, PAGE_TITLES[p]])),
      sim_version: SIM_VERSION,
    };
  });
}
