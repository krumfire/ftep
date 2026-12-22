import { useEffect, useMemo, useState } from 'react';
import { backend } from '../lib/backend.js';
import { useAuth } from '../App.jsx';
import { fmtDate } from '../lib/util.js';
import Icon, { IconButton, MoreMenu } from '../components/Icon.jsx';

const SUGGESTED = ['Protocols', 'Policies & SOGs', 'Forms', 'Training', 'Reference'];
const blank = { title: '', category: '', description: '', file: null, url: '', kind: 'file' };

const sizeText = (n) => (!n ? '' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const kindLabel = (it) => {
  if (it.type === 'link') return 'Link';
  const ext = (it.file_name || '').split('.').pop();
  return ext && ext !== it.file_name ? ext.toUpperCase() : 'File';
};

// Shared documents everyone can read. Administrators and FTOs add, edit and delete them.
export default function Library() {
  const { user } = useAuth();
  const staff = user.role === 'admin' || user.role === 'fto';
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [form, setForm] = useState(null); // blank (adding) or { id, ... } (editing)
  const [busy, setBusy] = useState(false);

  const load = () => backend.listLibrary().then(setItems).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const categories = useMemo(() => [...new Set((items || []).map((i) => i.category || 'General'))].sort(), [items]);
  const shown = (items || []).filter((i) => {
    if (cat && (i.category || 'General') !== cat) return false;
    const t = q.trim().toLowerCase();
    return !t || [i.title, i.description, i.file_name, i.category].some((v) => (v || '').toLowerCase().includes(t));
  });
  const groups = [...new Set(shown.map((i) => i.category || 'General'))].sort().map((c) => [c, shown.filter((i) => (i.category || 'General') === c)]);

  const set = (k) => (e) => setForm({ ...form, [k]: k === 'file' ? e.target.files[0] || null : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setErr(''); setOk('');
    setBusy(true);
    try {
      if (form.id) {
        await backend.updateLibraryItem(form.id, { title: form.title, category: form.category, description: form.description });
        setOk(`Saved “${form.title}”.`);
      } else {
        if (form.kind === 'file' && !form.file) throw new Error('Choose a file to upload.');
        if (form.kind === 'link' && !/^https:\/\//i.test(form.url.trim())) throw new Error('Enter a link that starts with https://');
        await backend.addLibraryItem({
          title: form.title || form.file?.name || '', category: form.category, description: form.description,
          file: form.kind === 'file' ? form.file : null, url: form.kind === 'link' ? form.url.trim() : null,
        });
        setOk(`Added “${form.title || form.file?.name}”.`);
      }
      setForm(null);
      await load();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (it) => {
    if (!window.confirm(`Delete “${it.title}” from Documents?`)) return;
    setErr(''); setOk('');
    try {
      await backend.deleteLibraryItem(it.id);
      setOk(`Deleted “${it.title}”.`);
      await load();
    } catch (x) { setErr(x.message); }
  };

  const open = async (it) => {
    const u = await backend.fileUrl(it.path);
    if (!u) return setErr('This file could not be found.');
    if (u.startsWith('data:')) {
      const a = document.createElement('a');
      a.href = u; a.download = it.file_name || it.title; a.click();
    } else window.open(u, '_blank', 'noopener');
  };

  return (
    <div className="page">
      <div className="row between wrap page-head">
        <h1>Documents</h1>
        {staff && !form && <IconButton label="Add document" className="primary" onClick={() => { setErr(''); setOk(''); setForm({ ...blank }); }} />}
      </div>
      <p className="muted hide-mobile">Protocols, policies, forms and other reference material for the FTEP program.{staff ? ' Administrators and FTOs can add, edit and delete documents.' : ''}</p>
      {err && <div className="alert error">{err}</div>}
      {ok && <div className="alert ok">{ok}</div>}

      {form && (
        <form className="card" onSubmit={save}>
          <h2>{form.id ? 'Edit document' : 'Add document'}</h2>
          {!form.id && (
            <div className="seg mb">
              <button type="button" className={`seg-btn ${form.kind === 'file' ? 'on' : ''}`} onClick={() => setForm({ ...form, kind: 'file' })}>Upload a file</button>
              <button type="button" className={`seg-btn ${form.kind === 'link' ? 'on' : ''}`} onClick={() => setForm({ ...form, kind: 'link' })}>Add a link</button>
            </div>
          )}
          {!form.id && form.kind === 'file' && (
            <label className="field"><span>File (PDF, Word, Excel, PowerPoint or image, up to 10 MB)</span>
              <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,image/*" onChange={set('file')} />
            </label>
          )}
          {!form.id && form.kind === 'link' && (
            <label className="field"><span>Link</span><input type="url" placeholder="https://…" value={form.url} onChange={set('url')} /></label>
          )}
          <div className="grid2">
            <label className="field"><span>Title</span><input value={form.title} onChange={set('title')} placeholder={form.file?.name || 'e.g. 2026 EMS Protocols'} required={form.kind === 'link' || !!form.id} /></label>
            <label className="field"><span>Category</span>
              <input value={form.category} onChange={set('category')} list="library-cats" placeholder="e.g. Protocols" />
              <datalist id="library-cats">{[...new Set([...categories, ...SUGGESTED])].map((c) => <option key={c} value={c} />)}</datalist>
            </label>
          </div>
          <label className="field"><span>Description (optional)</span><textarea rows={2} value={form.description} onChange={set('description')} /></label>
          <div className="row gap">
            <button className="btn primary" disabled={busy}>{busy ? (form.id ? 'Saving…' : 'Uploading…') : form.id ? 'Save' : 'Add document'}</button>
            <button type="button" className="btn ghost" onClick={() => setForm(null)} disabled={busy}>Cancel</button>
          </div>
        </form>
      )}

      <div className="row gap wrap mt">
        <input placeholder="Search documents…" value={q} onChange={(e) => setQ(e.target.value)} className="grow" />
        {categories.length > 1 && (
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="auto-width">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
      </div>

      {!items && !err && <p className="muted">Loading…</p>}
      {items && items.length === 0 && (
        <div className="card empty mt">{staff ? 'No documents yet. Use “Add document” to upload the first one.' : 'No documents have been added yet.'}</div>
      )}
      {items && items.length > 0 && shown.length === 0 && <p className="muted mt">No documents match.</p>}

      {groups.map(([c, list]) => (
        <section key={c} className="mt">
          <h2 className="section-head">{c}</h2>
          <ul className="doc-list library-list">
            {list.map((it) => (
              <li key={it.id}>
                <button className="lib-open" onClick={() => open(it)} title={`Open ${it.title}`}>
                  <span className="lib-icon"><Icon name={it.type === 'link' ? 'link' : 'file'} size={20} /></span>
                  <span className="grow">
                    <b>{it.title}</b>
                    {it.description && <span className="lib-desc">{it.description}</span>}
                    <span className="muted small">{kindLabel(it)}{it.size ? ` · ${sizeText(it.size)}` : ''} · added {fmtDate(it.uploaded_at)}{it.uploaded_by_name ? ` by ${it.uploaded_by_name}` : ''}</span>
                  </span>
                </button>
                {staff && (
                  <MoreMenu
                    label={`Actions for ${it.title}`}
                    items={[
                      { icon: 'edit', label: 'Edit details', onClick: () => { setErr(''); setOk(''); setForm({ ...blank, id: it.id, title: it.title, category: it.category, description: it.description || '' }); window.scrollTo(0, 0); } },
                      { icon: 'trash', label: 'Delete', onClick: () => remove(it), danger: true },
                    ]}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
