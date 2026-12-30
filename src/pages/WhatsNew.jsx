import { fmtDate } from '../lib/util.js';
import { CHANGELOG } from '../changelog.js';
import { APP_VERSION, BUILD_ID } from '../version.js';

export default function WhatsNew() {
  return (
    <div className="page narrow">
      <h1>What’s new</h1>
      <p className="muted">
        You’re using version <b>{APP_VERSION}</b>
        {BUILD_ID ? <span className="small"> (build {BUILD_ID})</span> : null}.
      </p>
      {CHANGELOG.map((r) => (
        <section key={r.version} className="card mt release">
          <div className="row between">
            <h2>Version {r.version}</h2>
            <span className="muted small">{fmtDate(r.date)}</span>
          </div>
          {r.fixes && <span className="badge warn">Fixes</span>}
          <ul>
            {r.changes.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
