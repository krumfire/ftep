import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate, Link, NavLink, useNavigate } from 'react-router-dom';
import { backend } from './lib/backend.js';
import { Login, Register } from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewSession from './pages/NewSession.jsx';
import SessionView from './pages/SessionView.jsx';
import DocumentPage from './pages/DocumentPage.jsx';
import PrintSession from './pages/PrintSession.jsx';
import Admin from './pages/Admin.jsx';
import Users from './pages/Users.jsx';
import Profile from './pages/Profile.jsx';
import Audit from './pages/Audit.jsx';
import AdminLayout from './pages/AdminLayout.jsx';
import WhatsNew from './pages/WhatsNew.jsx';
import { canStartSessions } from './lib/util.js';
import { APP_VERSION } from './version.js';
import Pending from './pages/Pending.jsx';
import Library from './pages/Library.jsx';
import ScenarioPage from './pages/ScenarioPage.jsx';
import EvalList from './pages/EvalList.jsx';
import { THEMES, THEME_LABELS, getThemeChoice, setThemeChoice, applyTheme } from './lib/theme.js';
import Icon from './components/Icon.jsx';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

// Cycles Automatic -> Light -> Dark. Saved on this device.
function ThemeButton() {
  const [choice, setChoice] = useState(getThemeChoice);
  useEffect(() => { applyTheme(choice); }, [choice]);
  const next = THEMES[(THEMES.indexOf(choice) + 1) % THEMES.length];
  const icon = choice === 'auto' ? 'auto' : choice === 'dark' ? 'moon' : 'sun';
  return (
    <button
      type="button"
      className="theme-btn"
      title={`Theme: ${THEME_LABELS[choice]}. Click for ${THEME_LABELS[next]}.`}
      aria-label={`Theme: ${THEME_LABELS[choice]}. Switch to ${THEME_LABELS[next]}`}
      onClick={() => { setThemeChoice(next); setChoice(next); }}
    >
      <Icon name={icon} size={16} />
    </button>
  );
}

function Header() {
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <header className="topbar no-print">
      <Link to="/" className="brand" onClick={() => setOpen(false)}>
        <img src={`${import.meta.env.BASE_URL}kfd-patch.png`} alt="KFD patch" />
        <span>
          <b>Krum Fire Department</b>
          <small>Paramedic FTEP</small>
        </span>
      </Link>
      <div className="topbar-right">
        {user && (user.status || 'active') === 'active' && (
          <nav className={open ? 'open' : ''} onClick={() => setOpen(false)}>
            <NavLink to="/" end>Sessions</NavLink>
            <NavLink to="/documents">Documents</NavLink>
            {user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
            <NavLink to="/profile">{user.full_name?.split(' ')[0] || 'Profile'}</NavLink>
            <button className="btn ghost small" onClick={async () => { await signOut(); nav('/login'); }}><Icon name="logout" size={16} /> Sign out</button>
          </nav>
        )}
        <ThemeButton />
        {user && (user.status || 'active') === 'active' && (
          <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
        )}
      </div>
    </header>
  );
}

function Protected({ children, role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role === 'admin' && user.role !== 'admin') return <Navigate to="/" replace />;
  if (role === 'staff' && !['fto', 'admin'].includes(user.role)) return <Navigate to="/" replace />;
  if (role === 'creator' && !canStartSessions(user)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const refresh = useCallback(async () => setUser(await backend.getUser()), []);
  useEffect(() => {
    refresh();
    return backend.onAuthChange(refresh);
  }, [refresh]);

  if (user === undefined) return <div className="loading">Loading…</div>;

  const ctx = { user, refresh, signOut: backend.signOut };
  return (
    <AuthCtx.Provider value={ctx}>
      <HashRouter>
        <Header />
        {backend.mode === 'demo' && (
          <div className="demo-banner no-print">
            <b>Demo mode</b><span className="hide-mobile">: data is saved only in this browser and is not secure. Configure Firebase to go live (see README).</span><span className="show-mobile"> · data stays in this browser</span>
          </div>
        )}
        <main>
          {user && (user.status === 'pending' || user.status === 'denied') ? (
            <Routes>
              <Route path="/whats-new" element={<WhatsNew />} />
              <Route path="*" element={<Pending />} />
            </Routes>
          ) : (
          <Routes>
            <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
            <Route path="/register" element={user ? <Navigate to="/" /> : <Register />} />
            <Route path="/" element={<Protected><Dashboard /></Protected>} />
            <Route path="/new" element={<Protected role="creator"><NewSession /></Protected>} />
            <Route path="/s/:sid" element={<Protected><SessionView /></Protected>} />
            <Route path="/s/:sid/d/:did" element={<Protected><DocumentPage /></Protected>} />
            <Route path="/s/:sid/runs" element={<Protected><EvalList type="run_eval" /></Protected>} />
            <Route path="/s/:sid/megacodes" element={<Protected><EvalList type="megacode" /></Protected>} />
            <Route path="/s/:sid/scenario/:cid" element={<Protected role="staff"><ScenarioPage /></Protected>} />
            <Route path="/s/:sid/print" element={<Protected><PrintSession /></Protected>} />
            <Route path="/s/:sid/print/:did" element={<Protected><PrintSession /></Protected>} />
            <Route path="/admin" element={<Protected role="admin"><AdminLayout /></Protected>}>
              <Route index element={<Navigate to="sessions" replace />} />
              <Route path="sessions" element={<Admin />} />
              <Route path="users" element={<Users />} />
              <Route path="audit" element={<Audit />} />
            </Route>
            <Route path="/users" element={<Navigate to="/admin/users" replace />} />
            <Route path="/audit" element={<Navigate to="/admin/audit" replace />} />
            <Route path="/documents" element={<Protected><Library /></Protected>} />
            <Route path="/profile" element={<Protected><Profile /></Protected>} />
            <Route path="/whats-new" element={<WhatsNew />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
          )}
        </main>
        <footer className="app-foot no-print">
          Krum Fire Department FTEP · <Link to="/whats-new">Version {APP_VERSION}</Link>
        </footer>
      </HashRouter>
    </AuthCtx.Provider>
  );
}
