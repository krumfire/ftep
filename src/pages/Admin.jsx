import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { backend } from '../lib/backend.js';
import { sessionProgress, download, toCsv, today } from '../lib/util.js';
import Icon, { IconButton, MoreMenu } from '../components/Icon.jsx';
import EmsReview from '../components/EmsReview.jsx';

export default function Admin() {
  const [all, setAll] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [sessions, docs, sigs, profiles] = await Promise.all([
          backend.listSessions(), backend.listAllDocuments(), backend.listAllSignatures(), backend.listProfiles(),
        ]);
        setAll({ sessions, docs, sigs, profiles });
      } catch (e) {
        setErr(e.message);
      }
    })();
  }, []);

  const rows = useMemo(() => {
    if (!all) return [];
    return all.sessions.map((s) => ({
      s,
      p: sessionProgress(s, all.docs.filter((d) => d.session_id === s.id), all.sigs.filter((g) => g.session_id === s.id)),
    }));
  }, [all]);

  const filtered = rows.filter(({ s }) => {
    if (status && s.status !== status) return false;
    const hay = `${s.trainee_name} ${s.fto1_name || ''} ${s.fto2_name || ''} ${s.level}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  const exportCsv = () => {
    const head = ['Trainee', 'Level', '1st FTO', '2nd FTO', 'Status', 'Issued', 'Started', '% Complete', 'Objectives', 'Check list tasks',
      'Check lists signed', 'Airways', 'Run evals (signed/total)', 'Megacodes passed/total', 'Essay', 'Trainee eval of FTO', 'Completion'];
    const body = filtered.map(({ s, p }) => [
      s.trainee_name, s.level, s.fto1_name, s.fto2_name, s.status, s.issued_date, s.start_date, p.percent, p.workbook, p.tasks,
      p.checklistsSigned, p.airway, `${p.runEvalsSigned}/${p.runEvals}`, `${p.megacodesPassed}/${p.megacodes}`, p.essay, p.traineeEval, p.completion,
    ]);
    // Write "3 of 20" so spreadsheet apps don't turn "3/20" into a date.
    const safe = body.map((r) => r.map((v) => (typeof v === 'string' && /^\d+\/\d+$/.test(v) ? v.replace('/', ' of ') : v)));
    download(`FTEP-sessions-${today()}.csv`, toCsv([head, ...safe]), 'text/csv');
    backend.logAction({ action: 'export.summary_csv', category: 'Exports', summary: `Exported sessions summary CSV (${filtered.length} sessions)` });
  };

  const exportBackup = () => {
    const ids = new Set(filtered.map(({ s }) => s.id));
    download(
      `FTEP-backup-${today()}.json`,
      JSON.stringify({
        exported_at: new Date().toISOString(),
        app: 'KFD FTEP',
        profiles: all.profiles,
        sessions: all.sessions.filter((s) => ids.has(s.id)),
        documents: all.docs.filter((d) => ids.has(d.session_id)),
        signatures: all.sigs.filter((g) => ids.has(g.session_id)),
      }, null, 2),
    );
    backend.logAction({ action: 'export.backup_json', category: 'Exports', summary: `Exported full backup JSON (${ids.size} sessions)` });
  };

  return (
    <div className="page">
      <div className="row between page-head">
        <h1>All FTEP sessions</h1>
        <div className="toolbar">
          <IconButton icon="print" label="Print list" compact onClick={() => window.print()} disabled={!all} />
          {all && (
            <MoreMenu
              items={[
                { icon: 'download', label: 'Export summary CSV', onClick: exportCsv },
                { icon: 'download', label: 'Export full backup (JSON)', onClick: exportBackup },
              ]}
              label="Export"
              icon="download"
              text="Export"
            />
          )}
        </div>
      </div>
      {err && <div className="alert error">{err}</div>}
      <div className="no-print"><EmsReview remind /></div>
      <div className="row gap wrap mt no-print">
        <input placeholder="Search trainee or FTO…" value={q} onChange={(e) => setQ(e.target.value)} className="grow" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="auto">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="submitted">Submitted</option>
          <option value="complete">Complete</option>
        </select>
      </div>
      {!all && !err && <p className="muted">Loading…</p>}
      {all && (
        <div className="table-wrap mt">
          <table className="tbl stack admin-tbl">
            <thead>
              <tr>
                <th>Trainee</th><th>FTO(s)</th><th>Status</th><th className="col-started">Started</th><th>Progress</th><th>Objectives</th><th>Tasks</th>
                <th>Airways</th><th>Run evals</th><th>Megacodes</th><th>Essay</th><th>Completion</th><th className="no-print"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan={13} className="muted">No sessions match.</td></tr>}
              {filtered.map(({ s, p }) => (
                <tr key={s.id}>
                  <td data-label="Trainee"><Link to={`/s/${s.id}`}><b>{s.trainee_name}</b></Link><div className="muted small">{s.level}</div></td>
                  <td data-label="FTO(s)">{[s.fto1_name, s.fto2_name].filter(Boolean).join(', ') || '—'}</td>
                  <td data-label="Status"><span className={`badge ${s.status === 'complete' ? 'ok' : ''}`}>{s.status}</span></td>
                  <td className="hide-mobile col-started" data-label="Started">{s.start_date || '—'}</td>
                  <td data-label="Progress"><div className="progress small-bar"><div style={{ width: `${p.percent}%` }} /></div>{p.percent}%</td>
                  <td className="hide-mobile" data-label="Objectives">{p.workbook}</td>
                  <td className="hide-mobile" data-label="Tasks">{p.tasks}</td>
                  <td className="hide-mobile" data-label="Airways">{p.airway}</td>
                  <td className="hide-mobile" data-label="Run evals">{p.runEvalsSigned}/{p.runEvals}</td>
                  <td className="hide-mobile" data-label="Megacodes">{p.megacodesPassed}/{p.megacodes}</td>
                  <td className="hide-mobile" data-label="Essay">{p.essay}</td>
                  <td className="hide-mobile" data-label="Completion">{p.completion}</td>
                  <td data-label="Actions" className="no-print">
                    <div className="row gap nowrap-row">
                      <IconButton as={Link} to={`/s/${s.id}`} icon="eye" label="View session" className="small icon-only" />
                      <IconButton as={Link} to={`/s/${s.id}/print`} icon="print" label="Print book" className="small icon-only" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
