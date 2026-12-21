import { NavLink, Outlet } from 'react-router-dom';

// Admin area: FTEP sessions, users and the audit log, each on its own tab.
export default function AdminLayout() {
  return (
    <>
      <div className="admin-tabs-wrap no-print">
        <nav className="admin-tabs" aria-label="Admin sections">
          <NavLink to="/admin/sessions">FTEP Sessions</NavLink>
          <NavLink to="/admin/users">Users</NavLink>
          <NavLink to="/admin/audit">Audit Log</NavLink>
        </nav>
      </div>
      <Outlet />
    </>
  );
}
