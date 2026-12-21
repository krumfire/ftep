import { useState } from 'react';
import {
  WORKBOOK, CHECKLISTS, AIRWAY, MEGACODE, RUN_EVAL, TRAINEE_FTO_EVAL, ESSAY, COMPLETION, checklistByKey,
} from './definitions.js';
import { stamp, stampText, today, runEvalScore, airwayCounts, fmtDate } from '../lib/util.js';
import { backend } from '../lib/backend.js';
import { IconButton } from '../components/Icon.jsx';

// Immutable "set value at path" helper: setIn(obj, ['a', 'b'], 1)
function setIn(obj, path, value) {
  const [k, ...rest] = path;
  const base = Array.isArray(obj) ? [...obj] : { ...(obj || {}) };
  base[k] = rest.length ? setIn(base[k], rest, value) : value;
  return base;
}

const Text = ({ value, onChange, disabled, ...p }) => (
  <input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} disabled={disabled} {...p} />
);
const Area = ({ value, onChange, disabled, rows = 4 }) => (
  <textarea rows={rows} value={value || ''} onChange={(e) => onChange(e.target.value)} disabled={disabled} />
);
const DateIn = ({ value, onChange, disabled }) =>
  disabled ? (
    <span className="ro-date">{value ? new Date(`${value}T12:00`).toLocaleDateString() : ''}</span>
  ) : (
    <input type="date" value={value || ''} onChange={(e) => onChange(e.target.value)} />
  );

function StampCell({ value, onStamp, onClear, canStamp, user }) {
  if (value) {
    return (
      <span className="stamp" title={`${value.name} · ${new Date(value.at).toLocaleString()}`}>
        {stampText(value)}
        {canStamp && (user.role === 'admin' || value.by === user.id) && (
          <button className="x no-print" onClick={onClear} aria-label="Remove initials">×</button>
        )}
      </span>
    );
  }
  return canStamp ? <button className="btn small no-print" onClick={onStamp}>Initial</button> : <span className="muted">—</span>;
}

// ---------------------------------------------------------------------------
export function CompletionEditor({ data, setData, session, ctx }) {
  const set = (path, v) => setData((d) => setIn(d, path, v));
  return (
    <div>
      <div className="cover">
        <img src={`${import.meta.env.BASE_URL}kfd-patch.png`} alt="Krum Fire Department patch" className="cover-logo" />
        <div>
          <h2>Krum Fire Department</h2>
          <h3>Field Training Objectives Workbook</h3>
          <dl className="kv">
            <dt>Provider’s Name and Level</dt><dd>{session.trainee_name} — {session.level}</dd>
            <dt>Field Trainer(s)</dt><dd>{[session.fto1_name, session.fto2_name].filter(Boolean).join(', ') || '—'}</dd>
            <dt>Issued</dt><dd>{fmtDate(session.issued_date) || session.issued_date || '—'}</dd>
            <dt>Date Started</dt><dd>{session.start_date || '—'}</dd>
          </dl>
        </div>
      </div>
      <h3 className="section-title">{COMPLETION.title}</h3>
      <label className="field">
        <span>Date Completed</span>
        <DateIn value={data.date_completed} onChange={(v) => set(['date_completed'], v)} disabled={!ctx.staffEdit} />
      </label>
      <p className="muted">{COMPLETION.blurb}</p>
      <h3 className="section-title">For Training Division Only</h3>
      <div className="grid2">
        {COMPLETION.trainingDivision.map((f) => (
          <label key={f} className="field">
            <span>{f}</span>
            {f.startsWith('Date') ? (
              <DateIn value={data.division?.[f]} onChange={(v) => set(['division', f], v)} disabled={!ctx.adminEdit} />
            ) : (
              <Text value={data.division?.[f]} onChange={(v) => set(['division', f], v)} disabled={!ctx.adminEdit} />
            )}
          </label>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function WorkbookEditor({ data, setData, ctx }) {
  const items = data.items || {};
  const set = (k, v) => setData((d) => setIn(d, ['items', k], v));
  return (
    <div>
      <p className="muted">New Paramedic Training Program — Training Objectives. The FTO records the date and initials when each objective is covered.</p>
      {WORKBOOK.map((m, mi) => (
        <div key={m.module} className="card-section">
          <h3 className="section-title">{m.module}</h3>
          <table className="tbl stack">
            <thead>
              <tr><th className="w-src">Source</th><th>Skill / Performance / Topic Description</th><th className="w-date">Date</th><th className="w-init">FTO Initials</th></tr>
            </thead>
            <tbody>
              {m.items.map((it, ii) => {
                const k = `${mi}.${ii}`;
                const v = items[k] || {};
                return (
                  <tr key={k} className={v.stamp ? 'done' : ''}>
                    <td data-label="Source" className="muted small">{it.src}</td>
                    <td data-label="Objective">
                      {it.text}
                      {it.subs && (
                        <ol type="A" className="subs">
                          {it.subs.map((s) => <li key={s}>{s}</li>)}
                        </ol>
                      )}
                    </td>
                    <td data-label="Date"><DateIn value={v.date} onChange={(x) => set(k, { ...v, date: x })} disabled={!ctx.staffEdit} /></td>
                    <td data-label="FTO Initials">
                      <StampCell
                        value={v.stamp}
                        user={ctx.user}
                        canStamp={ctx.staffEdit}
                        onStamp={() => set(k, { ...v, date: v.date || today(), stamp: stamp(ctx.user) })}
                        onClear={() => set(k, { ...v, stamp: null })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
export function ChecklistEditor({ doc, data, setData, ctx }) {
  const c = checklistByKey(doc.key);
  const tasks = data.tasks || {};
  const set = (i, v) => setData((d) => setIn(d, ['tasks', String(i)], v));
  const passed = c.tasks.filter((_, i) => tasks[i]?.result === 'pass' && tasks[i]?.stamp).length;
  return (
    <div>
      <p className="muted">Krum Fire Department Skills/Procedure Check List — <b>{c.title}</b>. Passed {passed} of {c.tasks.length}.</p>
      <table className="tbl stack">
        <thead>
          <tr><th>Task</th><th className="w-pf">Pass / Fail</th><th className="w-date">Date</th><th className="w-init">FTO Initials and ID #</th></tr>
        </thead>
        <tbody>
          {c.tasks.map((t, i) => {
            const v = tasks[i] || {};
            return (
              <tr key={t} className={v.result === 'pass' && v.stamp ? 'done' : v.result === 'fail' ? 'failed' : ''}>
                <td data-label="Task">{t}</td>
                <td data-label="Pass / Fail">
                  <div className="seg">
                    {['pass', 'fail'].map((r) => (
                      <button
                        key={r}
                        className={`seg-btn ${v.result === r ? `on ${r}` : ''}`}
                        disabled={!ctx.staffEdit}
                        onClick={() => set(i, { ...v, result: v.result === r ? null : r, date: v.date || today(), stamp: v.result === r ? v.stamp : stamp(ctx.user) })}
                      >
                        {r === 'pass' ? 'Pass' : 'Fail'}
                      </button>
                    ))}
                  </div>
                </td>
                <td data-label="Date"><DateIn value={v.date} onChange={(x) => set(i, { ...v, date: x })} disabled={!ctx.staffEdit} /></td>
                <td data-label="FTO Initials">
                  <StampCell value={v.stamp} user={ctx.user} canStamp={ctx.staffEdit} onStamp={() => set(i, { ...v, date: v.date || today(), stamp: stamp(ctx.user) })} onClear={() => set(i, { ...v, stamp: null })} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
const YN = ({ value, onChange, disabled, labels = ['Yes', 'No'] }) => (
  <div className="seg yn">
    {labels.map((l) => (
      <button key={l} className={`seg-btn ${value === l ? 'on' : ''}`} disabled={disabled} onClick={() => onChange(value === l ? null : l)}>{l}</button>
    ))}
  </div>
);

export function AirwayEditor({ data, setData, session, ctx }) {
  const rows = data.rows || [];
  const setRow = (i, patch) => setData((d) => setIn(d, ['rows', i], { ...(d.rows || [])[i], ...patch }));
  const add = () => setData((d) => ({ ...d, rows: [...(d.rows || []), { date: today(), stamp: stamp(ctx.user) }] }));
  const removeRow = (i) => setData((d) => ({ ...d, rows: (d.rows || []).filter((_, j) => j !== i) }));
  const n = airwayCounts(rows, session);
  return (
    <div>
      <p className="muted hide-mobile">{AIRWAY.intro}</p>
      <details className="show-mobile-block muted">
        <summary>Instructions</summary>
        <p>{AIRWAY.intro}</p>
      </details>
      <div className="stats">
        <div className="stat"><b>{n.successful}</b>/{AIRWAY.required}<span>successful (rated 1)</span></div>
        <div className="stat"><b>{n.fto1}</b>/{AIRWAY.requiredFto1}<span>with 1st FTO{session.fto1_name ? ` (${session.fto1_name})` : ''}</span></div>
        <div className="stat"><b>{n.fto2}</b>/{AIRWAY.requiredFto2}<span>with 2nd FTO{session.fto2_name ? ` (${session.fto2_name})` : ''}</span></div>
        <div className="stat"><b>{n.attempts}</b><span>total attempts logged</span></div>
      </div>
      <div className="scroll-x">
      <table className="tbl stack airway">
        <thead>
          <tr>
            <th>#</th><th>Date</th><th>Manikin Location</th><th>Airway Type</th><th>1st Pass Success</th><th>Multiple Attempts</th>
            <th>Video or Manual</th><th>Bougie Used</th><th>OPA/NPA Used</th><th>Rating</th><th>FTO</th><th className="no-print" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={r.result === '1' ? 'done' : r.result === '2' ? 'failed' : ''}>
              <td data-label="#">{i + 1}</td>
              <td data-label="Date"><DateIn value={r.date} onChange={(v) => setRow(i, { date: v })} disabled={!ctx.staffEdit} /></td>
              <td data-label="Manikin Location"><Text value={r.location} onChange={(v) => setRow(i, { location: v })} disabled={!ctx.staffEdit} placeholder="e.g. floor, car seat" /></td>
              <td data-label="Airway Type"><Text value={r.airway_type} onChange={(v) => setRow(i, { airway_type: v })} disabled={!ctx.staffEdit} placeholder="e.g. ETT, I-gel" /></td>
              <td data-label="1st Pass Success"><YN value={r.first_pass} onChange={(v) => setRow(i, { first_pass: v })} disabled={!ctx.staffEdit} /></td>
              <td data-label="Multiple Attempts"><YN value={r.multiple} onChange={(v) => setRow(i, { multiple: v })} disabled={!ctx.staffEdit} /></td>
              <td data-label="Video or Manual"><YN value={r.video_manual} onChange={(v) => setRow(i, { video_manual: v })} disabled={!ctx.staffEdit} labels={['Video', 'Manual']} /></td>
              <td data-label="Bougie Used"><YN value={r.bougie} onChange={(v) => setRow(i, { bougie: v })} disabled={!ctx.staffEdit} /></td>
              <td data-label="OPA/NPA Used"><YN value={r.opa_npa} onChange={(v) => setRow(i, { opa_npa: v })} disabled={!ctx.staffEdit} /></td>
              <td data-label="Rating">
                <select value={r.result || ''} onChange={(e) => setRow(i, { result: e.target.value })} disabled={!ctx.staffEdit}>
                  <option value="">—</option>
                  <option value="1">1 - Pass, no errors</option>
                  <option value="2">2 - Needs more practice</option>
                </select>
              </td>
              <td data-label="FTO">
                <StampCell value={r.stamp} user={ctx.user} canStamp={ctx.staffEdit} onStamp={() => setRow(i, { stamp: stamp(ctx.user) })} onClear={() => setRow(i, { stamp: null })} />
              </td>
              <td className="no-print">{ctx.staffEdit && <IconButton icon="trash" label="Delete attempt" className="small ghost danger icon-only" onClick={() => removeRow(i)} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      {ctx.staffEdit && <div className="add-row no-print"><IconButton label="Add attempt" onClick={add} /></div>}
      <label className="field">
        <span>Comments</span>
        <Area value={data.comments} onChange={(v) => setData((d) => ({ ...d, comments: v }))} disabled={!ctx.staffEdit} />
      </label>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function MegacodeEditor({ data, setData, session, ctx }) {
  const set = (path, v) => setData((d) => setIn(d, path, v));
  const dis = !ctx.staffEdit;
  return (
    <div>
      <div className="grid2">
        <label className="field"><span>Trainee</span><input value={session.trainee_name} disabled /></label>
        <label className="field"><span>FTO</span><Text value={data.fto_name ?? ctx.user.full_name} onChange={(v) => set(['fto_name'], v)} disabled={dis} /></label>
        <label className="field"><span>Date</span><DateIn value={data.date} onChange={(v) => set(['date'], v)} disabled={dis} /></label>
        <label className="field"><span>Scenario Type</span><Text value={data.scenario} onChange={(v) => set(['scenario'], v)} disabled={dis} /></label>
      </div>
      <div className="checks">
        {['Medical', 'Trauma', 'Adult', 'Pedi'].map((t) => (
          <label key={t} className="check">
            <input type="checkbox" checked={!!data.types?.[t]} onChange={(e) => set(['types', t], e.target.checked)} disabled={dis} /> {t}
          </label>
        ))}
      </div>
      {MEGACODE.sections.map((s, si) => (
        <div key={s.title} className="card-section">
          <h3 className="section-title">{s.title}</h3>
          <table className="tbl stack ratings">
            <colgroup><col className="c-crit" /><col className="c-rate" /><col /></colgroup>
            <thead><tr><th>Criteria</th><th>Rating (1-5)</th><th>Comments</th></tr></thead>
            <tbody>
              {s.criteria.map((c, ci) => {
                const k = `${si}.${ci}`;
                const v = data.ratings?.[k] || {};
                return (
                  <tr key={k}>
                    <td data-label="Criteria">{c}</td>
                    <td data-label="Rating">
                      <div className="seg">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} className={`seg-btn ${v.rating === n ? 'on' : ''}`} disabled={dis} onClick={() => set(['ratings', k], { ...v, rating: v.rating === n ? null : n })}>{n}</button>
                        ))}
                      </div>
                    </td>
                    <td data-label="Comments"><Text value={v.comment} onChange={(x) => set(['ratings', k], { ...v, comment: x })} disabled={dis} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
      {MEGACODE.narratives.map((n) => (
        <label key={n} className="field"><span>{n}</span><Area value={data.narratives?.[n]} onChange={(v) => set(['narratives', n], v)} disabled={dis} /></label>
      ))}
      <div className="field">
        <span>Result</span>
        <div className="radios">
          {MEGACODE.outcomes.map((o) => (
            <label key={o} className="check">
              <input type="radio" name="outcome" checked={data.outcome === o} onChange={() => set(['outcome'], o)} disabled={dis} /> {o}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function RunEvalEditor({ data, setData, session, ctx }) {
  const set = (path, v) => setData((d) => setIn(d, path, v));
  const dis = !ctx.staffEdit;
  const score = runEvalScore(data);
  const evaluator = ctx.profiles.find((p) => p.id === data.evaluator_id);
  return (
    <div>
      <div className="grid2">
        <label className="field"><span>Date</span><DateIn value={data.date} onChange={(v) => set(['date'], v)} disabled={dis} /></label>
        <label className="field"><span>Run #</span><Text value={data.run_number} onChange={(v) => set(['run_number'], v)} disabled={dis} /></label>
        <label className="field"><span>Paramedic Trainee</span><input value={session.trainee_name} disabled /></label>
        <label className="field"><span>Evaluator</span><input value={evaluator?.full_name || data.evaluator_name || ''} disabled /></label>
      </div>
      <div className="stats"><div className="stat"><b>{score.total}</b>/{score.max || 0}<span>total score ({score.rated} items rated)</span></div></div>
      {RUN_EVAL.sections.map((s) => (
        <div key={s.title} className="card-section">
          <h3 className="section-title">{s.title}</h3>
          {s.subtitle && <p className="muted"><i>{s.subtitle}</i></p>}
          {s.items.map((it) => {
            const val = data.scores?.[it.key];
            return (
              <div key={it.key} className="rubric">
                <div className="rubric-title">{it.title}</div>
                <div className="rubric-opts">
                  {RUN_EVAL.levels.map((lvl, n) => (
                    <button
                      key={lvl}
                      className={`rubric-opt ${val === n ? 'on' : ''}`}
                      disabled={dis}
                      onClick={() => set(['scores', it.key], val === n ? null : n)}
                    >
                      <b>{lvl} ({n})</b>
                      <span>{it.desc[n] || '—'}</span>
                    </button>
                  ))}
                  <button className={`rubric-opt na ${val === 'na' ? 'on' : ''}`} disabled={dis} onClick={() => set(['scores', it.key], val === 'na' ? null : 'na')}>
                    <b>N/A</b><span>Not performed on this run</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ))}
      <p className="muted small">* {RUN_EVAL.note}</p>
      <div className="field">
        <span>{RUN_EVAL.question}</span>
        <YN value={data.independent} onChange={(v) => set(['independent'], v)} disabled={dis} />
      </div>
      <label className="field"><span>Evaluator Comments</span><Area rows={6} value={data.evaluator_comments} onChange={(v) => set(['evaluator_comments'], v)} disabled={dis} /></label>
      <label className="field">
        <span>Paramedic Self-Evaluation / Comments <em className="muted small">(completed by the trainee)</em></span>
        <Area rows={6} value={data.self_eval} onChange={(v) => set(['self_eval'], v)} disabled={!ctx.traineeEdit} />
      </label>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function TraineeFtoEvalEditor({ data, setData, session, ctx }) {
  const set = (path, v) => setData((d) => setIn(d, path, v));
  const dis = !ctx.isTrainee || !ctx.traineeEdit;
  return (
    <div>
      <div className="grid2">
        <label className="field"><span>Name</span><input value={session.trainee_name} disabled /></label>
        <label className="field">
          <span>Field Training Officer</span>
          <Text value={data.fto_name ?? (session.fto1_name || '')} onChange={(v) => set(['fto_name'], v)} disabled={dis} />
        </label>
        <label className="field"><span>Date</span><DateIn value={data.date} onChange={(v) => set(['date'], v)} disabled={dis} /></label>
      </div>
      {!ctx.isTrainee && <div className="alert">This evaluation is completed and signed by the trainee.</div>}
      {TRAINEE_FTO_EVAL.questions.map((q, i) => {
        const v = data.answers?.[i] || {};
        const needs = v.answer && v.answer.toLowerCase() === q.explainIf;
        return (
          <div key={i} className="question">
            <div className="q">{q.q} <span className="muted small">(If {q.explainIf}, please explain)</span></div>
            <YN value={v.answer} onChange={(x) => set(['answers', String(i)], { ...v, answer: x })} disabled={dis} />
            {(needs || v.explain) && (
              <Area rows={2} value={v.explain} onChange={(x) => set(['answers', String(i)], { ...v, explain: x })} disabled={dis} />
            )}
          </div>
        );
      })}
      <label className="field"><span>Notes</span><Area rows={6} value={data.notes} onChange={(v) => set(['notes'], v)} disabled={dis} /></label>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function EssayEditor({ doc, data, setData, session, ctx }) {
  const set = (path, v) => setData((d) => setIn(d, path, v));
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const [url, setUrl] = useState(null);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setUploading(true);
    try {
      const info = await backend.uploadFile(session.id, file);
      set(['file'], { ...info, uploaded_at: new Date().toISOString(), uploaded_by: ctx.user.full_name });
    } catch (x) {
      setErr(x.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };
  const open = async () => {
    const u = await backend.fileUrl(data.file.path);
    if (u?.startsWith('data:')) setUrl(u);
    else window.open(u, '_blank', 'noopener');
  };

  return (
    <div>
      <h3 className="section-title">Purpose</h3>
      <p>{ESSAY.purpose}</p>
      <div className="grid2">
        <label className="field"><span>Essay Topic</span><Text value={data.topic} onChange={(v) => set(['topic'], v)} disabled={!ctx.traineeEdit} /></label>
        <label className="field"><span>Shift</span><Text value={data.shift} onChange={(v) => set(['shift'], v)} disabled={!ctx.traineeEdit} /></label>
      </div>
      <div className="field">
        <span>Essay file (PDF or Word)</span>
        {data.file ? (
          <div className="file-row">
            <button className="btn link" onClick={open}>{data.file.name}</button>
            <span className="muted small">uploaded {new Date(data.file.uploaded_at).toLocaleString()} by {data.file.uploaded_by}</span>
            {url && <a className="btn small" href={url} download={data.file.name}>Download</a>}
          </div>
        ) : (
          <span className="muted">No essay uploaded yet.</span>
        )}
        {ctx.traineeEdit && (
          <input type="file" accept=".pdf,.doc,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword" onChange={upload} disabled={uploading} className="no-print" />
        )}
        {uploading && <span className="muted">Uploading…</span>}
        {err && <div className="alert error">{err}</div>}
      </div>
      <h3 className="section-title">Criteria (assessed by the EMS Captain)</h3>
      <table className="tbl stack">
        <thead><tr><th>Criterion</th><th className="w-pf">Meets</th></tr></thead>
        <tbody>
          {ESSAY.criteria.map((c, i) => (
            <tr key={c}>
              <td data-label="Criterion">{c}</td>
              <td data-label="Meets"><YN value={data.criteria?.[i]} onChange={(v) => set(['criteria', String(i)], v)} disabled={!ctx.adminEdit} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <label className="field"><span>EMS Captain Comments</span><Area value={data.captain_comments} onChange={(v) => set(['captain_comments'], v)} disabled={!ctx.adminEdit} /></label>
    </div>
  );
}

export const EDITORS = {
  completion: CompletionEditor,
  workbook: WorkbookEditor,
  checklist: ChecklistEditor,
  airway: AirwayEditor,
  megacode: MegacodeEditor,
  run_eval: RunEvalEditor,
  trainee_fto_eval: TraineeFtoEvalEditor,
  essay: EssayEditor,
};

export { CHECKLISTS };
