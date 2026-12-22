import { useEffect, useRef, useState } from 'react';

// Small inline SVG icon set (stroke icons, 24x24 grid) so no icon library is needed.
const PATHS = {
  plus: 'M12 5v14M5 12h14',
  print: 'M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z',
  download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
  userPlus: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6',
  restore: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  back: 'M15 18l-6-6 6-6',
  more: 'M12 6h.01M12 12h.01M12 18h.01',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  unlock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.9-1',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  pen: 'M3 21l3.5-1 11-11-2.5-2.5-11 11zM14 5l2.5 2.5M3 21h18',
  x: 'M18 6 6 18M6 6l12 12',
  check: 'M20 6 9 17l-5-5',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  auto: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 2v20',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  folder: 'M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
};

export default function Icon({ name, size = 18, className = '' }) {
  return (
    <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] || ''} />
    </svg>
  );
}

// Button with an icon and a label. With `compact`, the label is hidden on phones
// (still announced to screen readers and shown as a tooltip).
export function IconButton({ icon, label, compact, className = '', as: As = 'button', ...rest }) {
  return (
    <As className={`btn ${compact ? 'compact' : ''} ${className}`} title={label} aria-label={label} {...rest}>
      {icon && <Icon name={icon} />}
      <span className="btn-label">{label}</span>
    </As>
  );
}

// "⋮" overflow menu. items: [{ icon, label, onClick, danger }]
export function MoreMenu({ items, label = 'More actions', icon = 'more', text }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const ref = useRef(null);
  const btn = useRef(null);
  // Fixed positioning so the menu isn't clipped by scrolling tables; it follows the button on scroll.
  const place = () => {
    const r = btn.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom > 160;
    setPos(below ? { top: r.bottom + 4, right: window.innerWidth - r.right } : { bottom: window.innerHeight - r.top + 4, right: window.innerWidth - r.right });
  };
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const closeNow = () => setOpen(false);
    document.addEventListener('pointerdown', close);
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', closeNow);
    return () => {
      document.removeEventListener('pointerdown', close);
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', closeNow);
    };
  }, [open]);
  const toggle = () => {
    place();
    setOpen(!open);
  };
  const shown = items.filter(Boolean);
  if (!shown.length) return null;
  return (
    <div className="menu" ref={ref}>
      <button ref={btn} className={`btn ${text ? 'compact' : 'icon-only'}`} aria-haspopup="menu" aria-expanded={open} title={label} aria-label={label} onClick={toggle}>
        {icon && <Icon name={icon} />}
        {text && <span className="btn-label">{text}</span>}
      </button>
      {open && (
        <div className="menu-pop" role="menu" style={pos || undefined}>
          {shown.map((it) => (
            <button
              key={it.label}
              role="menuitem"
              className={it.danger ? 'danger' : ''}
              onClick={() => {
                setOpen(false);
                it.onClick();
              }}
            >
              <Icon name={it.icon} /> {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
