import { useState } from 'react';
import { useAuth } from '../App.jsx';
import Icon from '../components/Icon.jsx';

// Shown instead of the app to an online sign-up until an administrator or FTO approves it.
export default function Pending() {
  const { user, refresh, signOut } = useAuth();
  const [checking, setChecking] = useState(false);
  const denied = user.status === 'denied';
  const check = async () => {
    setChecking(true);
    await refresh();
    setChecking(false);
  };
  return (
    <div className="auth">
      <img src={`${import.meta.env.BASE_URL}kfd-patch.png`} alt="Krum Fire Department patch" className="auth-logo" />
      <h1>Krum Fire Department</h1>
      <p className="muted">Paramedic Field Training & Evaluation Program</p>
      <div className="card">
        {denied ? (
          <>
            <h2>Account not approved</h2>
            <p>Your request for an FTEP account was not approved. If you think this is a mistake, contact your FTO or the EMS Captain.</p>
          </>
        ) : (
          <>
            <h2 className="row gap" style={{ alignItems: 'center' }}><Icon name="clock" size={22} /> Waiting for approval</h2>
            <p>Thanks, {user.full_name}. Your account has been created, but an administrator or FTO needs to approve it before you can use the FTEP app.</p>
            <p className="muted small">You will get an email at <b>{user.email}</b> when it is approved.</p>
            <div className="row gap mt"><button className="btn primary" onClick={check} disabled={checking}>{checking ? 'Checking…' : 'Check again'}</button></div>
          </>
        )}
        <button className="btn link mt" onClick={async () => { await signOut(); await refresh(); }}>Sign out</button>
      </div>
    </div>
  );
}
