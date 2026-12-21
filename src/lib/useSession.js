import { useCallback, useEffect, useState } from 'react';
import { backend } from './backend.js';

export function useSessionBundle(sid) {
  const [state, setState] = useState({ loading: true, error: '', session: null, docs: [], sigs: [], profiles: [] });
  const reload = useCallback(async () => {
    try {
      const [session, docs, sigs, profiles] = await Promise.all([
        backend.getSession(sid), backend.listDocuments(sid), backend.listSignatures(sid), backend.listProfiles(),
      ]);
      setState({ loading: false, error: '', session, docs, sigs, profiles });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }));
    }
  }, [sid]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { ...state, reload };
}

export async function exportSessionJson(sid) {
  const [session, docs, sigs] = await Promise.all([backend.getSession(sid), backend.listDocuments(sid), backend.listSignatures(sid)]);
  return { exported_at: new Date().toISOString(), app: 'KFD FTEP', session, documents: docs, signatures: sigs };
}
